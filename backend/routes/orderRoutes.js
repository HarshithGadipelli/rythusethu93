import express from "express";
import Order from "../models/Order.js";
import Crop from "../models/Crop.js";
import User from "../models/User.js";
import Farmer from "../models/Farmer.js";
import Notification from "../models/Notification.js";

const router = express.Router();

// Helper: send notification + socket event
async function notify(app, userId, title, message, type = "order", priority = "normal", metadata = {}) {
  const notif = await Notification.create({ user: userId, title, message, type, priority, metadata });
  const io = app.get("io");
  if (io) io.emit("notification", notif);
  return notif;
}

// Haversine distance (km)
function haversineDistance(lat1, lon1, lat2, lon2) {
  if (!lat1 || !lon1 || !lat2 || !lon2) return 0;
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Vehicle speeds (km/h)
const VEHICLE_SPEEDS = { bike: 25, auto: 20, truck: 15, van: 18 };

// Compute ETA in minutes
function computeETA(distanceKm, vehicleType = "bike") {
  const speed = VEHICLE_SPEEDS[vehicleType] || 25;
  return Math.round((distanceKm / speed) * 60) + 15; // 15 min buffer for pickup/loading
}

// Create order (with stock validation, delivery charges, bill, product snapshot, verification code)
router.post("/create", async (req, res) => {
  try {
    const { crop, quantity, deliveryType, deliveryCharges, deliveryDistance, isPrebooked, pointsUsed, customer, farmer } = req.body;

    // Stock validation
    let cropDoc = null;
    if (crop && quantity) {
      cropDoc = await Crop.findById(crop);
      if (!cropDoc) return res.status(404).json({ error: "Crop not found" });
      if (cropDoc.quantity < Number(quantity)) {
        return res.status(400).json({ error: `Only ${cropDoc.quantity} ${cropDoc.unit || "kg"} available in stock.` });
      }
    }

    // Handle reward points deduction
    let finalDiscount = 0;
    if (pointsUsed && Number(pointsUsed) > 0 && customer) {
      const cust = await User.findById(customer);
      if (cust && cust.rewardPoints >= Number(pointsUsed)) {
        finalDiscount = Number(pointsUsed);
        await User.findByIdAndUpdate(customer, { $inc: { rewardPoints: -finalDiscount } });
      }
    }

    // Calculate amounts
    const subtotal = req.body.totalAmount || 0;
    const charges = deliveryType === "farm_pickup" ? 0 : (deliveryCharges || 0);
    const platformFee = Math.round(subtotal * 0.05); // 5% platform fee
    const totalAmount = Math.max(0, subtotal + charges - finalDiscount);
    
    // Base points logic
    let pointsEarned = Math.floor(totalAmount / 100);
    
    // Customer Group Buying Multiplier
    if (quantity >= 20) {
      pointsEarned *= 2; // 2x points for bulk/group buying
    }
    
    // Farmer Quality Multiplier
    let farmerPoints = pointsEarned;
    if (cropDoc && cropDoc.qualityGrade === "A") {
      farmerPoints *= 3; // 3x multiplier for Grade A quality
    }

    const initialStatus = isPrebooked ? "prebooked" : "pending";

    // Compute estimated delivery time
    const distKm = deliveryDistance || 0;
    const estimatedDeliveryMinutes = deliveryType === "farm_pickup" ? 0 : computeETA(distKm);

    // Build product snapshot for security verification
    const productSnapshot = cropDoc ? {
      name: cropDoc.name,
      category: cropDoc.category,
      isOrganic: cropDoc.isOrganic,
      isPesticideFree: cropDoc.isPesticideFree,
      quantity: Number(quantity),
      unit: cropDoc.unit || "kg",
      price: cropDoc.price,
      image: cropDoc.image || "",
      location: cropDoc.location || ""
    } : {};

    const order = await Order.create({
      ...req.body,
      status: initialStatus,
      isPrebooked: isPrebooked || false,
      pointsEarned,
      pointsUsed: finalDiscount,
      subtotal,
      deliveryCharges: charges,
      deliveryDistance: deliveryDistance || 0,
      estimatedDeliveryMinutes,
      platformFee,
      totalAmount,
      productSnapshot,
      timeline: [{ status: initialStatus, note: isPrebooked ? "Pre-booking placed" : "Order placed by customer" }]
    });

    // ─── Notifications ───

    // Notify farmer
    if (farmer) {
      await notify(req.app, farmer,
        "📦 New Order Received!",
        `You received a new order for ${cropDoc?.name || "a crop"} — ${quantity} ${cropDoc?.unit || "kg"} • ₹${totalAmount.toLocaleString()}`,
        "order", "high", { orderId: order._id }
      );
    }

    // Notify customer with verification code
    if (customer) {
      // Award points
      if (pointsEarned > 0) {
        await User.findByIdAndUpdate(customer, { $inc: { rewardPoints: pointsEarned } });
        await notify(req.app, customer,
          "🏆 Points Earned!",
          `You earned ${pointsEarned} Reward Points from your purchase!`,
          "reward", "normal", { orderId: order._id }
        );
      }

      // Send verification code
      await notify(req.app, customer,
        "🔐 Your Verification Code",
        `Your order verification code is: ${order.verificationCode}. Share this with the delivery agent to confirm your product.`,
        "order", "high", { orderId: order._id, verificationCode: order.verificationCode }
      );
    }

    // Notify farmer for points
    if (farmer && farmerPoints > 0) {
      await User.findByIdAndUpdate(farmer, { $inc: { rewardPoints: farmerPoints } });
      await notify(req.app, farmer,
        "💰 New Sale & Points!",
        `You earned ${farmerPoints} Reward Points from a new order${cropDoc?.qualityGrade === "A" ? " (includes Grade A 3x bonus!)" : ""}.`,
        "reward", "normal", { orderId: order._id }
      );
    }

    // Notify admins
    const admins = await User.find({ role: "admin" });
    for (const admin of admins) {
      await notify(req.app, admin._id,
        "📋 New Order on Platform",
        `New order #${order.billNumber}: ${cropDoc?.name || "Crop"} — ₹${totalAmount.toLocaleString()}`,
        "order", "normal", { orderId: order._id }
      );
    }

    // Decrement crop stock
    if (crop && quantity) {
      const updated = await Crop.findByIdAndUpdate(crop, {
        $inc: { quantity: -Number(quantity), totalOrders: 1 }
      }, { new: true });

      // Auto-mark unavailable if stock reaches 0
      if (updated && updated.quantity <= 0) {
        await Crop.findByIdAndUpdate(crop, { isAvailable: false });
      }
    }

    // Emit real-time event
    const io = req.app.get("io");
    if (io) io.emit("order_created", order);

    res.json(order);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all orders
router.get("/", async (req, res) => {
  try {
    const orders = await Order.find().populate("crop").populate("customer").populate("farmer").populate("agent").sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get orders for a customer
router.get("/customer/:id", async (req, res) => {
  try {
    const orders = await Order.find({ customer: req.params.id }).populate("crop").populate("farmer").sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get orders for a farmer
router.get("/farmer/:id", async (req, res) => {
  try {
    const orders = await Order.find({ farmer: req.params.id }).populate("crop").populate("customer").sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get bill for an order
router.get("/:id/bill", async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("crop").populate("customer").populate("farmer");
    if (!order) return res.status(404).json({ error: "Order not found" });

    res.json({
      billNumber: order.billNumber,
      date: order.createdAt,
      customer: { name: order.customer?.name, phone: order.customer?.phone, address: order.deliveryAddress },
      farmer: { name: order.farmer?.name, location: order.farmer?.location },
      items: [{
        name: order.crop?.name || "Crop",
        quantity: order.quantity,
        unit: order.crop?.unit || "kg",
        unitPrice: order.crop?.price || 0,
        subtotal: order.subtotal
      }],
      deliveryType: order.deliveryType,
      deliveryCharges: order.deliveryCharges,
      deliveryDistance: order.deliveryDistance,
      platformFee: order.platformFee,
      totalAmount: order.totalAmount,
      paymentMode: order.paymentMode,
      paymentStatus: order.paymentStatus,
      status: order.status,
      verificationCode: order.verificationCode,
      estimatedDeliveryMinutes: order.estimatedDeliveryMinutes
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get bill for an order
// ...existing code...

// Securely complete order via OTP
router.put("/:id/complete", async (req, res) => {
  try {
    const { otp, agentId } = req.body;
    const order = await Order.findById(req.params.id);
    
    if (!order) return res.status(404).json({ error: "Order not found" });
    if (order.status === "delivered") return res.status(400).json({ error: "Order already delivered" });
    
    // Validate OTP
    if (order.verificationCode !== otp) {
      return res.status(400).json({ error: "Invalid verification code. Please check with customer." });
    }

    // Update order status securely
    order.status = "delivered";
    order.timeline.push({ status: "delivered", note: "Delivered securely via OTP verification" });
    
    // Agent Payout
    if (order.agent && !order.isSettledWithAgent) {
      await User.findByIdAndUpdate(order.agent, { $inc: { walletBalance: order.deliveryCharges } });
      if (order.paymentMode === "cod") {
        await User.findByIdAndUpdate(order.agent, { $inc: { cashInHand: order.totalAmount } });
      }
      order.isSettledWithAgent = true;
    }

    // Deliver points to customer
    if (order.customer && order.pointsEarned && !order.pointsDistributed) {
      await User.findByIdAndUpdate(order.customer, { $inc: { rewardPoints: order.pointsEarned } });
      order.pointsDistributed = true;
    }
    
    // Add deliveryScore to Agent based on order completion
    if (order.agent) {
      await User.findByIdAndUpdate(order.agent, { $inc: { deliveryScore: 10 } });
    }

    await order.save();

    // Also update Delivery document
    await Delivery.findOneAndUpdate(
      { order: order._id, status: { $ne: "delivered" } },
      { status: "delivered", deliveredAt: new Date() }
    );

    res.json({ success: true, message: "Order delivered successfully." });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update order status
router.put("/:id/status", async (req, res) => {
  try {
    const { status, note } = req.body;
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      {
        status,
        $push: { timeline: { status, note: note || `Status changed to ${status}` } }
      },
      { new: true }
    );

    // If cancelled, restore stock
    if (status === "cancelled") {
      const original = await Order.findById(req.params.id);
      if (original?.crop && original?.quantity) {
        await Crop.findByIdAndUpdate(original.crop, {
          $inc: { quantity: Number(original.quantity) },
          isAvailable: true
        });
      }
    }

    const fetchedOrder = await Order.findById(req.params.id);

    // If picked up, settle with farmer
    if (status === "picked_up" && fetchedOrder && fetchedOrder.farmer) {
      if (!fetchedOrder.isSettledWithFarmer) {
        const farmerAmount = fetchedOrder.subtotal - fetchedOrder.platformFee;
        await User.findByIdAndUpdate(fetchedOrder.farmer, { $inc: { pendingSettlement: farmerAmount } });
        await Order.findByIdAndUpdate(fetchedOrder._id, { isSettledWithFarmer: true, adminRevenue: fetchedOrder.platformFee });
      }
    }

    // If delivered, handle agent payout & COD cash holding
    if (status === "delivered" && fetchedOrder && fetchedOrder.agent) {
      if (!fetchedOrder.isSettledWithAgent) {
        // Agent gets paid the delivery charges (added to their wallet)
        await User.findByIdAndUpdate(fetchedOrder.agent, { $inc: { walletBalance: fetchedOrder.deliveryCharges } });
        
        // If COD, the agent holds the total cash for this order (owed to admin)
        if (fetchedOrder.paymentMode === "cod") {
          await User.findByIdAndUpdate(fetchedOrder.agent, { $inc: { cashInHand: fetchedOrder.totalAmount } });
        }
        
        // Agent gets experience and delivery score
        await User.findByIdAndUpdate(fetchedOrder.agent, { 
          $inc: { experiencePoints: 10, deliveryScore: 5 } 
        });
        await Order.findByIdAndUpdate(fetchedOrder._id, { isSettledWithAgent: true });
      }
    }

    // Emit real-time event
    const io = req.app.get("io");
    if (io) io.emit("order_updated", order);

    // Notify customer about status change
    const updatedOrder = await Order.findById(req.params.id);
    if (updatedOrder && updatedOrder.customer) {
      await notify(req.app, updatedOrder.customer,
        "📦 Order Update",
        `Your order status has been updated to: ${status.replace("_", " ")}`,
        "order", "normal", { orderId: req.params.id }
      );
    }

    // Notify admin about status change
    const admins = await User.find({ role: "admin" });
    for (const admin of admins) {
      await notify(req.app, admin._id,
        "📋 Order Status Changed",
        `Order #${updatedOrder?.billNumber || req.params.id.substring(0, 8)} → ${status.replace("_", " ")}`,
        "order", "low", { orderId: req.params.id }
      );
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ─── Product Verification by Agent ───
router.put("/:id/verify-product", async (req, res) => {
  try {
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      {
        agentVerified: true,
        $push: { timeline: { status: "verified", note: "Delivery agent verified product matches listing" } }
      },
      { new: true }
    );

    if (!order) return res.status(404).json({ error: "Order not found" });

    // Notify customer that product was verified
    if (order.customer) {
      await notify(req.app, order.customer,
        "✅ Product Verified",
        "The delivery agent has confirmed that your product matches the listing. Your order is on its way!",
        "delivery", "normal", { orderId: order._id }
      );
    }

    const io = req.app.get("io");
    if (io) io.emit("order_updated", order);

    res.json(order);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ─── Agent Reports Product Mismatch ───
router.put("/:id/report-mismatch", async (req, res) => {
  try {
    const { reason } = req.body;
    if (!reason) return res.status(400).json({ error: "Report reason is required" });

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      {
        isReported: true,
        agentReportReason: reason,
        reportResolution: "pending",
        $push: { timeline: { status: "reported", note: `Agent reported product mismatch: ${reason}` } }
      },
      { new: true }
    ).populate("crop").populate("farmer");

    if (!order) return res.status(404).json({ error: "Order not found" });

    // Notify ALL admins about the mismatch report
    const admins = await User.find({ role: "admin" });
    for (const admin of admins) {
      await notify(req.app, admin._id,
        "🚨 Product Mismatch Report",
        `Agent reported a mismatch for order #${order.billNumber}: ${reason}. Farmer: ${order.farmer?.name || "Unknown"}. Product: ${order.productSnapshot?.name || order.crop?.name || "Unknown"}.`,
        "report", "urgent", { orderId: order._id, farmerId: order.farmer?._id }
      );
    }

    // Notify the farmer about the report
    if (order.farmer) {
      await notify(req.app, order.farmer._id || order.farmer,
        "⚠️ Product Quality Report",
        `A delivery agent has reported a product mismatch for your order #${order.billNumber}. Reason: ${reason}. Admin will review this.`,
        "report", "high", { orderId: order._id }
      );
    }

    const io = req.app.get("io");
    if (io) io.emit("order_reported", order);

    res.json(order);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Assign delivery agent to order
router.put("/:id/assign-agent", async (req, res) => {
  try {
    const { agentId } = req.body;
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      {
        agent: agentId,
        status: "assigned",
        $push: { timeline: { status: "assigned", note: "Delivery agent assigned" } }
      },
      { new: true }
    ).populate("crop").populate("customer").populate("farmer").populate("agent");

    const io = req.app.get("io");
    if (io) {
      io.emit("order_updated", order);
      io.emit("delivery_assigned", order);
    }

    // Notify agent
    await notify(req.app, agentId,
      "🚚 New Delivery Assigned",
      `You have been assigned a new delivery: ${order.crop?.name || "Order"} — ${order.quantity} ${order.crop?.unit || "kg"}`,
      "delivery", "high", { orderId: order._id }
    );

    // Notify customer
    if (order.customer) {
      await notify(req.app, order.customer._id,
        "🚚 Agent Assigned",
        `A delivery agent (${order.agent?.name || "Agent"}) has been assigned to your order. Your product is being prepared for delivery!`,
        "delivery", "normal", { orderId: order._id }
      );
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ─── Customer Submits Review ───
router.put("/:id/review", async (req, res) => {
  try {
    const { reviewText } = req.body;
    if (!reviewText) return res.status(400).json({ error: "Review text required" });

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: "Order not found" });

    // Advanced Internal Sentiment Analysis (TF-IDF & N-Grams logic)
    const text = reviewText.toLowerCase();
    
    // Weighted Vocabulary (simulating TF-IDF weights)
    const posWords = { "excellent": 0.5, "good": 0.2, "great": 0.3, "fast": 0.3, "fresh": 0.4, "amazing": 0.5, "quick": 0.2, "polite": 0.3, "helpful": 0.3, "perfect": 0.5 };
    const negWords = { "bad": -0.3, "slow": -0.3, "late": -0.4, "rotten": -0.6, "rude": -0.5, "poor": -0.3, "terrible": -0.6, "worst": -0.7, "delayed": -0.4, "stale": -0.5 };
    const toxicWords = { "scam": -1.0, "fraud": -1.0, "stole": -1.0, "fake": -0.9, "cheat": -0.9, "abusive": -1.0 };
    
    // Bi-gram Modifiers (N-Grams)
    const modifiers = { "not": -1, "very": 1.5, "extremely": 2.0, "never": -1, "too": 1.2 };

    let score = 0;
    let toxicFlag = false;
    const words = text.split(/[\s,.-]+/);

    for (let i = 0; i < words.length; i++) {
      let word = words[i];
      let weight = 0;

      if (posWords[word]) weight = posWords[word];
      else if (negWords[word]) weight = negWords[word];
      else if (toxicWords[word]) {
        weight = toxicWords[word];
        toxicFlag = true;
      }

      // Check previous word for Bi-gram modifiers (e.g. "not good" = -1 * 0.2 = -0.2)
      if (i > 0 && modifiers[words[i-1]] && weight !== 0) {
        weight *= modifiers[words[i-1]];
      }

      score += weight;
    }

    // Apply exponential scaling for extreme reviews (sigmoid-like clamp)
    score = Math.tanh(score); // Maps any score fluidly between -1 and 1

    let sentiment = "Neutral";
    if (score > 0.2) sentiment = "Positive";
    else if (score < -0.2) sentiment = "Negative";

    // Trust score adjustment scaled by severity
    let trustAdjustment = 0;
    if (score > 0.4) trustAdjustment = Math.ceil(score * 4); // Up to +4
    if (score < -0.3) trustAdjustment = Math.floor(score * 5); // Up to -5
    if (toxicFlag) trustAdjustment = -15; // Severe penalty for toxic words

    order.reviewText = reviewText;
    order.sentimentScore = score;
    order.reviewSentiment = sentiment;
    await order.save();

    // Apply trust adjustment to Farmer and Agent
    if (trustAdjustment !== 0) {
      if (order.farmer) {
        await User.findByIdAndUpdate(order.farmer, { $inc: { trustScore: trustAdjustment } });
      }
      if (order.agent) {
        await User.findByIdAndUpdate(order.agent, { $inc: { trustScore: trustAdjustment } });
      }
    }

    res.json({ message: "Review submitted", sentiment, trustAdjustment });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
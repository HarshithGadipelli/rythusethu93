import express from "express";
import Group from "../models/Group.js";
import Crop from "../models/Crop.js";

const router = express.Router();

// Get active groups for a specific crop
router.get("/crop/:cropId", async (req, res) => {
  try {
    const groups = await Group.find({ crop: req.params.cropId, status: "open" })
      .populate("members.user", "name role")
      .populate("crop", "name price unit");
    res.json(groups);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create a new group
router.post("/create", async (req, res) => {
  try {
    const { name, type, cropId, targetQuantity, userId, quantity } = req.body;
    
    // Auto calculate discount for customer buy groups based on target size
    let discountPercent = 0;
    if (type === "customer_buy") {
      if (targetQuantity >= 100) discountPercent = 15;
      else if (targetQuantity >= 50) discountPercent = 10;
      else if (targetQuantity >= 20) discountPercent = 5;
    }

    const group = new Group({
      name,
      type,
      crop: cropId,
      targetQuantity,
      currentQuantity: quantity,
      members: [{ user: userId, quantity }],
      discountPercent
    });

    await group.save();
    res.json(group);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Join an existing group
router.post("/join/:groupId", async (req, res) => {
  try {
    const { userId, quantity } = req.body;
    const group = await Group.findById(req.params.groupId);
    if (!group) return res.status(404).json({ error: "Group not found" });
    if (group.status !== "open") return res.status(400).json({ error: "Group is closed" });

    // Check if user is already a member
    const existingMember = group.members.find(m => m.user.toString() === userId);
    if (existingMember) {
      existingMember.quantity += quantity;
    } else {
      group.members.push({ user: userId, quantity });
    }

    group.currentQuantity += quantity;

    if (group.currentQuantity >= group.targetQuantity) {
      group.status = "completed"; // Reached the target
    }

    await group.save();
    res.json(group);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

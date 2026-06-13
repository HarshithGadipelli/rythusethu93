import { spawn } from "child_process";
import path from "path";
import { fileURLToPath } from "url";
import Order from "../models/Order.js";
import Crop from "../models/Crop.js";
import { suggestAdvancedCrop } from "../services/cropSuggestionService.js";
import { predictAdvancedDemand } from "../services/demandPredictionService.js";
import { getNutritionAnalysis } from "../services/nutritionAnalysisService.js";
import { getDistance, optimizeDeliveryRoute } from "../services/deliveryRouteService.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ML_MODELS_PATH = path.join(__dirname, "../../ml_models");

const runPythonScript = (scriptName, args) => {
  return new Promise((resolve, reject) => {
    const pythonProcess = spawn("python", [path.join(ML_MODELS_PATH, scriptName), ...args]);
    
    let dataString = "";
    pythonProcess.stdout.on("data", (data) => {
      dataString += data.toString();
    });
    
    pythonProcess.stderr.on("data", (data) => {
      console.error(`Python Error: ${data}`);
    });
    
    pythonProcess.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(`Python script exited with code ${code}`));
      } else {
        try {
          resolve(JSON.parse(dataString));
        } catch (err) {
          reject(new Error("Failed to parse python output: " + dataString));
        }
      }
    });
  });
};

export const suggestCrop = async (req, res) => {
  try {
    const { temp, hum, rain } = req.body;
    if (!temp || !hum || !rain) return res.status(400).json({ error: "Missing temp, hum, or rain" });

    const result = await suggestAdvancedCrop(temp, hum, rain);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const predictDemand = async (req, res) => {
  try {
    const result = await predictAdvancedDemand(7);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const analyzeNutrition = async (req, res) => {
  try {
    const { crop } = req.body;
    if (!crop) return res.status(400).json({ error: "Missing crop" });
    
    const result = getNutritionAnalysis(crop);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const farmerSuggestions = async (req, res) => {
  try {
    const { crop, soil, location } = req.body;
    if (!crop || !soil) return res.status(400).json({ error: "Missing crop or soil" });
    
    const locNote = location ? ` based on your location: ${location}` : "";
    const isSuitable = ["loamy", "clay"].includes(soil.toLowerCase()) || crop.toLowerCase() === "rice";
    
    res.json({
      crop,
      soil_type: soil,
      location_considered: location || "Unknown",
      is_suitable: isSuitable,
      suggestions: [
        `Ensure proper drainage for ${soil} soil${locNote}.`,
        `For ${crop}, apply organic compost 2 weeks before sowing.`,
        `Monitor local weather forecasts, as ${crop} is sensitive to unexpected rainfall.`,
        `Use neem oil spray as a natural pesticide to protect against early-stage pests.`
      ]
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const routeOptimize = async (req, res) => {
  try {
    const { agentLat, agentLng, orders } = req.body;
    if (!agentLat || !agentLng || !orders || orders.length === 0) {
      return res.status(400).json({ error: "Missing agent location or orders" });
    }

    const { optimized, totalDistance } = optimizeDeliveryRoute(agentLat, agentLng, orders);
    
    res.json({
      optimizedRoute: optimized,
      totalDistance: totalDistance.toFixed(2)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const marketBasketAnalysis = async (req, res) => {
  try {
    const { crop } = req.body;
    if (!crop) return res.status(400).json({ error: "Crop name is required" });

    // Fetch last 1000 delivered + confirmed orders, populating the crop name
    const orders = await Order.find({
      status: { $in: ["delivered", "confirmed", "in_transit"] }
    })
      .populate("crop", "name category")
      .limit(1000)
      .lean();

    // Group items by customer to create "market baskets"
    const baskets = {};
    orders.forEach(o => {
      if (!o.customer) return;
      const cid = o.customer.toString();
      if (!baskets[cid]) baskets[cid] = new Set();
      // Use populated crop name OR productSnapshot name as fallback
      const name = o.crop?.name || o.productSnapshot?.name;
      if (name) baskets[cid].add(name.toLowerCase().trim());
    });

    const target = crop.toLowerCase().trim();
    const coOccurrences = {};
    let targetCount = 0;

    Object.values(baskets).forEach(basket => {
      if (basket.has(target)) {
        targetCount++;
        basket.forEach(item => {
          if (item !== target) {
            coOccurrences[item] = (coOccurrences[item] || 0) + 1;
          }
        });
      }
    });

    // Calculate confidence (support) for each co-occurring item
    const suggestions = Object.entries(coOccurrences)
      .map(([item, count]) => ({
        crop: item.charAt(0).toUpperCase() + item.slice(1),
        confidence: ((count / targetCount) * 100).toFixed(1),
        count
      }))
      .filter(s => parseFloat(s.confidence) > 5) // min 5% support
      .sort((a, b) => parseFloat(b.confidence) - parseFloat(a.confidence))
      .slice(0, 5); // Top 5

    // Richer fallback static map for common Indian produce
    const fallbackMap = {
      tomato:    [{ crop: "Onion",    confidence: "87.0" }, { crop: "Potato",   confidence: "72.0" }, { crop: "Garlic",  confidence: "65.0" }, { crop: "Chili",   confidence: "58.0" }],
      onion:     [{ crop: "Tomato",   confidence: "85.0" }, { crop: "Potato",   confidence: "70.0" }, { crop: "Garlic",  confidence: "62.0" }, { crop: "Ginger",  confidence: "50.0" }],
      potato:    [{ crop: "Onion",    confidence: "80.0" }, { crop: "Tomato",   confidence: "75.0" }, { crop: "Peas",    confidence: "60.0" }, { crop: "Coriander", confidence: "45.0" }],
      rice:      [{ crop: "Dal",      confidence: "90.0" }, { crop: "Coconut",  confidence: "70.0" }, { crop: "Onion",   confidence: "65.0" }, { crop: "Wheat",   confidence: "55.0" }],
      wheat:     [{ crop: "Rice",     confidence: "80.0" }, { crop: "Sugar",    confidence: "68.0" }, { crop: "Dal",     confidence: "60.0" }, { crop: "Pulses",  confidence: "50.0" }],
      banana:    [{ crop: "Mango",    confidence: "75.0" }, { crop: "Papaya",   confidence: "65.0" }, { crop: "Milk",    confidence: "55.0" }, { crop: "Coconut", confidence: "45.0" }],
      mango:     [{ crop: "Banana",   confidence: "78.0" }, { crop: "Coconut",  confidence: "60.0" }, { crop: "Papaya",  confidence: "55.0" }, { crop: "Lemon",   confidence: "48.0" }],
      chili:     [{ crop: "Garlic",   confidence: "82.0" }, { crop: "Ginger",   confidence: "75.0" }, { crop: "Tomato",  confidence: "68.0" }, { crop: "Coriander", confidence: "60.0" }],
      spinach:   [{ crop: "Fenugreek", confidence: "72.0" }, { crop: "Tomato", confidence: "65.0" }, { crop: "Onion",   confidence: "58.0" }, { crop: "Garlic",  confidence: "50.0" }],
      brinjal:   [{ crop: "Tomato",   confidence: "70.0" }, { crop: "Onion",    confidence: "65.0" }, { crop: "Potato",  confidence: "60.0" }, { crop: "Chili",   confidence: "55.0" }],
      okra:      [{ crop: "Tomato",   confidence: "68.0" }, { crop: "Onion",    confidence: "62.0" }, { crop: "Chili",   confidence: "55.0" }, { crop: "Ginger",  confidence: "48.0" }],
      cauliflower: [{ crop: "Potato", confidence: "75.0" }, { crop: "Peas",     confidence: "68.0" }, { crop: "Tomato",  confidence: "60.0" }, { crop: "Carrot",  confidence: "55.0" }],
      carrot:    [{ crop: "Peas",     confidence: "72.0" }, { crop: "Potato",   confidence: "65.0" }, { crop: "Cauliflower", confidence: "58.0" }, { crop: "Beans", confidence: "50.0" }],
    };

    if (suggestions.length === 0) {
      const key = Object.keys(fallbackMap).find(k => target.includes(k) || k.includes(target));
      const defaults = fallbackMap[key] || [
        { crop: "Tomato", confidence: "80.0" },
        { crop: "Onion",  confidence: "70.0" },
        { crop: "Potato", confidence: "65.0" },
        { crop: "Chili",  confidence: "55.0" }
      ];
      defaults.forEach(d => suggestions.push(d));
    }

    res.json({
      targetCrop: crop,
      totalBaskets: targetCount,
      suggestions: suggestions.slice(0, 4)
    });
  } catch (error) {
    console.error("Market Basket Error:", error);
    res.status(500).json({ error: "Failed to analyze market basket" });
  }
};

// 1. Crop Yield Prediction
export const predictYield = async (req, res) => {
  try {
    const { crop, acres, soilType, soilPh } = req.body;
    if (!crop || !acres || !soilType) return res.status(400).json({ error: "Missing required fields" });

    // Baseline yield (kg per acre) heuristics and ideal pH metrics
    const yieldBaselines = {
      tomato: { base: 12000, bestSoil: ["loamy", "sandy"], idealPh: 6.5, phTolerance: 0.8 },
      potato: { base: 10000, bestSoil: ["loamy", "sandy"], idealPh: 5.5, phTolerance: 0.5 },
      onion: { base: 8000, bestSoil: ["loamy"], idealPh: 6.0, phTolerance: 0.6 },
      rice: { base: 2500, bestSoil: ["clay", "loamy"], idealPh: 6.0, phTolerance: 1.0 },
      wheat: { base: 1500, bestSoil: ["loamy", "clay"], idealPh: 6.5, phTolerance: 0.8 },
      cotton: { base: 500, bestSoil: ["black", "clay"], idealPh: 6.2, phTolerance: 1.0 }
    };

    const target = crop.toLowerCase();
    const baseline = yieldBaselines[target] || { base: 5000, bestSoil: ["loamy"], idealPh: 6.5, phTolerance: 1.0 };
    
    // Adjust based on soil type
    let soilMultiplier = 1.0;
    if (baseline.bestSoil.includes(soilType.toLowerCase())) {
      soilMultiplier = 1.15; // 15% boost for optimal soil
    } else if (soilType.toLowerCase() === "saline") {
      soilMultiplier = 0.70; // 30% penalty
    }

    // Advanced Environmental Scaling (Biological pH Bell-Curve)
    // Gaussian function: e^(-((x - \mu)^2) / (2 * \sigma^2))
    const ph = soilPh ? parseFloat(soilPh) : baseline.idealPh; // Fallback to ideal if not provided
    const phDeviationPenalty = Math.exp(-Math.pow(ph - baseline.idealPh, 2) / (2 * Math.pow(baseline.phTolerance, 2)));
    
    // Yield multiplier combines soil structure and pH chemistry
    const totalMultiplier = soilMultiplier * phDeviationPenalty;

    // Add random variance (+/- 5%) to simulate real-world conditions
    const variance = 1 + (Math.random() * 0.1 - 0.05);
    
    const estimatedYieldKg = baseline.base * parseFloat(acres) * totalMultiplier * variance;
    
    // Estimate Revenue (mock price per kg)
    const mockPrices = { tomato: 40, potato: 30, onion: 50, rice: 60, wheat: 40, cotton: 80 };
    const pricePerKg = mockPrices[target] || 45;
    const estimatedRevenue = estimatedYieldKg * pricePerKg;

    res.json({
      crop,
      acres,
      soilType,
      soilPh: ph,
      estimatedYieldKg: Math.round(estimatedYieldKg),
      estimatedYieldTons: (estimatedYieldKg / 1000).toFixed(2),
      estimatedRevenue: Math.round(estimatedRevenue),
      soilSuitability: totalMultiplier > 1 ? "Optimal" : totalMultiplier < 0.8 ? "Sub-optimal" : "Average",
      phEfficiencyPct: Math.round(phDeviationPenalty * 100)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// 2. Dynamic Price & Surge Demand Model
export const predictPriceTrends = async (req, res) => {
  try {
    const { crop } = req.body;
    if (!crop) return res.status(400).json({ error: "Crop required" });

    const target = crop.toLowerCase();

    // Calculate Supply (Total inventory available across all farmers)
    const cropsInDb = await Crop.find({ name: new RegExp(target, "i") });
    let totalSupply = 0;
    cropsInDb.forEach(c => {
      if (c.unit === "tons" || c.unit === "tonnes") totalSupply += (c.quantity * 1000);
      else totalSupply += c.quantity; // Assuming kg
    });

    // Calculate Demand (Recent Orders)
    const recentOrders = await Order.find({ cropName: new RegExp(target, "i"), status: { $ne: "cancelled" } }).limit(200);
    let totalDemand = 0;
    recentOrders.forEach(o => {
      totalDemand += o.quantity;
    });

    // Advanced Surge Logic (Exponential Moving Average & Volatility)
    // Simulated market momentum: (Demand / Supply) * Velocity factor
    const baseDemandRatio = totalSupply > 0 ? (totalDemand / totalSupply) : 2.0; // If no supply, momentum is high
    
    // Simulate an Exponential Moving Average (EMA) momentum scalar based on recent order velocity
    // Normally we'd calculate this over time-series data. Here we mock it based on order counts.
    const orderVelocity = Math.min(recentOrders.length / 50, 2.0); // 0 to 2.0 scale (200 orders = high velocity)
    const marketMomentum = baseDemandRatio * orderVelocity;

    let status = "Stable";
    let surgeMultiplier = 1.0;
    let expectedTrend = "Neutral";

    // Volatility Index: How fast is the market swinging?
    const volatilityIndex = Math.min(marketMomentum * 0.15, 0.40); // Max 40% swing

    if (marketMomentum > 1.2) {
      status = "High Demand";
      surgeMultiplier = 1.0 + volatilityIndex; // Exponential surge
      expectedTrend = "Upward";
    } else if (marketMomentum < 0.4) {
      status = "Low Demand";
      surgeMultiplier = Math.max(0.7, 1.0 - (volatilityIndex * 1.5)); // Drop, floor at 70%
      expectedTrend = "Downward";
    }

    const currentBasePrice = cropsInDb.length > 0 ? cropsInDb[0].price : (target === "tomato" ? 40 : 50);
    const suggestedSurgePrice = currentBasePrice * surgeMultiplier;

    // Try to run Python ML model for advanced predictions
    let pyResult = null;
    try {
      pyResult = await runPythonScript("price_prediction.py", [target, "kharif", "100"]);
    } catch (pyErr) {
      console.warn("Python price_prediction.py failed, using fallback Node.js calculation:", pyErr.message);
    }

    if (pyResult && !pyResult.error) {
      res.json({
        crop: target,
        totalSupplyKg: totalSupply,
        recentDemandKg: totalDemand,
        status: pyResult.demand_score >= 7 ? "High Demand" : (pyResult.demand_score <= 3 ? "Low Demand" : "Stable"),
        trend: pyResult.demand_score >= 7 ? "Upward" : (pyResult.demand_score <= 3 ? "Downward" : "Neutral"),
        currentAveragePrice: pyResult.platform_avg || Math.round(currentBasePrice),
        suggestedMarketPrice: pyResult.optimal_price || Math.round(suggestedSurgePrice),
        mlInsights: pyResult
      });
    } else {
      res.json({
        crop: target,
        totalSupplyKg: totalSupply,
        recentDemandKg: totalDemand,
        status,
        trend: expectedTrend,
        currentAveragePrice: Math.round(currentBasePrice),
        suggestedMarketPrice: Math.round(suggestedSurgePrice)
      });
    }

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// 3. Smart ETA & Delay Risk Prediction
export const predictDeliveryETA = async (req, res) => {
  try {
    const { agentLat, agentLng, destLat, destLng, orderSizeKg } = req.body;
    if (!agentLat || !destLat) return res.status(400).json({ error: "Coordinates required" });

    const distanceKm = getDistance(parseFloat(agentLat), parseFloat(agentLng), parseFloat(destLat), parseFloat(destLng));
    
    // Base speed: 30 km/h (0.5 km/min)
    let speedKmPerMin = 0.5;
    
    // Time of day heuristic via Gaussian (Normal) Distribution Curves for Traffic
    // Peak 1: 9:00 AM (Hour 9), Peak 2: 6:00 PM (Hour 18)
    const currentHourDecimal = new Date().getHours() + (new Date().getMinutes() / 60);
    
    // Gaussian function: e^(-((x - \mu)^2) / (2 * \sigma^2))
    // \mu = peak hour, \sigma = standard deviation (spread of rush hour)
    const calcGaussianPenalty = (x, mu, sigma, maxPenalty) => {
      return maxPenalty * Math.exp(-Math.pow(x - mu, 2) / (2 * Math.pow(sigma, 2)));
    };

    const morningPenalty = calcGaussianPenalty(currentHourDecimal, 9.0, 1.5, 0.45); // Max 45% penalty at 9 AM, spread 1.5 hours
    const eveningPenalty = calcGaussianPenalty(currentHourDecimal, 18.0, 2.0, 0.50); // Max 50% penalty at 6 PM, spread 2 hours
    const trafficPenalty = Math.max(morningPenalty, eveningPenalty); // Take the highest active penalty

    speedKmPerMin *= (1 - trafficPenalty);
    
    // Order size heuristic (Heavy orders take longer to unload)
    const sizePenaltyMins = orderSizeKg > 500 ? 15 : orderSizeKg > 100 ? 5 : 0;

    const travelTimeMins = (distanceKm / speedKmPerMin) + sizePenaltyMins;
    
    // Delay Risk Assessment
    let riskLevel = "Low";
    let riskReason = null;
    if (distanceKm > 50) {
      riskLevel = "High";
      riskReason = "Long distance delivery.";
    } else if (trafficPenalty > 0.3) {
      riskLevel = "Medium";
      riskReason = "High traffic density time.";
    } else if (orderSizeKg > 1000) {
      riskLevel = "Medium";
      riskReason = "Heavy cargo logistics.";
    }

    res.json({
      distanceKm: distanceKm.toFixed(2),
      estimatedTimeMins: Math.ceil(travelTimeMins),
      trafficPenaltyPct: Math.round(trafficPenalty * 100),
      isRushHour: trafficPenalty > 0.15,
      riskLevel,
      riskReason
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// 4. NLP Review Sentiment Analysis
export const analyzeSentiment = async (req, res) => {
  try {
    const { reviewText } = req.body;
    if (!reviewText) return res.status(400).json({ error: "Review text required" });

    const text = reviewText.toLowerCase();

    const positiveWords = ["excellent", "good", "great", "fast", "fresh", "amazing", "quick", "polite", "helpful", "awesome", "perfect"];
    const negativeWords = ["bad", "slow", "late", "rotten", "rude", "poor", "terrible", "worst", "delayed", "expensive", "stale"];
    const toxicWords = ["scam", "fraud", "stole", "fake", "cheat", "abusive"];

    let score = 0;
    let toxicFlag = false;

    // Tokenize
    const words = text.split(/[\s,.-]+/);

    words.forEach(word => {
      if (positiveWords.includes(word)) score += 0.2;
      if (negativeWords.includes(word)) score -= 0.3;
      if (toxicWords.includes(word)) {
        score -= 0.8;
        toxicFlag = true;
      }
    });

    // Clamp between -1 and 1
    score = Math.max(-1, Math.min(1, score));

    let sentiment = "Neutral";
    if (score > 0.2) sentiment = "Positive";
    else if (score < -0.2) sentiment = "Negative";

    // Dynamic trust score adjustment mapping
    let recommendedTrustAdjustment = 0;
    if (score > 0.5) recommendedTrustAdjustment = 2; // +2 Trust points for highly positive
    if (score < -0.3) recommendedTrustAdjustment = -2;
    if (toxicFlag) recommendedTrustAdjustment = -10; // Severe penalty

    res.json({
      score: score.toFixed(2),
      sentiment,
      isToxic: toxicFlag,
      recommendedTrustAdjustment
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
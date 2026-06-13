import express from "express";
import Crop from "../models/Crop.js";
import Farmer from "../models/Farmer.js";
import { calculateTrustScore, getCachedTrustScore } from "../services/trustScoreService.js";

const router = express.Router();

// Get farmer's crops
router.get("/my-crops/:id", async (req, res) => {
  try {
    const crops = await Crop.find({ farmer: req.params.id });
    res.json(crops);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get farmer's trust score (full calculation with breakdown)
router.get("/trust-score/:farmerId", async (req, res) => {
  try {
    const result = await calculateTrustScore(req.params.farmerId);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get cached trust score (fast, for listings)
router.get("/trust-score-cached/:farmerId", async (req, res) => {
  try {
    const result = await getCachedTrustScore(req.params.farmerId);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Batch: get trust scores for multiple farmers
router.post("/trust-scores-batch", async (req, res) => {
  try {
    const { farmerIds } = req.body;
    if (!farmerIds || !Array.isArray(farmerIds)) {
      return res.status(400).json({ error: "farmerIds array required" });
    }

    // Use cached scores for performance
    const farmers = await Farmer.find({ user: { $in: farmerIds } });
    const scoreMap = {};
    
    const GRADES = [
      { min: 90, grade: "Platinum", emoji: "🏆", label: "Exceptional" },
      { min: 75, grade: "Gold",     emoji: "🥇", label: "Highly Trusted" },
      { min: 60, grade: "Silver",   emoji: "🥈", label: "Trusted" },
      { min: 40, grade: "Bronze",   emoji: "🥉", label: "Building Trust" },
      { min: 0,  grade: "New",      emoji: "🌱", label: "Getting Started" },
    ];

    for (const f of farmers) {
      const score = f.trustScore || 0;
      const gradeInfo = GRADES.find(g => score >= g.min) || GRADES[GRADES.length - 1];
      scoreMap[f.user.toString()] = {
        score,
        grade: gradeInfo.grade,
        emoji: gradeInfo.emoji,
        label: gradeInfo.label
      };
    }

    // Fill in missing farmers with default
    for (const id of farmerIds) {
      if (!scoreMap[id]) {
        scoreMap[id] = { score: 0, grade: "New", emoji: "🌱", label: "Getting Started" };
      }
    }

    res.json(scoreMap);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
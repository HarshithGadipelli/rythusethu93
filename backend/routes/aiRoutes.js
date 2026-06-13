import express from "express";
import { parseIntent } from "../controllers/aiController.js";
import AILog from "../models/AILog.js";
import { GoogleGenerativeAI } from "@google/generative-ai";
import Delivery from "../models/Delivery.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();
router.post("/parse", parseIntent);

// Advanced AI Chat with RAG Context
router.post("/chat", async (req, res) => {
  try {
    const { prompt, role, userId } = req.body;
    if (!prompt) return res.status(400).json({ error: "No prompt provided" });

    // 1. RAG System: Fetch past 5-star responses for similar roles as context
    const pastContexts = await AILog.find({ role, satisfactionScore: 5 })
      .sort({ createdAt: -1 })
      .limit(3)
      .select("prompt response");

    let contextString = "";
    if (pastContexts.length > 0) {
      contextString = "Here are some highly rated examples of past interactions you should learn from:\n";
      pastContexts.forEach(c => {
        contextString += `User: ${c.prompt}\nYou: ${c.response}\n\n`;
      });
    }

    // 2. Contextual Memory: Fetch the last 3 chats of this specific user
    const userHistory = await AILog.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(3)
      .select("prompt response");
    
    let memoryString = "";
    if (userHistory.length > 0) {
      memoryString = "Here is the recent conversation history with this user:\n";
      userHistory.reverse().forEach(h => {
        memoryString += `User: ${h.prompt}\nYou: ${h.response}\n\n`;
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    let aiResponseText = "";

    if (apiKey && apiKey.trim() !== "") {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

      const finalPrompt = `
      You are the Rythu Sethu 4.0 Advanced AI Assistant. You help farmers, customers, and agents.
      User Role: ${role || "User"}
      ${contextString}
      ${memoryString}
      User Query: "${prompt}"
      
      Provide a helpful, precise, and friendly answer. Do not use markdown code blocks unless providing code.
      `;

      const result = await model.generateContent(finalPrompt);
      aiResponseText = result.response.text();
    } else {
      // Fallback if no real API key
      aiResponseText = "Hello! I am your Rythu Sethu AI Assistant. I see you asked: '" + prompt + "'. (Note: This is a fallback response because the Gemini API key is not configured. Please add it in your .env file to unlock my advanced reasoning and self-learning capabilities!)";
    }

    // Log the interaction
    const logEntry = await AILog.create({
      user: userId,
      role,
      prompt,
      response: aiResponseText,
      contextUsed: pastContexts.map(c => c._id)
    });

    res.json({ response: aiResponseText, logId: logEntry._id });
  } catch (error) {
    console.error("AI Chat Error:", error);
    res.status(500).json({ error: "Failed to process chat" });
  }
});

// Rate an AI interaction (Self-Learning Loop)
router.put("/rate/:logId", async (req, res) => {
  try {
    const { score, feedback } = req.body;
    if (!score || score < 1 || score > 5) return res.status(400).json({ error: "Invalid score" });

    const log = await AILog.findByIdAndUpdate(req.params.logId, {
      satisfactionScore: score,
      feedback
    }, { new: true });

    res.json(log);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Verify Delivery Photos via Gemini Vision
router.post("/verify-delivery", async (req, res) => {
  try {
    const { deliveryId } = req.body;
    const delivery = await Delivery.findById(deliveryId);

    if (!delivery) return res.status(404).json({ error: "Delivery not found" });
    if (!delivery.pickupPhoto || !delivery.deliveryPhoto) {
      return res.status(400).json({ error: "Both pickup and delivery photos are required for verification" });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ error: "Gemini API Key is missing. Cannot perform AI vision check." });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    // Function to read file and convert to generative AI part
    function fileToGenerativePart(filePath, mimeType) {
      return {
        inlineData: {
          data: Buffer.from(fs.readFileSync(filePath)).toString("base64"),
          mimeType
        },
      };
    }

    const pickupPath = path.join(__dirname, "..", "public", delivery.pickupPhoto);
    const deliveryPath = path.join(__dirname, "..", "public", delivery.deliveryPhoto);

    if (!fs.existsSync(pickupPath) || !fs.existsSync(deliveryPath)) {
      return res.status(404).json({ error: "Image files not found on server" });
    }

    // Determine mime types based on extension
    const getMimeType = (filePath) => {
      const ext = path.extname(filePath).toLowerCase();
      if (ext === '.png') return 'image/png';
      if (ext === '.webp') return 'image/webp';
      if (ext === '.heic') return 'image/heic';
      return 'image/jpeg';
    };

    const imageParts = [
      fileToGenerativePart(pickupPath, getMimeType(pickupPath)),
      fileToGenerativePart(deliveryPath, getMimeType(deliveryPath)),
    ];

    const prompt = `
    You are an AI authenticity verification system for an agricultural supply chain. 
    I am providing you with two images: 
    Image 1: The product picked up by the delivery agent at the farm.
    Image 2: The product about to be delivered to the market/customer by the agent.
    
    Task: Carefully examine both images. Are they showing the exact same agricultural product (same type, roughly same quantity, same packaging if visible, same quality)? Is there any sign of tampering or swapping (e.g. they picked up premium organic tomatoes but are delivering cheap rotten tomatoes, or different crop entirely)?
    
    Output your answer strictly in JSON format without any markdown wrappers or backticks. The JSON must have:
    {
      "isMatch": true or false,
      "reasoning": "A short explanation of your decision"
    }
    `;

    const result = await model.generateContent([prompt, ...imageParts]);
    const responseText = result.response.text().trim().replace(/^```json/i, "").replace(/```$/, "").trim();
    
    let aiAnalysis;
    try {
      aiAnalysis = JSON.parse(responseText);
    } catch (e) {
      console.error("Failed to parse Gemini JSON:", responseText);
      aiAnalysis = { isMatch: false, reasoning: "AI analysis failed to output valid JSON format." };
    }

    delivery.aiVerificationResult = aiAnalysis.isMatch ? "match" : "mismatch";
    delivery.aiVerificationNotes = aiAnalysis.reasoning;
    await delivery.save();

    res.json({
      success: true,
      result: delivery.aiVerificationResult,
      notes: delivery.aiVerificationNotes
    });

  } catch (error) {
    console.error("AI Delivery Verification Error:", error);
    res.status(500).json({ error: "Failed to process AI image verification." });
  }
});

export default router;

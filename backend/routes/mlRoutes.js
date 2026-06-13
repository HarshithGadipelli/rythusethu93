import express from "express";
import { 
  suggestCrop, 
  predictDemand, 
  analyzeNutrition, 
  farmerSuggestions,
  routeOptimize,
  marketBasketAnalysis,
  predictYield,
  predictPriceTrends,
  predictDeliveryETA,
  analyzeSentiment
} from "../controllers/mlController.js";

const router = express.Router();

router.post("/crop-suggest", suggestCrop);
router.post("/demand-predict", predictDemand);
router.post("/nutrition", analyzeNutrition);
router.post("/farmer-suggest", farmerSuggestions);
router.post("/route-optimize", routeOptimize);
router.post("/market-basket", marketBasketAnalysis);

router.post("/predict-yield", predictYield);
router.post("/price-trends", predictPriceTrends);
router.post("/predict-eta", predictDeliveryETA);
router.post("/analyze-sentiment", analyzeSentiment);

export default router;
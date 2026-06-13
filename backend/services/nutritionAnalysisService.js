export const getNutritionAnalysis = (crop) => {
  // Comprehensive mock nutrition database
  const nutritionDB = {
    "tomato": { calories: 18, protein: 0.9, carbs: 3.9, fat: 0.2, fiber: 1.2, vitamins: ["Vitamin C", "Vitamin K", "Potassium", "Folate"], benefits: ["Heart Health", "Skin Health", "Cancer Prevention"] },
    "rice": { calories: 130, protein: 2.7, carbs: 28, fat: 0.3, fiber: 0.4, vitamins: ["Vitamin B1", "Iron", "Magnesium"], benefits: ["Energy Provider", "Gluten Free"] },
    "potato": { calories: 77, protein: 2, carbs: 17, fat: 0.1, fiber: 2.2, vitamins: ["Vitamin C", "Vitamin B6", "Potassium"], benefits: ["Digestive Health", "Blood Pressure Control"] },
    "wheat": { calories: 340, protein: 13.2, carbs: 72, fat: 2.5, fiber: 10.7, vitamins: ["Selenium", "Manganese", "Phosphorus"], benefits: ["High Fiber", "Metabolism Boost"] },
    "onion": { calories: 40, protein: 1.1, carbs: 9.3, fat: 0.1, fiber: 1.7, vitamins: ["Vitamin C", "Vitamin B6", "Potassium"], benefits: ["Antioxidant", "Bone Health"] }
  };
  
  const lower = crop.toLowerCase();
  const data = nutritionDB[lower] || { 
    calories: 50, protein: 1.5, carbs: 10, fat: 0.5, fiber: 2, 
    vitamins: ["Vitamin A", "Vitamin C", "Iron", "Calcium", "Zinc"], 
    benefits: ["Immunity Boost", "General Wellness"] 
  };
  
  return {
    crop,
    nutrition: {
      calories: `${data.calories} kcal`,
      protein: `${data.protein} g`,
      carbs: `${data.carbs} g`,
      fat: `${data.fat} g`,
      fiber: `${data.fiber} g`
    },
    vitamins: data.vitamins,
    health_benefits: data.benefits
  };
};
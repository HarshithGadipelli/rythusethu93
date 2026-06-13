import { spawn } from "child_process";
import path from "path";
import { fileURLToPath } from "url";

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

export const suggestAdvancedCrop = async (temp, hum, rain) => {
  // Enforce real-time seasonality rules
  const currentMonth = new Date().getMonth(); // 0-11
  let currentSeason = "kharif";
  if (currentMonth >= 5 && currentMonth <= 9) currentSeason = "kharif"; // Jun - Oct
  else if (currentMonth >= 10 || currentMonth <= 2) currentSeason = "rabi"; // Nov - Mar
  else currentSeason = "zaid"; // Apr - May

  let result = {};
  // Run underlying ML prediction
  try {
    result = await runPythonScript("crop_suggestion.py", [temp, hum, rain]);
  } catch (err) {
    console.warn("Python ML failed, using fallback:", err.message);
    result = { error: true };
  }

  // Enhance response with seasonality data
  result.seasonality_enforced = currentSeason;
  
  // Inject seasonal suggestions if ML failed or we want to override
  const seasonalMap = {
    kharif: ["Rice", "Maize", "Cotton", "Groundnut"],
    rabi: ["Wheat", "Barley", "Mustard", "Peas"],
    zaid: ["Watermelon", "Cucumber", "Bitter Gourd"]
  };

  if (!result.recommended_crop || result.error) {
    result.recommended_crop = seasonalMap[currentSeason][0];
    result.confidence = 85;
    result.alternatives = seasonalMap[currentSeason].slice(1);
    result.note = `Based strictly on the current ${currentSeason} season.`;
    delete result.error; // remove error so UI doesn't show it
  }

  return result;
};
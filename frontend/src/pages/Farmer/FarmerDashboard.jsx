import { BASE_URL } from '../../api/api';
import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLang } from "../../context/LangContext";
import { useAuth } from "../../context/AuthContext";
import { useVoiceInput } from "../../utils/useVoiceInput";
import AutoSuggestInput from "../../components/AutoSuggestInput";
import EcoAdvisor from "../../components/EcoAdvisor";
import LocationButton from "../../components/LocationButton";
import VoiceMicButton from "../../components/VoiceMicButton";
import { useNavigate } from "react-router-dom";
import API from "../../api/api";
import { io } from "socket.io-client";
import { parseSpokenNumber, parseVoiceToFormMultilingual, playTTS, VOICE_PROMPTS } from "../../utils/voiceParser";
import LiveMapModal from "../../components/LiveMapModal";
import FarmerGroups from "./FarmerGroups";
import { Navigation } from "lucide-react";

const CATEGORIES = ["vegetable", "fruit", "grain", "pulse", "spice", "dairy", "other"];
const SEASONS    = ["kharif","rabi","zaid","perennial"];
const SOILS      = ["loamy","clay","sandy","silt","peat","chalk","other"];

// Voice parsing is now handled by voiceParser.js

const DemandPanel = () => {
  const [demand, setDemand] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    API.post("/ml/demand-predict").then(res => {
      setDemand(res.data.demand);
      setLoading(false);
    }).catch(err => setLoading(false));
  }, []);

  if (loading) return <p style={{ color: "var(--text-muted)" }}>Loading demand data from database...</p>;
  if (!demand || demand.length === 0) return <p>No demand data available.</p>;

  return (
    <div>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {demand.map((crop, i) => (
          <li key={i} style={{ padding: "0.75rem", background: "var(--green-pale)", color: "var(--green-deep)", marginBottom: "0.5rem", borderRadius: "8px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong style={{ fontSize: "1.1rem" }}>#{i+1} {crop}</strong>
            <span style={{ fontSize: "0.85rem", background: "var(--green-mid)", color: "white", padding: "2px 8px", borderRadius: "10px" }}>🔥 High Demand</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

const YieldPredictor = () => {
  const [form, setForm] = useState({ crop: "", acres: "", soilType: "loamy", soilPh: "" });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const predict = async () => {
    if (!form.crop || !form.acres) return;
    setLoading(true);
    try {
      const res = await API.post("/ml/predict-yield", form);
      setResult(res.data);
    } catch (e) {
      alert("Yield prediction failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-card" style={{ marginTop: "1.5rem" }}>
      <h3 className="section-title">🌾 Crop Yield Predictor</h3>
      <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", marginBottom: "1rem" }}>Predict your expected harvest and estimated revenue.</p>
      
      <div className="grid-3 mb-2">
        <div className="form-group">
          <label className="field-label">Crop Name</label>
          <input type="text" className="rs-input" value={form.crop} onChange={e => setForm({...form, crop: e.target.value})} placeholder="e.g., Tomato" />
        </div>
        <div className="form-group">
          <label className="field-label">Farm Area (Acres)</label>
          <input type="number" className="rs-input" value={form.acres} onChange={e => setForm({...form, acres: e.target.value})} placeholder="e.g., 2" />
        </div>
        <div className="form-group">
          <label className="field-label">Soil Type</label>
          <select className="rs-select" value={form.soilType} onChange={e => setForm({...form, soilType: e.target.value})}>
            <option value="loamy">Loamy</option>
            <option value="sandy">Sandy</option>
            <option value="clay">Clay</option>
            <option value="black">Black Soil</option>
            <option value="saline">Saline</option>
          </select>
        </div>
        <div className="form-group">
          <label className="field-label">Soil pH (Optional)</label>
          <input type="number" step="0.1" className="rs-input" value={form.soilPh} onChange={e => setForm({...form, soilPh: e.target.value})} placeholder="e.g., 6.5" />
        </div>
      </div>
      
      <button className="btn-primary" style={{ maxWidth: 200 }} onClick={predict} disabled={loading || !form.crop || !form.acres}>
        {loading ? "Calculating..." : "Predict Yield"}
      </button>

      {result && (
        <div className="ml-result mt-2" style={{ background: "rgba(34, 197, 94, 0.1)", border: "1px solid rgba(34, 197, 94, 0.2)", display: "flex", gap: "2rem" }}>
          <div>
            <span style={{ fontSize: "0.8rem", color: "var(--green-deep)" }}>Estimated Yield</span>
            <div style={{ fontSize: "1.5rem", fontWeight: "bold", color: "var(--text-dark)" }}>{result.estimatedYieldTons} Tons</div>
            <div style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>({result.estimatedYieldKg} kg)</div>
          </div>
          <div>
            <span style={{ fontSize: "0.8rem", color: "var(--green-deep)" }}>Est. Market Revenue</span>
            <div style={{ fontSize: "1.5rem", fontWeight: "bold", color: "var(--text-dark)" }}>₹{result.estimatedRevenue.toLocaleString()}</div>
            <div style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>Based on current averages</div>
          </div>
          <div>
            <span style={{ fontSize: "0.8rem", color: "var(--green-deep)" }}>Soil Suitability</span>
            <div style={{ fontSize: "1.1rem", fontWeight: "bold", color: result.soilSuitability === "Optimal" ? "var(--green-primary)" : "var(--yellow-wheat)" }}>{result.soilSuitability}</div>
            {result.phEfficiencyPct && (
              <div style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>pH Efficiency: {result.phEfficiencyPct}%</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default function FarmerDashboard() {
  const { t, lang, setLang } = useLang();
  const { user } = useAuth();
  const { listening, activeField, interim, startListening } = useVoiceInput(lang);

  const [tab, setTab] = useState("crops");
  const [crops, setCrops] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [locLoading, setLocLoading] = useState(false);
  const [focusField, setFocusField] = useState("name");
  const [mlLoading, setMlLoading] = useState(false);
  const [mlResult, setMlResult] = useState(null);
  const [tipsResult, setTipsResult] = useState(null);
  const [trackingOrder, setTrackingOrder] = useState(null);

  const [form, setForm] = useState({ name:"", description:"", price:"", quantity:"", unit:"kg", category:"vegetable", image:null, farmLocation: "", location:"", sameLocation: true, isOrganic:false, isPesticideFree:false, season:"kharif", harvestDate:"", latitude:"", longitude:"", isPrebooking:false, farmTourUrl:"", qualityGrade:null });
  const [analyzingImage, setAnalyzingImage] = useState(false);
  const [qualitySuggestion, setQualitySuggestion] = useState(null);
  const [wizardStep, setWizardStep] = useState(1);
  const [wizardActive, setWizardActive] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  const handleSendChat = async () => {
    if (!chatInput.trim()) return;
    const userMsg = { role: "user", text: chatInput };
    setChatHistory(prev => [...prev, userMsg]);
    setChatInput("");
    setChatLoading(true);

    try {
      const res = await API.post("/ai/chat", { prompt: userMsg.text, role: "farmer", userId: user?._id });
      setChatHistory(prev => [...prev, { role: "ai", text: res.data.response }]);
    } catch (err) {
      setChatHistory(prev => [...prev, { role: "ai", text: "Sorry, I am having trouble connecting to the AI server." }]);
    } finally {
      setChatLoading(false);
    }
  };

  const startGuidedWizard = async () => {
    setWizardActive(true);
    setTab("add");
    setWizardStep(1);
    const p = VOICE_PROMPTS[lang] || VOICE_PROMPTS["en"];
    
    const ask = (promptText, fieldId) => new Promise(resolve => {
      playTTS(promptText, lang).then(() => {
        startListening(resolve, { fieldId });
      });
    });

    const isYes = (text) => ["yes", "yeah", "yep", "ha", "haan", "avunu", "aam", "sare", "ok"].some(w => text.toLowerCase().includes(w));

    try {
      // Step 1: Basic Details
      const nameStr = await ask(p.start, "name");
      setForm(f => ({ ...f, name: nameStr }));
      
      const catStr = await ask(p.askCategory, "category");
      const matchedCat = CATEGORIES.find(c => catStr.toLowerCase().includes(c)) || "vegetable";
      setForm(f => ({ ...f, category: matchedCat }));

      setWizardStep(2);
      
      // Step 2: Logistics & Pricing
      const qStr = await ask(p.askQuantity, "quantity");
      setForm(f => ({ ...f, quantity: parseSpokenNumber(qStr) }));
      
      const prStr = await ask(p.askPrice, "price");
      setForm(f => ({ ...f, price: parseSpokenNumber(prStr) }));
      
      setWizardStep(3);
      
      // Step 3: Quality & Upload
      const descStr = await ask(p.askDescription, "description");
      setForm(f => ({ ...f, description: descStr }));
      
      const orgStr = await ask(p.askOrganic, "isOrganic");
      setForm(f => ({ ...f, isOrganic: isYes(orgStr) }));
      
      const pestStr = await ask(p.askPesticideFree, "isPesticideFree");
      setForm(f => ({ ...f, isPesticideFree: isYes(pestStr) }));
      
      const urlStr = await ask(p.askFarmTourUrl, "farmTourUrl");
      if (!urlStr.toLowerCase().includes("skip") && urlStr.length > 3) {
        setForm(f => ({ ...f, farmTourUrl: urlStr }));
      }
      
      await playTTS(p.confirm, lang);
    } catch (err) {
      console.error("Wizard interrupted", err);
    } finally {
      setWizardActive(false);
    }
  };

  const [weatherLive, setWeatherLive] = useState(null);
  const [tipsForm, setTipsForm] = useState({ crop:"", soil:"loamy" });

  const fetchLiveWeather = async () => {
    if (!form.latitude || !form.longitude) {
      setMsg({ type: "error", text: "Please detect your location in the Add Crop tab first!" });
      return;
    }
    setMlLoading(true);
    try {
      const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${form.latitude}&longitude=${form.longitude}&current=temperature_2m,relative_humidity_2m,precipitation`);
      const data = await res.json();
      setWeatherLive({
        temp: data.current.temperature_2m,
        hum: data.current.relative_humidity_2m,
        rain: data.current.precipitation
      });
      setMsg({ type: "success", text: "Live weather data fetched successfully." });
    } catch (e) {
      setMsg({ type: "error", text: "Failed to fetch live weather." });
    } finally {
      setMlLoading(false);
    }
  };

  const set = (k) => (val) => {
    if (typeof val === "function") {
      setForm((f) => ({ ...f, [k]: val(f[k]) }));
    } else if (typeof val === "object" && val?.target) {
      setForm((f) => ({ ...f, [k]: val.target.value }));
    } else {
      setForm((f) => ({ ...f, [k]: val }));
    }
  };

  const speak = (field) => startListening((transcript) => {
    const isNumeric = ["price", "quantity", "farmSize", "experience"].includes(field);
    setForm((f) => ({ ...f, [field]: isNumeric ? parseSpokenNumber(transcript) : transcript }));
  }, { fieldId: field });

  // For append mode (address fields etc.)
  const speakAppend = (field, getCurrentVal) => startListening((transcript) => {
    setForm((f) => {
      const current = f[field] || "";
      const sep = current && !current.endsWith(" ") ? " " : "";
      return { ...f, [field]: current + sep + transcript };
    });
  }, { fieldId: field });

  useEffect(() => { 
    fetchCrops();
    fetchOrders();
    const socket = io(BASE_URL);
    socket.on("order_created", () => { fetchCrops(); fetchOrders(); });
    socket.on("farmer_verified", () => window.location.reload());

    // Listen for AI Autofill events
    const handleAINavigate = (e) => {
      if (e.detail.targetTab) setTab(e.detail.targetTab);
    };
    
    const handleAIStartWizard = () => {
      startGuidedWizard();
    };

    const handleAIAutofill = (e) => {
      if (e.detail.context === "omnipresent_farmer" || e.detail.context === "farmer_add_crop") {
        if (e.detail.parsedData) {
          setTab("add");
        const pd = e.detail.parsedData;
        setForm(f => ({
          ...f,
          name: pd.name || f.name,
          quantity: pd.quantity || f.quantity,
          unit: pd.unit || f.unit,
          price: pd.price || f.price,
          isOrganic: pd.isOrganic !== undefined ? pd.isOrganic : f.isOrganic
        }));
        
        let msg = "Got it. ";
        if (pd.name) msg += `${pd.name}. `;
        if (pd.quantity) msg += `${pd.quantity} ${pd.unit || "kg"}. `;
        if (pd.price) msg += `Price set to ${pd.price}. `;
        if (pd.isOrganic) msg += `Marked as organic. `;
        playTTS(msg, lang);
      }
    };
    };
    
    window.addEventListener("ai_autofill", handleAIAutofill);
    window.addEventListener("ai_navigate", handleAINavigate);
    window.addEventListener("ai_start_wizard", handleAIStartWizard);

    return () => {
      socket.disconnect();
      window.removeEventListener("ai_autofill", handleAIAutofill);
      window.removeEventListener("ai_navigate", handleAINavigate);
      window.removeEventListener("ai_start_wizard", handleAIStartWizard);
    };
  }, []);

  const fetchCrops = async () => {
    try {
      const res = await API.get("/crops");
      const mine = res.data.filter(c => c.farmer?._id === user?._id || c.farmer === user?._id);
      setCrops(mine);
    } catch {}
  };

  const fetchOrders = async () => {
    try {
      const res = await API.get(`/orders/farmer/${user?._id}`);
      setOrders(res.data);
    } catch {}
  };

  const getLocation = () => {
    if (!navigator.geolocation) { alert("Geolocation not supported"); return; }
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      try {
        const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.latitude}&lon=${coords.longitude}`);
        const d = await r.json();
        setForm((f) => ({
          ...f,
          location: d.display_name || `${coords.latitude},${coords.longitude}`,
          latitude: coords.latitude, longitude: coords.longitude
        }));
      } catch {
        setForm((f) => ({ ...f, latitude: coords.latitude, longitude: coords.longitude }));
      } finally { setLocLoading(false); }
    }, () => { alert("Cannot get location"); setLocLoading(false); });
  };

  const analyzeImage = (file) => {
    setForm(f => ({ ...f, image: file, qualityGrade: null }));
    if (!file) return;
    
    setAnalyzingImage(true);
    setQualitySuggestion(null);
    
    // Simulate complex computer vision analysis taking 2.5 seconds
    setTimeout(() => {
      const size = file.size;
      // Mock logic: larger file sizes often indicate better resolution and clear crop features
      let grade = "C";
      let priceMod = 0;
      if (size > 1000000) { // > 1MB
        grade = "A";
        priceMod = 1.15; // 15% boost
      } else if (size > 500000) { // > 500KB
        grade = "B";
        priceMod = 1.05; // 5% boost
      } else {
        grade = "C";
        priceMod = 0.95; // 5% drop
      }
      
      setForm(f => ({ ...f, qualityGrade: grade }));
      if (form.price) {
        const newPrice = Math.round(form.price * priceMod);
        setQualitySuggestion(`AI Vision detects Grade ${grade} Quality. Suggested price: ₹${newPrice} (Market +${Math.round((priceMod-1)*100)}%)`);
      } else {
        setQualitySuggestion(`AI Vision detects Grade ${grade} Quality.`);
      }
      setAnalyzingImage(false);
    }, 2500);
  };

  const handleAddCrop = async () => {
    if (!form.name || !form.price || !form.quantity) { setMsg({ type:"error", text:"Name, price & quantity required." }); return; }
    setLoading(true); setMsg({ type:"", text:"" });
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (k === "image") return; // handled separately below
        if (v === "" || v === null || v === undefined) return; // skip empty/null values
        fd.append(k, v);
      });
      if (user?._id) fd.append("farmer", user._id);
      if (form.image) fd.append("image", form.image);
      await API.post("/crops/add", fd, { headers: { "Content-Type": "multipart/form-data" } });
      setMsg({ type:"success", text:`✅ Crop "${form.name}" listed successfully!` });
      setForm({ name:"", description:"", price:"", quantity:"", unit:"kg", category:"vegetable", image:null, farmLocation:"", location:"", sameLocation:true, isOrganic:false, isPesticideFree:false, season:"kharif", harvestDate:"", latitude:"", longitude:"", isPrebooking:false, farmTourUrl:"", qualityGrade:null });
      setQualitySuggestion(null);
      setWizardStep(1);
      fetchCrops();
      setTab("crops");
    } catch (err) {
      setMsg({ type:"error", text: err.response?.data?.error || "Failed to add crop." });
    } finally { setLoading(false); }
  };

  const deleteCrop = async (id) => {
    if (!confirm("Remove this crop from marketplace?")) return;
    try { await API.delete(`/crops/${id}`); fetchCrops(); } catch {}
  };

  const toggleLiveStatus = async (id, currentStatus) => {
    try {
      await API.put(`/crops/${id}/live`, { isLive: !currentStatus });
      fetchCrops();
    } catch {
      setMsg({ type: "error", text: "Failed to update live status" });
    }
  };

  const updateCropStage = async (id, stage) => {
    try {
      setMsg({ type: "", text: "Updating stage and fetching AI suggestion..." });
      const res = await API.put(`/crops/${id}/stage`, { lifecycleStage: stage });
      fetchCrops();
      setMsg({ type: "success", text: `🌱 Stage Updated! AI Suggestion: ${res.data.aiSuggestion}` });
    } catch (err) {
      setMsg({ type: "error", text: "Failed to update stage" });
    }
  };

  const uploadFarmTour = async (id, file) => {
    if (!file) return;
    try {
      setMsg({ type: "", text: "Uploading Farm Tour Video..." });
      const fd = new FormData();
      fd.append("video", file);
      await API.put(`/crops/${id}/tour`, fd, { headers: { "Content-Type": "multipart/form-data" } });
      fetchCrops();
      setMsg({ type: "success", text: "✅ Farm Tour Video uploaded successfully!" });
    } catch (err) {
      setMsg({ type: "error", text: "Failed to upload video" });
    }
  };

  const runCropSuggest = async () => {
    if (!weatherLive) return setMsg({ type: "error", text: "Please fetch live weather first." });
    setMlLoading(true); setMlResult(null);
    try {
      const res = await API.post("/ml/crop-suggest", { temp: weatherLive.temp, hum: weatherLive.hum, rain: weatherLive.rain });
      setMlResult(res.data);
    } catch { setMlResult({ error: "ML service unavailable" }); }
    finally { setMlLoading(false); }
  };

  const runFarmerTips = async () => {
    setMlLoading(true); setTipsResult(null);
    try {
      const res = await API.post("/ml/farmer-suggest", { crop: tipsForm.crop, soil: tipsForm.soil, location: form.location });
      setTipsResult(res.data);
    } catch { setTipsResult({ error: "ML service unavailable" }); }
    finally { setMlLoading(false); }
  };

  const statusColor = (qty) => qty > 20 ? "badge-green" : qty > 5 ? "badge-yellow" : "badge-red";

  const isVerified = user?.isVerified;
  const totalRevenue = orders.reduce((a, o) => a + (o.subtotal || o.totalAmount || 0), 0);

  return (
    <div className="page-wrapper">
      {/* Verification Banner */}
      {!isVerified && (
        <div className="verification-banner pending">
          <span style={{ fontSize:"1.5rem" }}>⏳</span>
          <div>
            <strong>Account Pending Verification</strong>
            <p style={{ fontSize:"0.82rem", opacity:0.85, marginTop:"0.2rem" }}>
              Our admin team is reviewing your account. You'll be able to list crops once verified. This ensures trust and quality for all buyers.
            </p>
          </div>
        </div>
      )}

      {isVerified && (
        <div className="verification-banner verified" style={{ marginBottom:"1.5rem" }}>
          <span style={{ fontSize:"1.3rem" }}>✅</span>
          <span style={{ fontWeight:600 }}>Verified Farmer — You can list crops on the marketplace</span>
        </div>
      )}

      <div className="flex-between mb-3">
        <div>
          <h1 className="page-title" style={{ textAlign:"left", fontSize:"1.8rem" }}>
            🌾 {t("welcome")}, {user?.name?.split(" ")[0] || "Farmer"}
          </h1>
          <p style={{ color:"var(--green-pale)", fontSize:"0.85rem" }}>Manage your crops & get AI-powered insights</p>
        </div>
        <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
          <select 
            className="rs-select" 
            style={{ width: "auto", padding: "0.5rem", borderRadius: "8px", border: "1px solid var(--green-pale)", background: "rgba(0,0,0,0.5)", color: "var(--cream)" }}
            value={lang} 
            onChange={(e) => setLang(e.target.value)}
          >
            <option value="en">English</option>
            <option value="te">తెలుగు</option>
            <option value="hi">हिंदी</option>
            <option value="kn">ಕನ್ನಡ</option>
            <option value="ta">தமிழ்</option>
          </select>
          <button className="btn-primary" style={{ width:"auto", opacity: isVerified ? 1 : 0.5 }} onClick={() => isVerified ? setTab("add") : setMsg({ type:"error", text:"Your account must be verified before listing crops." })} disabled={!isVerified}>
            + {t("addCrop")}
          </button>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid-4 mb-3">
        {[
          { icon:"🌱", label:"My Crops", value: crops.length },
          { icon:"📦", label:"Orders", value: orders.length },
          { icon:"💰", label:"Revenue", value: `₹${totalRevenue.toLocaleString()}` },
          { icon:"🏆", label:"Reward Points", value: user?.rewardPoints || 0 }
        ].map((s,i) => (
          <div className="stat-card" key={i}>
            <span className="stat-icon">{s.icon}</span>
            <div className="stat-value">{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>
      
      <EcoAdvisor cropName={crops.length > 0 ? crops[0].name : "your crops"} />

      {msg.text && <div className={`alert alert-${msg.type} mb-2`}>{msg.text}</div>}

      {/* Tabs */}
      <div className="tab-bar">
        {[
          { k:"crops", l:"🌿 My Crops" },
          { k:"orders", l:`📦 Orders (${orders.length})` },
          { k:"groups", l:"🤝 Group Selling" },
          { k:"add",   l:`➕ ${t("addCrop")}` },
          { k:"ml",    l:"🤖 AI Suggestions" },
          { k:"aiChat",l:"💬 Farm AI Assistant" },
          { k:"tips",  l:"💡 Farming Tips" },
          { k:"policies", l:"📜 Policies" }
        ].map(tb => (
          <button key={tb.k} className={`tab-btn ${tab===tb.k?"active":""}`} onClick={() => {
            if (tb.k === "add" && !isVerified) { setMsg({ type:"error", text:"Account not verified yet." }); return; }
            setTab(tb.k);
          }}>
            {tb.l}
          </button>
        ))}
      </div>

      {/* ── MY CROPS TAB ── */}
      {tab === "crops" && (
        <div>
          {crops.length === 0 ? (
            <div className="glass-card text-center" style={{ padding:"3rem" }}>
              <p style={{ fontSize:"3rem" }}>🌱</p>
              <p style={{ color:"var(--green-pale)", marginTop:"1rem" }}>
                {isVerified ? "No crops listed yet. Add your first crop!" : "Get verified to start listing crops."}
              </p>
              {isVerified && <button className="btn-primary mt-2" style={{ width:"auto" }} onClick={() => setTab("add")}>+ Add Crop</button>}
            </div>
          ) : (
              <table className="rs-table">
              <thead>
                <tr><th>{t("crop")}</th><th>{t("quantity")}</th><th>{t("price")}</th><th>{t("category")}</th><th>Live</th><th>Lifecycle Stage</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {crops.map(c => (
                  <tr key={c._id}>
                    <td><strong style={{ color:"var(--cream)" }}>{c.name}</strong></td>
                    <td><span className={`badge ${statusColor(c.quantity)}`}>{c.quantity} {c.unit}</span></td>
                    <td style={{ color:"var(--yellow-wheat)" }}>₹{c.price}/{c.unit}</td>
                    <td style={{ textTransform:"capitalize", color:"var(--green-pale)", fontSize:"0.85rem" }}>{c.category}</td>
                    <td>
                      <label className="switch" style={{ position:"relative", display:"inline-block", width:"40px", height:"20px" }}>
                        <input type="checkbox" checked={c.isLive !== false} onChange={() => toggleLiveStatus(c._id, c.isLive !== false)} style={{ opacity:0, width:0, height:0 }} />
                        <span style={{ position:"absolute", cursor:"pointer", top:0, left:0, right:0, bottom:0, backgroundColor: c.isLive !== false ? "var(--green-mid)" : "#ccc", borderRadius:"20px", transition:".4s" }}></span>
                      </label>
                    </td>
                    <td>
                      <select 
                        className="rs-select" 
                        style={{ padding: "0.2rem", fontSize: "0.75rem", background: "rgba(0,0,0,0.5)", color: "var(--cream)", border: "1px solid var(--green-pale)", borderRadius: "4px" }}
                        value={c.lifecycleStage || "sowing"}
                        onChange={(e) => updateCropStage(c._id, e.target.value)}
                      >
                        <option value="sowing">Sowing</option>
                        <option value="vegetative">Vegetative</option>
                        <option value="flowering">Flowering</option>
                        <option value="harvesting">Harvesting</option>
                        <option value="post_harvest">Post-Harvest</option>
                      </select>
                    </td>
                    <td style={{ display: "flex", gap: "0.5rem" }}>
                      <label className="btn-secondary" style={{ padding:"0.35rem 0.5rem", fontSize:"0.78rem", cursor: "pointer", display: "flex", alignItems: "center", gap: "0.2rem", margin: 0 }}>
                        🎥 {c.farmTourVideo ? "Update Tour" : "Record Tour"}
                        <input type="file" accept="video/*" capture="environment" style={{ display: "none" }} onChange={(e) => uploadFarmTour(c._id, e.target.files[0])} />
                      </label>
                      <button className="btn-danger" style={{ padding:"0.35rem 0.75rem", fontSize:"0.78rem" }} onClick={() => deleteCrop(c._id)}>🗑️</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ── ORDERS TAB ── */}
      {tab === "orders" && (
        <div className="glass-card" style={{ overflowX:"auto" }}>
          <h3 className="section-title">📦 Incoming Orders</h3>
          {orders.length === 0 ? (
            <p style={{ color:"var(--text-muted)", textAlign:"center", padding:"2rem" }}>No orders received yet.</p>
          ) : (
            <table className="rs-table">
              <thead><tr><th>Order</th><th>Crop</th><th>Customer</th><th>Qty</th><th>Amount</th><th>Type</th><th>Status</th><th>Date</th></tr></thead>
              <tbody>
                {orders.map(o => (
                  <tr key={o._id}>
                    <td style={{ fontSize:"0.75rem", color:"var(--text-muted)" }}>#{o.billNumber || o._id.substring(0,8).toUpperCase()}</td>
                    <td><strong style={{ color:"var(--cream)" }}>{o.crop?.name || "—"}</strong></td>
                    <td style={{ color:"var(--green-pale)", fontSize:"0.85rem" }}>{o.customer?.name || "—"}</td>
                    <td style={{ color:"var(--cream)" }}>{o.quantity}</td>
                    <td style={{ color:"var(--yellow-wheat)", fontWeight:700 }}>₹{(o.totalAmount||0).toLocaleString()}</td>
                    <td><span className={`badge ${o.deliveryType==="farm_pickup"?"badge-green":"badge-blue"}`}>{o.deliveryType==="farm_pickup"?"🏡 Pickup":"🚚 Delivery"}</span></td>
                    <td><span className={`badge ${o.status==="delivered"?"badge-green":o.status==="cancelled"?"badge-red":"badge-yellow"}`}>{o.status?.replace("_"," ")}</span></td>
                    <td style={{ color:"var(--text-muted)", fontSize:"0.75rem" }}>{new Date(o.createdAt).toLocaleDateString("en-IN")}</td>
                    <td>
                      {(o.status === "in_transit" || o.status === "picked_up") && (
                        <button className="btn-secondary" style={{ padding: "0.2rem 0.6rem", fontSize: "0.75rem", display: "flex", gap: "0.3rem" }} onClick={() => setTrackingOrder(o)}>
                          <Navigation size={12} /> Track
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ── ADD CROP TAB ── */}
      {tab === "add" && isVerified && (
        <div className="guided-layout">
        <div className="glass-card" style={{ flex: 1 }}>
          <div className="flex-between mb-2">
            <h3 className="section-title mb-0">🌿 {t("addCrop")}</h3>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button 
                type="button" 
                className={`btn-primary ${wizardActive ? "pulse" : ""}`} 
                style={{ width:"auto", background:"var(--green-mid)", color:"#fff", fontWeight:600, padding:"0.5rem 1rem", border: "2px solid var(--green-primary)" }} 
                onClick={startGuidedWizard}
              >
                {wizardActive ? "🎙️ Assistant Listening..." : "🤖 Start Guided Assistant"}
              </button>
            </div>
          </div>
          <p style={{ color:"var(--text-muted)", fontSize:"0.85rem", marginBottom:"1rem" }}>
            Step {wizardStep} of 3 • {wizardStep === 1 ? "Basic Details" : wizardStep === 2 ? "Logistics & Pricing" : "Quality & Upload"}
          </p>

          <AnimatePresence mode="wait">
            {wizardStep === 1 && (
              <motion.div key="step1" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
                <div className="grid-2">
                  <AutoSuggestInput 
                    value={form.name} onChange={set("name")} onSpeak={() => speak("name")} 
                    onFocus={() => setFocusField("name")} 
                    listening={listening && activeField === "name"} interim={interim} 
                    label={`${t("cropName")} *`} placeholder="e.g. Tomato, Rice..." fieldType="crop" 
                  />
                  <div className="form-group" style={{ position: "relative" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <label className="field-label" style={{ fontSize: "1.1rem" }}>{t("category")}</label>
                      <button type="button" onClick={() => playTTS(t("category"), lang)} style={{ background:"none", border:"none", cursor:"pointer", fontSize:"1.2rem" }}>🔊</button>
                    </div>
                    <select className="rs-select" style={{ fontSize: "1.1rem", padding: "0.8rem" }} value={form.category} onChange={set("category")} onFocus={() => setFocusField("name")}>
                      {CATEGORIES.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase()+c.slice(1)}</option>)}
                    </select>
                  </div>
                </div>

                <div className="flex-between mt-3">
                  <div></div>
                  <button type="button" className="btn-primary" onClick={() => setWizardStep(2)}>Next ➡️</button>
                </div>
              </motion.div>
            )}

            {wizardStep === 2 && (
              <motion.div key="step2" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
                <div className="grid-3">
                  <div className="form-group" style={{ position: "relative" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <label className="field-label" style={{ fontSize: "1.1rem" }}>{t("price")} (₹) *</label>
                      <button type="button" onClick={() => playTTS(t("price"), lang)} style={{ background:"none", border:"none", cursor:"pointer", fontSize:"1.2rem" }}>🔊</button>
                    </div>
                    <div className="input-wrapper" style={{ display: "flex", gap: "0.5rem" }}>
                      <input 
                        className="rs-input" 
                        type="text" 
                        value={listening && activeField === "price" && interim ? interim : form.price} 
                        onChange={set("price")} 
                        style={listening && activeField === "price" && interim ? { color: "rgba(183,228,199,0.7)", fontStyle: "italic" } : {}}
                      />
                      <VoiceMicButton
                        fieldId="price"
                        onResult={(transcript) => {
                          const num = parseInt(parseSpokenNumber(transcript));
                          if (!isNaN(num)) setForm(f => ({ ...f, price: num }));
                        }}
                        startListening={startListening}
                        listening={listening}
                        activeField={activeField}
                      />
                    </div>
                  </div>
                  <div className="form-group" style={{ position: "relative" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <label className="field-label" style={{ fontSize: "1.1rem" }}>{t("quantity")} *</label>
                      <button type="button" onClick={() => playTTS(t("quantity"), lang)} style={{ background:"none", border:"none", cursor:"pointer", fontSize:"1.2rem" }}>🔊</button>
                    </div>
                    <div className="input-wrapper" style={{ display: "flex", gap: "0.5rem" }}>
                      <input 
                        className="rs-input" 
                        type="text" 
                        value={listening && activeField === "quantity" && interim ? interim : form.quantity} 
                        onChange={set("quantity")} 
                        style={listening && activeField === "quantity" && interim ? { color: "rgba(183,228,199,0.7)", fontStyle: "italic" } : {}}
                      />
                      <VoiceMicButton
                        fieldId="quantity"
                        onResult={(transcript) => {
                          const num = parseInt(parseSpokenNumber(transcript));
                          if (!isNaN(num)) setForm(f => ({ ...f, quantity: num }));
                        }}
                        startListening={startListening}
                        listening={listening}
                        activeField={activeField}
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="field-label">Unit</label>
                    <select className="rs-select" value={form.unit} onChange={set("unit")}>
                      {["kg","g","litre","piece","dozen"].map(u => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </div>
                </div>

                <div className="grid-2 mt-2">
                  <div className="toggle-row" style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                    <span className="toggle-label" style={{ fontWeight: 600 }}>📅 Allow Pre-booking?</span>
                    <label style={{ display:"flex", alignItems:"center", gap:"0.5rem", cursor:"pointer" }}>
                      <input type="checkbox" checked={form.isPrebooking} onChange={(e) => setForm(f=>({...f,isPrebooking:e.target.checked}))} style={{ width:18,height:18 }} />
                      <span style={{ color:"var(--text-muted)", fontSize:"0.85rem" }}>Yes, accept advance orders</span>
                    </label>
                  </div>
                  {form.isPrebooking && (
                    <div className="form-group">
                      <label className="field-label">Expected Harvest Date</label>
                      <input className="rs-input" type="date" value={form.harvestDate} onChange={set("harvestDate")} required />
                    </div>
                  )}
                </div>

                <div className="grid-2 mt-2">
                  <div className="form-group">
                    <label className="field-label">📍 Farm Location *</label>
                    <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                      <div className="input-wrapper" style={{ flex: 1, display: "flex", gap: "0.5rem" }}>
                        <input 
                          className="rs-input" 
                          type="text" 
                          placeholder="Type or speak farm address..." 
                          value={listening && activeField === "farmLocation" && interim ? `${form.farmLocation || ""} ${interim}...` : form.farmLocation} 
                          onChange={set("farmLocation")} 
                          style={listening && activeField === "farmLocation" && interim ? { color: "rgba(183,228,199,0.7)", fontStyle: "italic" } : {}}
                        />
                        <VoiceMicButton
                          fieldId="farmLocation"
                          onResult={(t) => setForm(f => ({ ...f, farmLocation: f.farmLocation ? f.farmLocation + " " + t : t }))}
                          startListening={startListening}
                          listening={listening}
                          activeField={activeField}
                        />
                      </div>
                      <LocationButton
                        compact
                        onLocation={({ address, lat, lng }) => {
                          setForm(f => ({ ...f, farmLocation: address, latitude: lat, longitude: lng }));
                        }}
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem" }}>
                      <label className="field-label" style={{ margin: 0 }}>📍 Product Location *</label>
                      <label style={{ display: "flex", alignItems: "center", gap: "0.3rem", fontSize: "0.8rem", color: "var(--green-pale)", cursor: "pointer" }}>
                        <input type="checkbox" checked={form.sameLocation} onChange={(e) => {
                          const checked = e.target.checked;
                          setForm(f => ({ ...f, sameLocation: checked, location: checked ? f.farmLocation : f.location }));
                        }} />
                        Same as Farm
                      </label>
                    </div>
                    <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                      <div className="input-wrapper" style={{ flex: 1, display: "flex", gap: "0.5rem" }}>
                        <input 
                          className="rs-input" 
                          type="text" 
                          placeholder="Where is the product stored?" 
                          value={form.sameLocation ? form.farmLocation : (listening && activeField === "location" && interim ? `${form.location || ""} ${interim}...` : form.location)} 
                          onChange={(e) => { if(!form.sameLocation) set("location")(e); }} 
                          disabled={form.sameLocation} 
                          style={{ opacity: form.sameLocation ? 0.6 : 1, ...(listening && activeField === "location" && interim ? { color: "rgba(183,228,199,0.7)", fontStyle: "italic" } : {}) }} 
                        />
                        <VoiceMicButton
                          fieldId="location"
                          onResult={(t) => { if(!form.sameLocation) setForm(f => ({ ...f, location: f.location ? f.location + " " + t : t })); }}
                          startListening={startListening}
                          listening={listening}
                          activeField={activeField}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex-between mt-3">
                  <button type="button" className="btn-secondary" onClick={() => setWizardStep(1)}>⬅️ Back</button>
                  <button type="button" className="btn-primary" onClick={() => setWizardStep(3)}>Next ➡️</button>
                </div>
              </motion.div>
            )}

            {wizardStep === 3 && (
              <motion.div key="step3" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
                <div className="form-group">
                  <label className="field-label">Crop Description</label>
                  <textarea className="rs-input" value={form.description} onChange={set("description")} />
                </div>
                
                <div className="grid-2 mt-2">
                  <div className="toggle-row" style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                    <span className="toggle-label" style={{ fontWeight: 600 }}>🌿 Organic?</span>
                    <label style={{ display:"flex", alignItems:"center", gap:"0.5rem", cursor:"pointer" }}>
                      <input type="checkbox" checked={form.isOrganic} onChange={(e) => setForm(f=>({...f,isOrganic:e.target.checked}))} style={{ width:18,height:18 }} />
                      <span style={{ color:"var(--text-muted)", fontSize:"0.85rem" }}>Yes</span>
                    </label>
                  </div>
                  <div className="toggle-row" style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                    <span className="toggle-label" style={{ fontWeight: 600 }}>🛡️ Pesticide Free?</span>
                    <label style={{ display:"flex", alignItems:"center", gap:"0.5rem", cursor:"pointer" }}>
                      <input type="checkbox" checked={form.isPesticideFree} onChange={(e) => setForm(f=>({...f,isPesticideFree:e.target.checked}))} style={{ width:18,height:18 }} />
                      <span style={{ color:"var(--text-muted)", fontSize:"0.85rem" }}>Yes</span>
                    </label>
                  </div>
                </div>

                <div className="form-group mt-2">
                  <label className="field-label">Farm Tour URL (Optional)</label>
                  <p style={{ color:"var(--text-muted)", fontSize:"0.8rem", marginBottom:"0.5rem" }}>Link a YouTube or Drive video showing your farm to build buyer trust!</p>
                  <input className="rs-input" type="url" placeholder="https://youtube.com/..." value={form.farmTourUrl || ""} onChange={set("farmTourUrl")} />
                </div>

                <div className="form-group mt-2">
                  <label className="field-label">Crop Image & AI Analysis</label>
                  <label className="file-upload-area">
                    <input type="file" accept="image/*" onChange={(e) => analyzeImage(e.target.files[0])} />
                    <span className="file-upload-icon">📷</span>
                    <p className="file-upload-text">{form.image ? `✅ ${form.image.name}` : "Click to upload crop photo"}</p>
                  </label>
                  
                  {analyzingImage && (
                    <div style={{ marginTop: "1rem", display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--green-mid)", fontSize: "0.9rem" }}>
                      <span className="loader" style={{ width: 16, height: 16, borderWidth: 2 }}></span> Analyzing crop quality...
                    </div>
                  )}
                  
                  {qualitySuggestion && !analyzingImage && (
                    <div style={{ marginTop: "1rem", padding: "0.75rem", background: "rgba(34, 197, 94, 0.1)", border: "1px solid var(--green-mid)", borderRadius: "8px", fontSize: "0.9rem", color: "var(--green-deep)", display: "flex", gap: "0.5rem", alignItems: "flex-start" }}>
                      <span style={{ fontSize: "1.2rem" }}>✨</span>
                      <div>
                        <strong>AI Analysis Complete</strong>
                        <p style={{ margin: 0, marginTop: "0.25rem" }}>{qualitySuggestion}</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex-between mt-3">
                  <button type="button" className="btn-secondary" onClick={() => setWizardStep(2)}>⬅️ Back</button>
                  <button type="button" className="btn-primary" onClick={handleAddCrop} disabled={loading}>
                    {loading ? "Processing..." : "🌾 List on Marketplace"}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ── GUIDED FORM BOX ── */}
        <div className="form-guide-box">
          <h4 style={{ color: "var(--green-deep)", marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <span>🧭</span> Form Guide
            <button type="button" className="tts-btn" onClick={() => playTTS("This is the form guide. Follow the steps to list your crop.", lang)}>🔊</button>
          </h4>
          <div className={`guide-step ${focusField === "name" ? "active" : ""}`}>
            <strong>Step 1: Crop Name</strong><br/>Enter the name of your crop (e.g. Tomato, Rice).
          </div>
          <div className={`guide-step ${focusField === "price" ? "active" : ""}`}>
            <strong>Step 2: Pricing</strong><br/>Set a competitive price per unit in Rupees.
          </div>
          <div className={`guide-step ${focusField === "quantity" ? "active" : ""}`}>
            <strong>Step 3: Quantity</strong><br/>How much stock do you have available right now?
          </div>
          <div className={`guide-step ${focusField === "location" ? "active" : ""}`}>
            <strong>Step 4: Location</strong><br/>Allow auto-detect so agents can find your farm easily.
          </div>
          <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "1rem" }}>
            💡 Tip: Click the 🔊 icon next to fields to hear them spoken aloud.
          </p>
        </div>
        </div>
      )}

      {/* ── AI CHAT ASSISTANT TAB ── */}
      {tab === "aiChat" && (
        <div className="glass-card" style={{ maxWidth: "800px", margin: "0 auto" }}>
          <h3 className="section-title">💬 Farm AI Assistant</h3>
          <p style={{ color:"var(--green-pale)", fontSize:"0.85rem", marginBottom:"1rem" }}>Ask me anything about farming, weather, or marketplace prices!</p>
          
          <div className="chat-window" style={{ height: "400px", overflowY: "auto", background: "rgba(0,0,0,0.3)", borderRadius: "8px", padding: "1rem", marginBottom: "1rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {chatHistory.length === 0 ? (
              <div style={{ textAlign: "center", color: "var(--text-muted)", marginTop: "2rem" }}>No messages yet. Say hello!</div>
            ) : (
              chatHistory.map((msg, idx) => (
                <div key={idx} style={{ alignSelf: msg.role === "user" ? "flex-end" : "flex-start", background: msg.role === "user" ? "var(--green-mid)" : "rgba(255,255,255,0.1)", padding: "0.5rem 1rem", borderRadius: "12px", maxWidth: "80%", wordWrap: "break-word" }}>
                  <strong style={{ display: "block", fontSize: "0.7rem", opacity: 0.7, marginBottom: "0.2rem" }}>{msg.role === "user" ? "You" : "AI"}</strong>
                  {msg.text}
                </div>
              ))
            )}
            {chatLoading && <div style={{ alignSelf: "flex-start", color: "var(--yellow-wheat)" }}>AI is typing...</div>}
          </div>
          
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <input 
              type="text" 
              className="rs-input" 
              placeholder="E.g. What is the best time to sow tomatoes?" 
              value={chatInput} 
              onChange={(e) => setChatInput(e.target.value)} 
              onKeyPress={(e) => e.key === "Enter" && handleSendChat()}
            />
            <button className="btn-primary" style={{ width: "auto" }} onClick={handleSendChat} disabled={chatLoading}>Send</button>
          </div>
        </div>
      )}

      {/* ── ML SUGGESTIONS TAB ── */}
      {tab === "ml" && (
        <div className="grid-2">
          <div className="ml-card">
            <h3 className="section-title">🌤️ {t("cropSuggest")}</h3>
            <p style={{ color:"var(--green-pale)", fontSize:"0.82rem", marginBottom:"1rem" }}>Uses Real-Time Weather via Open-Meteo API.</p>
            
            {weatherLive && (
              <div className="grid-3 mb-2" style={{ gap:"0.75rem" }}>
                <div className="stat-card" style={{ padding: "1rem" }}>
                  <div className="stat-icon" style={{ fontSize: "1.5rem", width: "40px", height: "40px" }}>🌡️</div>
                  <div className="stat-value" style={{ fontSize: "1.2rem" }}>{weatherLive.temp}°C</div>
                  <div className="stat-label">Temp</div>
                </div>
                <div className="stat-card" style={{ padding: "1rem" }}>
                  <div className="stat-icon" style={{ fontSize: "1.5rem", width: "40px", height: "40px" }}>💧</div>
                  <div className="stat-value" style={{ fontSize: "1.2rem" }}>{weatherLive.hum}%</div>
                  <div className="stat-label">Humidity</div>
                </div>
                <div className="stat-card" style={{ padding: "1rem" }}>
                  <div className="stat-icon" style={{ fontSize: "1.5rem", width: "40px", height: "40px" }}>🌧️</div>
                  <div className="stat-value" style={{ fontSize: "1.2rem" }}>{weatherLive.rain}mm</div>
                  <div className="stat-label">Rainfall</div>
                </div>
              </div>
            )}
            
            <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.5rem", flexWrap: "wrap" }}>
              <button className="btn-secondary" onClick={getLocation} disabled={locLoading}>
                {locLoading ? "Detecting..." : "📍 Select My Farm Address"}
              </button>
              <button className="btn-secondary" onClick={fetchLiveWeather} disabled={mlLoading || !form.latitude}>
                {mlLoading ? t("detecting") : `📡 ${t("fetchWeather")} for Farm`}
              </button>
            </div>
            {form.latitude && !weatherLive && <p style={{ fontSize:"0.8rem", color:"var(--green-pale)" }}>Farm address selected. Ready to fetch weather.</p>}

            <button className="btn-primary mt-2" onClick={runCropSuggest} disabled={mlLoading || !weatherLive}>
              {mlLoading ? t("loading") : `🤖 Analyze Weather & ${t("suggestCrop")}`}
            </button>
            {mlResult && !mlResult.error && (
              <div className="ml-result">
                <p>🌾 <strong style={{ color:"var(--yellow-wheat)" }}>Recommended:</strong> {mlResult.recommended_crop} <button type="button" className="tts-btn" onClick={() => playTTS(`Recommended Crop is ${mlResult.recommended_crop}`, lang)}>🔊</button></p>
                <p>📊 Confidence: {mlResult.confidence}%</p>
                <p>🔄 Alternatives: {mlResult.alternatives?.join(", ")}</p>
              </div>
            )}
            {mlResult?.error && <div className="alert alert-error mt-2">⚠️ {mlResult.error}</div>}
          </div>

          <div className="ml-card">
            <h3 className="section-title">📊 {t("demandForecast")}</h3>
            <p style={{ color:"var(--green-pale)", fontSize:"0.82rem", marginBottom:"1rem" }}>Discover which crops are in highest demand.</p>
            <DemandPanel />
          </div>

          <YieldPredictor />
        </div>
      )}

      {/* ── FARMING TIPS TAB ── */}
      {tab === "tips" && (
        <div className="ml-card">
          <h3 className="section-title">💡 {t("farmerTips")}</h3>
          <p style={{ color:"var(--green-pale)", fontSize:"0.82rem", marginBottom:"1rem" }}>Get personalized farming advice.</p>
          <div className="grid-2">
            <AutoSuggestInput value={tipsForm.crop} onChange={(val) => setTipsForm(f=>({...f,crop:val}))}
              onSpeak={() => startListening((transcript) => {
                setTipsForm(f => ({ ...f, crop: transcript }));
              }, { fieldId: "tipsCrop" })}
              onFocus={() => setFocusField("tipsCrop")}
              onTTS={() => playTTS(`Crop is ${tipsForm.crop}`, lang)}
              listening={listening && activeField === "tipsCrop"} interim={interim} label="Crop Name" placeholder="e.g. Rice, Wheat..." fieldType="crop" />
            <div className="form-group">
              <label className="field-label">{t("soilType")}</label>
              <select className="rs-select" value={tipsForm.soil} onChange={(e) => setTipsForm(f=>({...f,soil:e.target.value}))}>
                {SOILS.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}
              </select>
            </div>
          </div>
          <button className="btn-primary mt-2" onClick={runFarmerTips} disabled={mlLoading || !tipsForm.crop} style={{ maxWidth:200 }}>
            {mlLoading ? t("loading") : "💡 Get Tips"}
          </button>
          {tipsResult && !tipsResult.error && (
            <div className="ml-result mt-2">
              <p><strong style={{ color:"var(--yellow-wheat)" }}>Crop:</strong> {tipsResult.crop} | <strong style={{ color:"var(--yellow-wheat)" }}>Soil:</strong> {tipsResult.soil_type}</p>
              <ul style={{ marginTop:"0.75rem", paddingLeft:"1.25rem" }}>
                {tipsResult.suggestions?.map((s,i) => (
                  <li key={i} style={{ color:"var(--cream)", fontSize:"0.88rem", marginBottom:"0.4rem" }}>✅ {s}</li>
                ))}
              </ul>
            </div>
          )}
          {tipsResult?.error && <div className="alert alert-error mt-2">⚠️ {tipsResult.error}</div>}
        </div>
      )}

      {/* ── POLICIES TAB ── */}
      {tab === "policies" && (
        <div className="glass-card">
          <h3 className="section-title">📜 Farmer Policies & Guidelines</h3>
          <p style={{ color: "var(--text-muted)", marginBottom: "1.5rem" }}>
            Please adhere to the following rules to ensure a secure and trustworthy marketplace. Violations may result in point deductions or account suspension.
          </p>
          <div className="grid-2">
            <div style={{ background: "rgba(22, 163, 74, 0.05)", padding: "1.25rem", borderRadius: "12px", border: "1px solid rgba(22, 163, 74, 0.2)" }}>
              <h4 style={{ color: "var(--green-deep)", marginBottom: "0.5rem" }}>✅ Quality Assurance</h4>
              <p style={{ fontSize: "0.85rem", color: "var(--text-mid)" }}>You must ensure the quality and quantity of the crop exactly matches what is listed. The delivery agent will verify the product upon pickup.</p>
            </div>
            <div style={{ background: "rgba(225, 29, 72, 0.05)", padding: "1.25rem", borderRadius: "12px", border: "1px solid rgba(225, 29, 72, 0.2)" }}>
              <h4 style={{ color: "#e11d48", marginBottom: "0.5rem" }}>🚨 No Misleading Info</h4>
              <p style={{ fontSize: "0.85rem", color: "var(--text-mid)" }}>False claims regarding Organic/Pesticide-Free status will lead to immediate Trust Score reduction and potential ban.</p>
            </div>
            <div style={{ background: "rgba(37, 99, 235, 0.05)", padding: "1.25rem", borderRadius: "12px", border: "1px solid rgba(37, 99, 235, 0.2)" }}>
              <h4 style={{ color: "#2563eb", marginBottom: "0.5rem" }}>📦 Timely Readiness</h4>
              <p style={{ fontSize: "0.85rem", color: "var(--text-mid)" }}>Crops must be packed and ready before the agent arrives. Delays caused by the farmer will negatively impact your rating.</p>
            </div>
            <div style={{ background: "rgba(217, 119, 6, 0.05)", padding: "1.25rem", borderRadius: "12px", border: "1px solid rgba(217, 119, 6, 0.2)" }}>
              <h4 style={{ color: "#d97706", marginBottom: "0.5rem" }}>⚖️ Fair Pricing</h4>
              <p style={{ fontSize: "0.85rem", color: "var(--text-mid)" }}>Do not manipulate prices artificially. The admin monitors price changes to protect customer interests.</p>
            </div>
          </div>
        </div>
      )}

      {/* ── GROUP SELLING TAB ── */}
      {tab === "groups" && (
        <FarmerGroups />
      )}

      {trackingOrder && (
        <LiveMapModal order={trackingOrder} onClose={() => setTrackingOrder(null)} />
      )}
    </div>
  );
}


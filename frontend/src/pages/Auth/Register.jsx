import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../../api/api";
import { useAuth } from "../../context/AuthContext";
import { useLang } from "../../context/LangContext";
import { useVoiceInput } from "../../utils/useVoiceInput";
import AutoSuggestInput from "../../components/AutoSuggestInput";
import { parseSpokenNumber } from "../../utils/voiceParser";
import LocationButton from "../../components/LocationButton";
import VoiceMicButton from "../../components/VoiceMicButton";

const SOIL_TYPES = ["loamy", "clay", "sandy", "silt", "peat", "chalk", "other"];
const LANGUAGES = [{ v: "en", l: "English" }, { v: "te", l: "తెలుగు" }, { v: "hi", l: "हिंदी" }, { v: "kn", l: "ಕನ್ನಡ" }, { v: "ta", l: "தமிழ்" }];

export default function Register() {
  const { login } = useAuth();
  const { t, lang } = useLang();
  const navigate = useNavigate();
  const { listening, activeField, interim, startListening } = useVoiceInput(lang);

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [locLoading, setLocLoading] = useState(false);

  const [form, setForm] = useState({
    name: "", email: "", phone: "", countryCode: "+91", password: "", confirmPass: "",
    role: "customer", language: "en", aadhaar: "",
    location: "", latitude: "", longitude: "",
    farmName: "", farmLocation: "", farmSize: "", soilType: "loamy", experience: "",
    address: "", pincode: "", city: "", state: "",
    customerType: "individual", requiresDailyDelivery: false,
    adminSecret: "", acceptedTerms: false
  });

  const set = (k) => (val) => {
    if (typeof val === "function") {
      setForm((f) => ({ ...f, [k]: val(f[k]) }));
    } else if (typeof val === "object" && val?.target) {
      setForm((f) => ({ ...f, [k]: val.target.value }));
    } else {
      setForm((f) => ({ ...f, [k]: val }));
    }
  };

  const readAloud = (label, value) => {
    const text = value ? `${label} is currently set to ${value}` : `Please enter ${label}`;
    const u = new SpeechSynthesisUtterance(text);
    window.speechSynthesis.speak(u);
  };

  const speak = (field) => startListening((val) => {
    const isNumeric = ["phone", "pincode", "aadhaar", "farmSize", "experience"].includes(field);
    if (typeof val === "function") {
      setForm((f) => {
        const prev = f[field];
        const newVal = val(prev);
        return { ...f, [field]: isNumeric ? parseSpokenNumber(newVal) : newVal };
      });
    } else {
      setForm((f) => ({ ...f, [field]: isNumeric ? parseSpokenNumber(val) : val }));
    }
  }, { fieldId: field });



  const totalSteps = form.role === "farmer" ? 3 : 2;

  const handleRegister = async () => {
    setError("");
    if (!form.name || !form.email || !form.password || !form.phone) { setError("Name, email, phone & password are required."); return; }
    if (form.phone.length !== 10) { setError("Phone number must be exactly 10 digits."); return; }
    if (form.password !== form.confirmPass) { setError("Passwords do not match."); return; }
    if (form.password.length < 6) { setError("Password must be at least 6 characters."); return; }
    if (form.role === "admin" && !form.adminSecret) { setError("Admin access code is required."); return; }
    if (!form.acceptedTerms) { setError("You must accept the Terms and Conditions to register."); return; }
    setLoading(true);
    try {
      let res;
      if (form.role === "farmer" && (form.farmerPhoto || form.farmPhoto || form.productPhoto)) {
        // Use FormData for file uploads
        const fd = new FormData();
        Object.entries(form).forEach(([key, val]) => {
          if (key === "confirmPass" || key.endsWith("Preview")) return;
          if (val instanceof File) {
            fd.append(key, val);
          } else if (val !== "" && val !== undefined) {
            fd.append(key, val);
          }
        });
        res = await API.post("/auth/register", fd, { headers: { "Content-Type": "multipart/form-data" } });
      } else {
        const payload = { ...form };
        delete payload.confirmPass;
        // Remove file/preview fields
        delete payload.farmerPhoto; delete payload.farmPhoto; delete payload.productPhoto;
        delete payload.farmerPhotoPreview; delete payload.farmPhotoPreview; delete payload.productPhotoPreview;
        res = await API.post("/auth/register", payload);
      }
      login(res.data.user, res.data.token);
      const role = res.data.user.role;
      if (role === "farmer") navigate("/farmer");
      else if (role === "agent") navigate("/agent");
      else if (role === "admin") navigate("/admin");
      else navigate("/marketplace");
    } catch (err) {
      setError(err.response?.data?.error || "Registration failed. Try again.");
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem" }}>
      <div style={{ width: "100%", maxWidth: "560px" }}>
        <div className="text-center mb-4">
          <span style={{ fontSize: "3.5rem", display: "block" }}>🌱</span>
          <h1 className="page-title" style={{ fontSize: "1.8rem" }}>Join {t("appName")}</h1>
        </div>

        <div className="glass-card">
          {/* Step indicator */}
          <div className="flex-between mb-3" style={{ fontSize: "0.8rem", color: "var(--green-pale)" }}>
            <span>Step {step} of {totalSteps}</span>
            <div style={{ display: "flex", gap: "0.4rem" }}>
              {Array.from({ length: totalSteps }, (_, i) => i + 1).map(s => (
                <div key={s} style={{
                  width: 28, height: 5, borderRadius: 3,
                  background: step >= s ? "var(--green-light)" : "rgba(82,183,136,0.2)"
                }} />
              ))}
            </div>
          </div>

          {error && <div className="alert alert-error mb-2">⚠️ {error}</div>}

          {/* ── STEP 1: Basic Info ── */}
          {step === 1 && (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.5rem" }}>
                <h3 className="section-title" style={{ margin: 0 }}>👤 Basic Information</h3>
                <button type="button" className="btn-icon" onClick={() => readAloud("Basic Information", "Fill out your name, email, phone, and role.")} title="Read Aloud" style={{ padding: 4 }}>🔊</button>
              </div>

              <AutoSuggestInput value={form.name} onChange={set("name")} onSpeak={() => speak("name")} listening={listening && activeField === "name"} interim={interim} label={t("name")} placeholder="e.g. Ravi Kumar" fieldType="name" />
              
              <div className="form-group">
                <label className="field-label" style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>{t("email")}</span>
                  <button type="button" className="btn-icon" onClick={() => readAloud("Email", form.email)} style={{ padding: 0 }}>🔊</button>
                </label>
                <div className="input-wrapper">
                  <input
                    className="rs-input"
                    type="email"
                    placeholder="you@example.com"
                    value={listening && activeField === "email" && interim ? `${form.email} ${interim}...` : form.email}
                    onChange={set("email")}
                    style={listening && activeField === "email" && interim ? { color: "rgba(183,228,199,0.7)", fontStyle: "italic" } : {}}
                  />
                  <button type="button" className={`mic-btn ${listening && activeField === "email" ? "active" : ""}`} onClick={() => speak("email")}>🎤</button>
                </div>
              </div>

              <div className="form-group">
                <label className="field-label" style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>{t("phone")}</span>
                  <button type="button" className="btn-icon" onClick={() => readAloud("Phone", form.phone)} style={{ padding: 0 }}>🔊</button>
                </label>
                <div className="input-wrapper" style={{ display: "flex" }}>
                  <select className="rs-select" style={{ width: "80px", borderRight: "none", borderTopRightRadius: 0, borderBottomRightRadius: 0 }} value={form.countryCode} onChange={set("countryCode")}>
                    <option value="+91">+91</option>
                    <option value="+1">+1</option>
                    <option value="+44">+44</option>
                  </select>
                  <input
                    className="rs-input"
                    type="tel"
                    maxLength="10"
                    placeholder="9876543210"
                    value={listening && activeField === "phone" && interim ? `${form.phone} ${interim}...` : form.phone}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, "");
                      if (val.length <= 10) setForm(f => ({ ...f, phone: val }));
                    }}
                    style={{ borderTopLeftRadius: 0, borderBottomLeftRadius: 0, ...(listening && activeField === "phone" && interim ? { color: "rgba(183,228,199,0.7)", fontStyle: "italic" } : {}) }}
                  />
                  <button type="button" className={`mic-btn ${listening && activeField === "phone" ? "active" : ""}`} onClick={() => speak("phone")}>🎤</button>
                </div>
              </div>

              <div className="form-group">
                <label className="field-label">{t("password")}</label>
                <div className="input-wrapper">
                  <input className="rs-input" type="password" placeholder="Min 6 characters" value={form.password} onChange={set("password")} />
                </div>
              </div>
              
              <div className="form-group">
                <label className="field-label">Confirm Password</label>
                <div className="input-wrapper">
                  <input className="rs-input" type="password" placeholder="Repeat password" value={form.confirmPass} onChange={set("confirmPass")} />
                </div>
              </div>

              {/* Role selector — 4 roles */}
              <div className="form-group">
                <label className="field-label">{t("role")}</label>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.6rem" }}>
                  {[
                    { v: "farmer", icon: "🌾", l: t("farmer") },
                    { v: "customer", icon: "🛒", l: t("customer") },
                    { v: "agent", icon: "🚚", l: "Delivery" },
                    { v: "admin", icon: "🛡️", l: "Admin" }
                  ].map((r) => (
                    <button
                      key={r.v}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, role: r.v }))}
                      style={{
                        padding: "0.75rem 0.3rem",
                        borderRadius: "var(--radius-md)",
                        border: form.role === r.v ? "2px solid var(--green-light)" : "1.5px solid rgba(82,183,136,0.25)",
                        background: form.role === r.v ? "rgba(82,183,136,0.2)" : "rgba(255,255,255,0.05)",
                        color: form.role === r.v ? "var(--cream)" : "var(--green-pale)",
                        cursor: "pointer",
                        textAlign: "center",
                        transition: "all 0.2s"
                      }}
                    >
                      <div style={{ fontSize: "1.4rem" }}>{r.icon}</div>
                      <div style={{ fontSize: "0.72rem", fontWeight: 600, marginTop: "0.25rem" }}>{r.l}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Customer Type Fields */}
              {form.role === "customer" && (
                <div className="glass-card" style={{ marginTop: "1rem", padding: "1rem", background: "rgba(255,255,255,0.05)" }}>
                  <div className="form-group mb-2">
                    <label className="field-label">Are you registering as a Single Person or a Business?</label>
                    <select className="rs-select" value={form.customerType} onChange={set("customerType")}>
                      <option value="individual">Single Person / Individual</option>
                      <option value="business">Hotel / Restaurant / Business</option>
                    </select>
                  </div>
                  {form.customerType === "business" && (
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <input 
                        type="checkbox" 
                        id="daily-delivery" 
                        checked={form.requiresDailyDelivery} 
                        onChange={(e) => setForm(f => ({ ...f, requiresDailyDelivery: e.target.checked }))} 
                        style={{ width: 18, height: 18, cursor: "pointer" }} 
                      />
                      <label htmlFor="daily-delivery" style={{ fontSize: "0.9rem", color: "var(--cream)", cursor: "pointer" }}>
                        We require Daily Fresh Delivery
                      </label>
                    </div>
                  )}
                </div>
              )}

              {/* Admin secret code */}
              {form.role === "admin" && (
                <div className="form-group">
                  <label className="field-label">🔐 Admin Access Code</label>
                  <div className="input-wrapper">
                    <input className="rs-input" type="password" placeholder="Enter admin secret code" value={form.adminSecret} onChange={set("adminSecret")} />
                  </div>
                  <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "0.3rem" }}>
                    Contact the platform administrator for the access code.
                  </p>
                </div>
              )}

              {/* Language */}
              <div className="form-group">
                <label className="field-label">{t("languagePref")}</label>
                <select className="rs-select" value={form.language} onChange={set("language")}>
                  {LANGUAGES.map(l => <option key={l.v} value={l.v}>{l.l}</option>)}
                </select>
              </div>

              <button className="btn-primary" onClick={() => setStep(2)}>Next →</button>
            </>
          )}

          {/* ── STEP 2: Location & Identity ── */}
          {step === 2 && (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.5rem" }}>
                <h3 className="section-title" style={{ margin: 0 }}>📍 Location & Identity</h3>
                <button type="button" className="btn-icon" onClick={() => readAloud("Location and Identity", "Provide your address details.")} title="Read Aloud" style={{ padding: 4 }}>🔊</button>
              </div>

              <div className="form-group">
                <label className="field-label" style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>{t("location")}</span>
                  <button type="button" className="btn-icon" onClick={() => readAloud("Location", form.location)} style={{ padding: 0 }}>🔊</button>
                </label>
                <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                  <div className="input-wrapper" style={{ flex: 1, display: "flex", gap: "0.5rem" }}>
                    <input
                      className="rs-input"
                      placeholder="Type or speak Village / Town / City..."
                      value={listening && activeField === "location" && interim ? `${form.location} ${interim}...` : form.location}
                      onChange={set("location")}
                      style={listening && activeField === "location" && interim ? { color: "rgba(183,228,199,0.7)", fontStyle: "italic" } : {}}
                    />
                    <VoiceMicButton
                      fieldId="location"
                      onResult={(t) => setForm((f) => ({ ...f, location: f.location ? f.location + " " + t : t }))}
                      startListening={startListening}
                      listening={listening}
                      activeField={activeField}
                    />
                  </div>
                  <LocationButton
                    compact
                    onLocation={({ address, lat, lng }) => {
                      // Attempt to parse out city/state from the address if possible, otherwise just use it
                      const parts = address.split(", ");
                      const possibleState = parts.length > 2 ? parts[parts.length - 2] : "";
                      const possibleCity = parts.length > 2 ? parts[parts.length - 3] : "";
                      
                      setForm((f) => ({
                        ...f,
                        location: address,
                        latitude: lat,
                        longitude: lng,
                        city: possibleCity || f.city,
                        state: possibleState || f.state
                      }));
                    }}
                  />
                </div>
                {form.latitude && (
                  <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "0.35rem" }}>
                    ✅ {form.location.substring(0, 60)}...
                  </p>
                )}
              </div>

              <AutoSuggestInput value={form.address} onChange={set("address")} onSpeak={() => speak("address")} listening={listening && activeField === "address"} interim={interim} label={t("address")} placeholder="Full address" />

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <AutoSuggestInput value={form.pincode} onChange={set("pincode")} onSpeak={() => speak("pincode")} listening={listening && activeField === "pincode"} interim={interim} label="Pincode" placeholder="500001" />
                <AutoSuggestInput value={form.city} onChange={set("city")} onSpeak={() => speak("city")} listening={listening && activeField === "city"} interim={interim} label="City" placeholder="City" fieldType="city" />
              </div>

              <AutoSuggestInput value={form.state} onChange={set("state")} onSpeak={() => speak("state")} listening={listening && activeField === "state"} interim={interim} label="State" placeholder="State" fieldType="state" />

              <AutoSuggestInput value={form.aadhaar} onChange={set("aadhaar")} onSpeak={() => speak("aadhaar")} listening={listening && activeField === "aadhaar"} interim={interim} label={t("aadhaar")} placeholder="XXXX-XXXX-XXXX" />

              {form.role !== "farmer" && (
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1rem" }}>
                  <input type="checkbox" id="terms" checked={form.acceptedTerms} onChange={(e) => setForm(f => ({ ...f, acceptedTerms: e.target.checked }))} style={{ width:18, height:18, cursor:"pointer" }} />
                  <label htmlFor="terms" style={{ fontSize: "0.85rem", color: "var(--text-muted)", cursor:"pointer" }}>I agree to the Platform Rules, Conditions, and Security Policies.</label>
                </div>
              )}

              <div style={{ display: "flex", gap: "0.75rem" }}>
                <button className="btn-secondary" onClick={() => setStep(1)}>← Back</button>
                {form.role !== "farmer"
                  ? <button className="btn-primary" onClick={handleRegister} disabled={loading}>
                      {loading ? t("loading") : `✅ ${t("register")}`}
                    </button>
                  : <button className="btn-primary" onClick={() => setStep(3)}>Next →</button>
                }
              </div>
            </>
          )}

          {/* ── STEP 3: Farmer Details ── */}
          {step === 3 && form.role === "farmer" && (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.5rem" }}>
                <h3 className="section-title" style={{ margin: 0 }}>🌾 Farm Details</h3>
                <button type="button" className="btn-icon" onClick={() => readAloud("Farm Details", "Enter your farm location, size, and experience.")} title="Read Aloud" style={{ padding: 4 }}>🔊</button>
              </div>

              <AutoSuggestInput value={form.farmName} onChange={set("farmName")} onSpeak={() => speak("farmName")} listening={listening && activeField === "farmName"} interim={interim} label={t("farmName")} placeholder="e.g. Sri Rama Farms" />
              
              <div className="form-group">
                <label className="field-label" style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Farm Location</span>
                  <button type="button" className="btn-icon" onClick={() => readAloud("Farm Location", form.farmLocation)} style={{ padding: 0 }}>🔊</button>
                </label>
                <div style={{ display: "flex", gap: "0.6rem" }}>
                  <div className="input-wrapper" style={{ flex: 1 }}>
                    <input
                      className="rs-input"
                      placeholder="Village / District"
                      value={listening && activeField === "farmLocation" && interim ? `${form.farmLocation} ${interim}...` : form.farmLocation}
                      onChange={set("farmLocation")}
                      style={listening && activeField === "farmLocation" && interim ? { color: "rgba(183,228,199,0.7)", fontStyle: "italic" } : {}}
                    />
                    <button type="button" className={`mic-btn ${listening && activeField === "farmLocation" ? "active" : ""}`} onClick={() => speak("farmLocation")}>🎤</button>
                  </div>
                  <button type="button" className="btn-icon" onClick={() => {
                    if (!navigator.geolocation) { alert("Geolocation not supported"); return; }
                    setLocLoading(true);
                    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
                      try {
                        const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.latitude}&lon=${coords.longitude}`);
                        const d = await r.json();
                        setForm((f) => ({ ...f, farmLocation: d.display_name || `${coords.latitude}, ${coords.longitude}` }));
                      } catch { 
                        setForm((f) => ({ ...f, farmLocation: `${coords.latitude}, ${coords.longitude}` }));
                      } finally { setLocLoading(false); }
                    }, () => { alert("Could not get location"); setLocLoading(false); });
                  }} disabled={locLoading} title="Auto-detect">
                    {locLoading ? "⏳" : "📍"}
                  </button>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <div className="form-group">
                  <label className="field-label">{t("farmSize")} (acres)</label>
                  <div className="input-wrapper">
                    <input
                      className="rs-input"
                      type="number"
                      placeholder="e.g. 5"
                      value={listening && activeField === "farmSize" && interim ? `${form.farmSize} ${interim}...` : form.farmSize}
                      onChange={set("farmSize")}
                      style={listening && activeField === "farmSize" && interim ? { color: "rgba(183,228,199,0.7)", fontStyle: "italic" } : {}}
                    />
                    <button type="button" className={`mic-btn ${listening && activeField === "farmSize" ? "active" : ""}`} onClick={() => speak("farmSize")}>🎤</button>
                  </div>
                </div>
                <div className="form-group">
                  <label className="field-label">{t("experience")} (years)</label>
                  <div className="input-wrapper">
                    <input
                      className="rs-input"
                      type="number"
                      placeholder="Years"
                      value={listening && activeField === "experience" && interim ? `${form.experience} ${interim}...` : form.experience}
                      onChange={set("experience")}
                      style={listening && activeField === "experience" && interim ? { color: "rgba(183,228,199,0.7)", fontStyle: "italic" } : {}}
                    />
                    <button type="button" className={`mic-btn ${listening && activeField === "experience" ? "active" : ""}`} onClick={() => speak("experience")}>🎤</button>
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label className="field-label">{t("soilType")}</label>
                <select className="rs-select" value={form.soilType} onChange={set("soilType")}>
                  {SOIL_TYPES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                </select>
              </div>

              {/* ── Verification Photo Uploads ── */}
              <h3 className="section-title" style={{ marginTop: "1.5rem" }}>📸 Verification Photos</h3>
              <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
                Upload these photos so the admin can verify your identity and farm. This is required for approval.
              </p>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "1rem" }}>
                {[
                  { key: "farmerPhoto", label: "Your Photo (Selfie)", icon: "🧑‍🌾" },
                  { key: "farmPhoto", label: "Farm Photo", icon: "🌾" },
                  { key: "productPhoto", label: "Product Sample", icon: "🥬" }
                ].map((item) => (
                  <div key={item.key} style={{ textAlign: "center" }}>
                    <label
                      htmlFor={`upload-${item.key}`}
                      style={{
                        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                        width: "100%", aspectRatio: "1", borderRadius: "var(--radius-md)",
                        border: form[item.key] ? "2px solid var(--green-light)" : "2px dashed rgba(19,136,8,0.3)",
                        background: form[item.key] ? "rgba(19,136,8,0.05)" : "rgba(255,255,255,0.5)",
                        cursor: "pointer", transition: "all 0.3s", overflow: "hidden", position: "relative"
                      }}
                    >
                      {form[`${item.key}Preview`] ? (
                        <img src={form[`${item.key}Preview`]} alt={item.label} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      ) : (
                        <>
                          <span style={{ fontSize: "2rem" }}>{item.icon}</span>
                          <span style={{ fontSize: "0.65rem", color: "var(--text-muted)", marginTop: "0.3rem", padding: "0 0.3rem" }}>{item.label}</span>
                        </>
                      )}
                    </label>
                    <input
                      id={`upload-${item.key}`}
                      type="file"
                      accept="image/*"
                      style={{ display: "none" }}
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          setForm((f) => ({
                            ...f,
                            [item.key]: file,
                            [`${item.key}Preview`]: URL.createObjectURL(file)
                          }));
                        }
                      }}
                    />
                    {form[item.key] && <span style={{ fontSize: "0.65rem", color: "var(--green-mid)", fontWeight: 600, marginTop: "0.3rem", display: "block" }}>✅ Uploaded</span>}
                  </div>
                ))}
              </div>

              {/* Verification notice */}
              <div className="alert alert-info" style={{ marginTop: "1rem" }}>
                ℹ️ Your account will be reviewed by our admin team using the photos you uploaded. This ensures trust and quality on the platform.
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginTop: "1rem", marginBottom: "0.5rem" }}>
                <input type="checkbox" id="terms-farmer" checked={form.acceptedTerms} onChange={(e) => setForm(f => ({ ...f, acceptedTerms: e.target.checked }))} style={{ width:18, height:18, cursor:"pointer" }} />
                <label htmlFor="terms-farmer" style={{ fontSize: "0.85rem", color: "var(--text-muted)", cursor:"pointer" }}>I agree to the Farmer Rules, Conditions, and Quality Guidelines.</label>
              </div>

              <div style={{ display: "flex", gap: "0.75rem", marginTop: "1rem" }}>
                <button className="btn-secondary" onClick={() => setStep(2)}>← Back</button>
                <button className="btn-primary" onClick={handleRegister} disabled={loading}>
                  {loading ? t("loading") : `🌾 ${t("register")}`}
                </button>
              </div>
            </>
          )}
        </div>

        <p className="text-center mt-3" style={{ fontSize: "0.85rem", color: "var(--green-pale)" }}>
          Already have an account?{" "}
          <Link to="/login" style={{ color: "var(--yellow-wheat)", fontWeight: 600, textDecoration: "none" }}>
            {t("login")} →
          </Link>
        </p>
      </div>
    </div>
  );
}
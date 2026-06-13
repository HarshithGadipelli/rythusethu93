import { Link } from "react-router-dom";
import { useLang } from "../../context/LangContext";
import { useAuth } from "../../context/AuthContext";
import { motion, AnimatePresence } from "framer-motion";
import { Tractor, ShieldCheck, Truck, Home, PackageCheck, MapPin } from "lucide-react";
import { useState, useEffect } from "react";
import API from "../../api/api";

export default function LandingPage() {
  const { t } = useLang();
  const { user } = useAuth();

  const [liveStats, setLiveStats] = useState({
    farmers: 0,
    customers: 0,
    orders: 0,
    revenue: 0
  });

  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const handleMouseMove = (e) => {
    const x = (e.clientX / window.innerWidth) * 2 - 1;
    const y = (e.clientY / window.innerHeight) * 2 - 1;
    setMousePos({ x, y });
  };

  useEffect(() => {
    API.get("/public/stats").then(res => {
      setLiveStats(res.data);
    }).catch(err => console.error("Failed to fetch stats", err));
  }, []);

  const stats = [
    { icon: "🌾", value: liveStats.farmers > 0 ? liveStats.farmers.toLocaleString() : "0", label: "Real Farmers" },
    { icon: "🛒", value: liveStats.customers > 0 ? liveStats.customers.toLocaleString() : "0", label: "Happy Customers" },
    { icon: "🚚", value: liveStats.orders > 0 ? liveStats.orders.toLocaleString() : "0", label: "Real Deliveries" },
    { icon: "💰", value: liveStats.revenue > 0 ? `₹${liveStats.revenue.toLocaleString()}` : "₹0", label: "Total Sales Volume" }
  ];

  const features = [
    { icon: "🤖", title: "AI Crop Suggestions", desc: "ML-powered recommendations based on weather & soil" },
    { icon: "🗺️", title: "Live Map Tracking", desc: "See farm locations & track your delivery in real-time" },
    { icon: "🎤", title: "Voice Input", desc: "Speak in Telugu, Hindi or English — we understand you" },
    { icon: "📊", title: "Demand Forecast", desc: "Know which crops will sell best this season" },
    { icon: "🌿", title: "Organic Certified", desc: "Verified organic produce from trusted farmers" },
    { icon: "💳", title: "Instant Payments", desc: "UPI, card, and COD — pay the way you prefer" }
  ];

  return (
    <div onMouseMove={handleMouseMove}>
      {/* ─── HERO ─── */}
      <section className="landing-hero" style={{ 
        backgroundImage: `linear-gradient(rgba(248, 250, 252, 0.82), rgba(248, 250, 252, 1)), url(/indian_farm_landscape.png)`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed'
      }}>
        <img src="/indian_farmer_emblem.png" alt="Indian Farmer Emblem" className="hero-emblem" style={{ width: "120px", height: "auto", marginBottom: "1.5rem", dropShadow: "0 10px 20px rgba(0,0,0,0.15)" }} />
        <h1 className="page-title">{t("appName")}</h1>
        <p className="hero-tagline" style={{ color: "var(--text-dark)", background: "rgba(255,255,255,0.7)", padding: "0.5rem 1rem", borderRadius: "100px", backdropFilter: "blur(5px)", fontWeight: 700, maxWidth: "600px", margin: "0 auto", fontSize: "1.15rem" }}>
          {t("tagline")}
        </p>

        {/* Photorealistic Ramsethu Storytelling Animation */}
        <div style={{ 
          width: "100%", 
          maxWidth: "1400px", 
          margin: "4rem auto 3rem", 
          position: "relative", 
          height: "800px", 
          borderRadius: "32px", 
          overflow: "hidden", 
          boxShadow: "0 40px 80px rgba(0,0,0,0.5)",
          backgroundImage: "url('/ramsethu_bg.png')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          border: "1px solid rgba(255,255,255,0.2)"
        }}>
          {/* Dark Overlay for better contrast */}
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, rgba(0,0,0,0.05) 0%, rgba(0,0,0,0.7) 100%)" }} />

          {/* Bottom Bank: Farmer (Positioned on the starting rocks at bottom-left) */}
          <div style={{ position: "absolute", left: "15%", transform: "translateX(-50%)", bottom: "5%", width: "150px", zIndex: 3 }}>
            <div style={{ width: "150px", height: "150px", borderRadius: "50%", overflow: "hidden", border: "4px solid #4ade80", boxShadow: "0 10px 25px rgba(0,0,0,0.5), 0 0 30px rgba(74, 222, 128, 0.5)" }}>
              <img src="/farmer.png" alt="Indian Farmer" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
            <div style={{ textAlign: "center", marginTop: "12px", background: "rgba(0,0,0,0.7)", border: "1px solid rgba(255,255,255,0.2)", padding: "8px 12px", borderRadius: "16px", backdropFilter: "blur(10px)" }}>
              <div style={{ color: "#4ade80", fontSize: "0.95rem", textTransform: "uppercase", letterSpacing: "1px", fontWeight: "bold" }}>Ram (Farmer)</div>
            </div>
          </div>

          {/* Top Bank: Customer */}
          <div style={{ position: "absolute", left: "42%", bottom: "65%", transform: "translateX(-50%) scale(0.65)", width: "160px", zIndex: 2 }}>
            <div style={{ width: "160px", height: "160px", borderRadius: "50%", overflow: "hidden", border: "4px solid rgba(255,255,255,0.3)", boxShadow: "0 10px 30px rgba(0,0,0,0.8)" }}>
              <img src="/customer.png" alt="Customer" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
            <div style={{ textAlign: "center", marginTop: "10px", background: "rgba(0,0,0,0.7)", border: "1px solid rgba(255,255,255,0.2)", padding: "6px 10px", borderRadius: "16px", backdropFilter: "blur(10px)" }}>
              <div style={{ color: "#38bdf8", fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "1px", fontWeight: "bold" }}>Seetha (Customer)</div>
            </div>
          </div>

          {/* Admin Node: Center */}
          <div style={{ position: "absolute", left: "60%", bottom: "40%", transform: "translateX(-50%) scale(0.75)", width: "160px", zIndex: 1, opacity: 0.8 }}>
            <div style={{ width: "160px", height: "160px", borderRadius: "50%", overflow: "hidden", border: "4px solid rgba(255,255,255,0.3)", boxShadow: "0 10px 30px rgba(0,0,0,0.8)" }}>
              <img src="/role_admin.png" alt="Admin" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
            <div style={{ textAlign: "center", marginTop: "10px", background: "rgba(0,0,0,0.7)", border: "1px solid rgba(255,255,255,0.2)", padding: "6px 10px", borderRadius: "16px", backdropFilter: "blur(10px)" }}>
              <div style={{ color: "#eab308", fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "1px", fontWeight: "bold" }}>Hanuman (Admin)</div>
            </div>
          </div>

          {/* The Agent Crossing aligned with precise Rock Bridge coordinates */}
          <motion.div
            animate={{ 
              bottom: ["5%", "5%", "20%", "40%", "54%", "55%", "65%", "65%", "5%"],
              left: ["15%", "15%", "25%", "45%", "59%", "60%", "42%", "42%", "15%"],
              scale: [1, 1, 0.8, 0.6, 0.46, 0.45, 0.3, 0.3, 1],
              opacity: [0, 1, 1, 1, 1, 1, 1, 0, 0]
            }}
            transition={{ 
              duration: 12, 
              repeat: Infinity, 
              ease: "easeInOut",
              times: [0, 0.05, 0.25, 0.5, 0.74, 0.75, 0.9, 0.95, 1] 
            }}
            style={{ position: "absolute", marginLeft: "-60px", width: "120px", zIndex: 4, display: "flex", flexDirection: "column", alignItems: "center", transformOrigin: "bottom center" }}
          >
            <motion.div
              animate={{ 
                y: [-1, 1, -1],
                rotate: ["0deg", "-2deg", "-5deg", "-5deg", "-5deg", "5deg", "5deg", "0deg", "0deg"]
              }}
              transition={{ 
                y: { duration: 0.8, repeat: Infinity, ease: "easeInOut" },
                rotate: { duration: 12, times: [0, 0.05, 0.25, 0.5, 0.74, 0.75, 0.9, 0.95, 1], repeat: Infinity, ease: "easeInOut" }
              }}
              style={{ width: "120px", height: "120px", filter: "drop-shadow(0 20px 25px rgba(0,0,0,0.7))", transformOrigin: "center", position: "relative" }}
            >
              <motion.img 
                src="/agent_bike_right_final.png" 
                alt="Delivery Agent on Bike Right" 
                animate={{ opacity: [1, 1, 1, 1, 1, 0, 0, 0, 0] }}
                transition={{ duration: 12, times: [0, 0.05, 0.25, 0.5, 0.74, 0.75, 0.9, 0.95, 1], repeat: Infinity, ease: "linear" }}
                style={{ width: "100%", height: "100%", objectFit: "contain", borderRadius: "16px", position: "absolute", top: 0, left: 0 }} 
              />
              <motion.img 
                src="/agent_bike_final.png" 
                alt="Delivery Agent on Bike Left" 
                animate={{ opacity: [0, 0, 0, 0, 0, 1, 1, 0, 0] }}
                transition={{ duration: 12, times: [0, 0.05, 0.25, 0.5, 0.74, 0.75, 0.9, 0.95, 1], repeat: Infinity, ease: "linear" }}
                style={{ width: "100%", height: "100%", objectFit: "contain", borderRadius: "16px", position: "absolute", top: 0, left: 0 }} 
              />
            </motion.div>
            <div style={{ marginTop: "10px", background: "white", color: "var(--saffron-main)", padding: "6px 14px", borderRadius: "16px", fontSize: "0.85rem", fontWeight: "800", boxShadow: "0 8px 20px rgba(0,0,0,0.5)" }}>
              Agent (Vaanara Sena)
            </div>
          </motion.div>

        </div>

        {/* CTA Buttons */}
        {!user ? (
          <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", justifyContent: "center", marginTop: "2rem" }}>
            <Link to="/register">
              <button className="btn-primary" style={{ width: "auto", padding: "1rem 2.5rem", fontSize: "1.05rem" }}>
                🌱 {t("getStarted")}
              </button>
            </Link>
            <Link to="/marketplace">
              <button className="btn-secondary" style={{ width: "auto", padding: "1rem 2.5rem", fontSize: "1.05rem" }}>
                🛒 {t("shopNow")}
              </button>
            </Link>
            <a href="mailto:support@rythusethu.in">
              <button className="btn-secondary" style={{ width: "auto", padding: "1rem 2.5rem", fontSize: "1.05rem", background: "white", color: "var(--text-dark)" }}>
                ✉️ Contact Us
              </button>
            </a>
          </div>
        ) : (
          <div style={{ marginTop: "2rem" }}>
            <p style={{ color: "var(--green-pale)", marginBottom: "1rem" }}>
              👋 Welcome back, <strong style={{ color: "var(--yellow-wheat)" }}>{user.name}</strong>!
            </p>
            <Link to={user.role === "farmer" ? "/farmer" : user.role === "agent" ? "/agent" : "/marketplace"}>
              <button className="btn-primary" style={{ width: "auto", padding: "1rem 2.5rem" }}>
                Go to Dashboard →
              </button>
            </Link>
          </div>
        )}

        {/* Stats */}
        <div className="grid-4 mt-4" style={{ maxWidth: "800px", width: "100%" }}>
          {stats.map((s, i) => (
            <div key={i} className="stat-card">
              <span className="stat-icon">{s.icon}</span>
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ─── RAM SETU VISION SECTION ─── */}
      <section className="sethu-section" style={{ position: "relative", padding: "8rem 2rem", overflow: "hidden", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
        <div className="sethu-bg-layer" style={{ 
          position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
          backgroundImage: `url(/ram_setu_construction.png)`,
          backgroundSize: "cover", backgroundPosition: "center",
          transform: `translate(${mousePos.x * -20}px, ${mousePos.y * -20}px) scale(1.1)`,
          zIndex: 0,
          filter: "brightness(0.85) contrast(1.1)"
        }}></div>
        <div className="sethu-overlay" style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at center, rgba(10,59,32,0.6) 0%, rgba(0,0,0,0.9) 100%)", zIndex: 1 }}></div>
        
        <motion.div 
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 1.2, ease: "easeOut" }}
          className="sethu-content" 
          style={{ position: "relative", zIndex: 2, textAlign: "center", color: "white", maxWidth: "1000px", padding: "3rem", transform: `perspective(1200px) rotateX(${mousePos.y * -2}deg) rotateY(${mousePos.x * 2}deg)` }}
        >
          <motion.div 
            initial={{ opacity: 0, scale: 0.8 }} whileInView={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }}
            className="story-tag" style={{ background: "rgba(74, 222, 128, 0.15)", border: "1px solid rgba(74, 222, 128, 0.4)", color:"var(--green-light)", letterSpacing:"4px", fontSize:"1rem", textTransform: "uppercase", fontWeight: 800, padding: "0.5rem 1.5rem", borderRadius: "100px", display: "inline-block", marginBottom: "1.5rem", backdropFilter: "blur(10px)" }}
          >
            The Vision
          </motion.div>
          <style>{`
            @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;1,400;1,700&display=swap');
          `}</style>
          <motion.h2 
            initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
            className="sethu-title" style={{ fontFamily: "'Playfair Display', serif", fontSize: "clamp(3rem, 7vw, 5.5rem)", marginBottom: "2rem", fontWeight: 700, textShadow: "0 15px 40px rgba(0,0,0,0.9)", letterSpacing: "-0.02em", background: "linear-gradient(to right, #ffffff, #4ade80)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}
          >
            The Farmer's Bridge
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} transition={{ delay: 0.6 }}
            className="sethu-desc" style={{ fontFamily: "'Playfair Display', serif", fontSize: "1.4rem", lineHeight: 1.9, marginBottom: "5rem", color: "rgba(255,255,255,0.95)", textShadow: "0 4px 12px rgba(0,0,0,0.8)" }}
          >
            Just as the ancient Ram Setu was built stone by stone to connect two lands, <strong style={{ color:"var(--green-light)", fontWeight:700, fontSize: "1.5rem" }}>Rythu Sethu</strong> is built block by block—technology, logistics, and trust—to bridge the gap between hard-working farmers and conscious consumers.
          </motion.p>

          <div className="interactive-gallery" style={{ display: "flex", justifyContent: "center", alignItems: "center", position: "relative", height: "450px", marginTop: "2rem" }}>
            {[
              { src: "/fresh_harvest_basket.png", alt: "Fresh Harvest", rot: -15, z: 1, x: -140 },
              { src: "/ram_setu_construction.png", alt: "Ram Setu Connection", rot: 0, z: 2, x: 0, scale: 1.05 },
              { src: "/digital_farmer.png", alt: "Digital Farmer", rot: 15, z: 1, x: 140 }
            ].map((img, idx) => (
              <motion.div 
                key={idx}
                initial={{ opacity: 0, y: 100, rotateZ: 0, x: 0 }}
                whileInView={{ opacity: 1, y: 0, rotateZ: img.rot, x: img.x, scale: img.scale || 1 }}
                whileHover={{ y: -40, scale: 1.15, rotateZ: 0, x: img.x * 1.5, zIndex: 10, boxShadow: "0 30px 60px rgba(74,222,128,0.4)" }}
                transition={{ type: "spring", stiffness: 100, damping: 15, delay: idx * 0.2 }}
                style={{ 
                  width: "280px", height: "380px", borderRadius: "24px", overflow: "hidden", 
                  boxShadow: "0 20px 40px rgba(0,0,0,0.8)", border: "2px solid rgba(255,255,255,0.2)",
                  position: "absolute",
                  zIndex: img.z,
                  background: "var(--green-deep)",
                  transformOrigin: "bottom center"
                }}
              >
                <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(0,0,0,0.9) 0%, transparent 50%)", zIndex: 1, pointerEvents: "none" }} />
                <img src={img.src} alt={img.alt} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                <div style={{ position: "absolute", bottom: "25px", left: "20px", right: "20px", zIndex: 2, textAlign: "center" }}>
                   <p style={{ color: "var(--green-light)", fontWeight: "bold", fontSize: "1.2rem", textShadow: "0 4px 8px rgba(0,0,0,0.9)", margin: 0, letterSpacing: "1px" }}>{img.alt}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>
      {/* ─── STORY SECTION (SYMBIOTIC RELATIONSHIP) ─── */}
      <section className="story-section" style={{ padding: "5rem 2rem", background: "#f8fafc" }}>
        
        {/* Block 1: Farmer */}
        <motion.div initial={{ opacity: 0, x: -50 }} whileInView={{ opacity: 1, x: 0 }} transition={{ duration: 0.8 }} viewport={{ once: true }} className="story-block" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "3rem", marginBottom: "5rem" }}>
          <div className="story-image-container" style={{ flex: "1 1 400px", position: "relative" }}>
            <div className="floating-badge top-left" style={{ position: "absolute", top: "-20px", left: "-20px", background: "white", padding: "0.5rem 1rem", borderRadius: "20px", boxShadow: "0 10px 20px rgba(0,0,0,0.1)", zIndex: 2, fontWeight: "bold" }}>
              🌾 +20% Revenue
            </div>
            <div className="floating-badge bottom-right" style={{ position: "absolute", bottom: "-20px", right: "-20px", background: "white", padding: "0.5rem 1rem", borderRadius: "20px", boxShadow: "0 10px 20px rgba(0,0,0,0.1)", zIndex: 2, fontWeight: "bold" }}>
              ⭐ Premium Quality
            </div>
            <div className="story-image-wrapper" style={{ borderRadius: "30px", overflow: "hidden", boxShadow: "0 20px 40px rgba(0,0,0,0.1)" }}>
              <img src="/farmer_harvest.png" alt="Happy Indian Farmer" style={{ width: "100%", height: "400px", objectFit: "cover" }} />
            </div>
          </div>
          <div className="story-content" style={{ flex: "1 1 500px" }}>
            <span className="story-tag" style={{ color: "var(--green-mid)", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "2px" }}>For the Farmers</span>
            <h2 className="story-title" style={{ fontSize: "2.5rem", color: "var(--text-dark)", marginTop: "0.5rem", marginBottom: "1rem" }}>Grow More. Earn More.</h2>
            <p className="story-desc" style={{ fontSize: "1.1rem", color: "var(--text-mid)", lineHeight: 1.6, marginBottom: "2rem" }}>
              We eliminate middlemen to ensure that the people who grow our food get the respect and price they deserve. By leveraging AI, we help farmers forecast demand and grow what sells.
            </p>
            <ul className="story-features" style={{ listStyle: "none", padding: 0, display: "flex", flexDirection: "column", gap: "1rem" }}>
              <li style={{ display: "flex", gap: "1rem", alignItems: "start" }}><div className="story-icon">📈</div><span><strong>Predictive AI:</strong> Know exactly what to plant.</span></li>
              <li style={{ display: "flex", gap: "1rem", alignItems: "start" }}><div className="story-icon">🤝</div><span><strong>Direct Access:</strong> Sell straight to households.</span></li>
              <li style={{ display: "flex", gap: "1rem", alignItems: "start" }}><div className="story-icon">💰</div><span><strong>Fair Pricing:</strong> Keep 100% of the profits.</span></li>
            </ul>
          </div>
        </motion.div>

        {/* Block 2: Customer */}
        <motion.div initial={{ opacity: 0, x: 50 }} whileInView={{ opacity: 1, x: 0 }} transition={{ duration: 0.8 }} viewport={{ once: true }} className="story-block reverse" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "3rem", flexDirection: "row-reverse", marginBottom: "5rem" }}>
          <div className="story-image-container" style={{ flex: "1 1 400px", position: "relative" }}>
            <div className="floating-badge top-left" style={{ position: "absolute", top: "-20px", left: "-20px", background: "white", padding: "0.5rem 1rem", borderRadius: "20px", boxShadow: "0 10px 20px rgba(0,0,0,0.1)", zIndex: 2, fontWeight: "bold" }}>
              🛒 Farm Fresh
            </div>
            <div className="floating-badge bottom-right" style={{ position: "absolute", bottom: "-20px", right: "-20px", background: "white", padding: "0.5rem 1rem", borderRadius: "20px", boxShadow: "0 10px 20px rgba(0,0,0,0.1)", zIndex: 2, fontWeight: "bold" }}>
              🌱 100% Organic
            </div>
            <div className="story-image-wrapper" style={{ borderRadius: "30px", overflow: "hidden", boxShadow: "0 20px 40px rgba(0,0,0,0.1)" }}>
              <img src="/happy_family_meal.png" alt="Family enjoying fresh food" style={{ width: "100%", height: "400px", objectFit: "cover" }} />
            </div>
          </div>
          <div className="story-content" style={{ flex: "1 1 500px" }}>
            <span className="story-tag" style={{ color: "var(--sky-blue)", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "2px" }}>For the Customers</span>
            <h2 className="story-title" style={{ fontSize: "2.5rem", color: "var(--text-dark)", marginTop: "0.5rem", marginBottom: "1rem" }}>Fresh, Healthy, Affordable.</h2>
            <p className="story-desc" style={{ fontSize: "1.1rem", color: "var(--text-mid)", lineHeight: 1.6, marginBottom: "2rem" }}>
              Bring the farm directly to your dining table. By buying straight from the source, you ensure your family gets the freshest organic produce.
            </p>
            <ul className="story-features" style={{ listStyle: "none", padding: 0, display: "flex", flexDirection: "column", gap: "1rem" }}>
              <li style={{ display: "flex", gap: "1rem", alignItems: "start" }}><div className="story-icon">🥬</div><span><strong>Harvested Today:</strong> Picked just hours before delivery.</span></li>
              <li style={{ display: "flex", gap: "1rem", alignItems: "start" }}><div className="story-icon">🏷️</div><span><strong>Lower Prices:</strong> Affordable without middlemen margins.</span></li>
              <li style={{ display: "flex", gap: "1rem", alignItems: "start" }}><div className="story-icon">🔍</div><span><strong>Full Transparency:</strong> Know who grew your food.</span></li>
            </ul>
          </div>
        </motion.div>

        {/* Block 3: The Connection */}
        <motion.div initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} viewport={{ once: true }} className="story-block" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "3rem" }}>
          <div className="story-image-container" style={{ flex: "1 1 400px", position: "relative" }}>
            <div className="floating-badge bottom-left" style={{ position: "absolute", bottom: "-20px", left: "-20px", background: "white", padding: "0.5rem 1rem", borderRadius: "20px", boxShadow: "0 10px 20px rgba(0,0,0,0.1)", zIndex: 2, fontWeight: "bold" }}>
              🤝 Symbiotic Bond
            </div>
            <div className="story-image-wrapper" style={{ borderRadius: "30px", overflow: "hidden", boxShadow: "0 20px 40px rgba(0,0,0,0.1)" }}>
              <img src="/symbiotic_handshake.png" alt="Symbiotic connection" style={{ width: "100%", height: "400px", objectFit: "cover" }} />
            </div>
          </div>
          <div className="story-content" style={{ flex: "1 1 500px" }}>
            <span className="story-tag" style={{ color: "var(--yellow-wheat)", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "2px" }}>The Connection</span>
            <h2 className="story-title" style={{ fontSize: "2.5rem", color: "var(--text-dark)", marginTop: "0.5rem", marginBottom: "1rem" }}>A Symbiotic Relationship.</h2>
            <p className="story-desc" style={{ fontSize: "1.1rem", color: "var(--text-mid)", lineHeight: 1.6, marginBottom: "2rem" }}>
              Rythu Sethu isn't just an app; it's a movement to bring back the lost connection between the grower and the consumer.
            </p>
            <ul className="story-features" style={{ listStyle: "none", padding: 0, display: "flex", flexDirection: "column", gap: "1rem" }}>
              <li style={{ display: "flex", gap: "1rem", alignItems: "start" }}><div className="story-icon">🚚</div><span><strong>Smart Logistics:</strong> Fast, eco-friendly transport.</span></li>
              <li style={{ display: "flex", gap: "1rem", alignItems: "start" }}><div className="story-icon">🌍</div><span><strong>Sustainable Future:</strong> Less waste, better health.</span></li>
            </ul>
          </div>
        </motion.div>

      </section>

      {/* ─── OFFLINE FARM TOUR ─── */}
      <section className="story-section" style={{ padding: "5rem 2rem", background: "white" }}>
        <motion.div initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} viewport={{ once: true }} className="story-block" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "3rem", flexDirection: "row-reverse" }}>
          <div className="story-image-container" style={{ flex: "1 1 400px", position: "relative" }}>
            <div className="floating-badge top-right" style={{ position: "absolute", top: "-20px", right: "-20px", background: "white", padding: "0.5rem 1rem", borderRadius: "20px", boxShadow: "0 10px 20px rgba(0,0,0,0.1)", zIndex: 2, fontWeight: "bold" }}>
              👨‍🌾 Family Friendly
            </div>
            <div className="floating-badge bottom-left" style={{ position: "absolute", bottom: "-20px", left: "-20px", background: "white", padding: "0.5rem 1rem", borderRadius: "20px", boxShadow: "0 10px 20px rgba(0,0,0,0.1)", zIndex: 2, fontWeight: "bold" }}>
              🌻 Nature Walk
            </div>
            <div className="story-image-wrapper" style={{ borderRadius: "30px", overflow: "hidden", boxShadow: "0 20px 40px rgba(0,0,0,0.1)", border: "4px solid white" }}>
              <img src="/indian_farm_landscape.png" alt="Offline Farm Tour" style={{ width: "100%", height: "400px", objectFit: "cover", transition: "transform 0.5s" }} onMouseOver={(e) => e.target.style.transform = "scale(1.05)"} onMouseOut={(e) => e.target.style.transform = "scale(1)"} />
            </div>
          </div>
          <div className="story-content" style={{ flex: "1 1 500px" }}>
            <span className="story-tag" style={{ color: "var(--green-mid)", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "2px" }}>Experience Nature</span>
            <h2 className="story-title" style={{ fontSize: "2.5rem", color: "var(--text-dark)", marginTop: "0.5rem", marginBottom: "1rem" }}>Offline Farm Tours.</h2>
            <p className="story-desc" style={{ fontSize: "1.1rem", color: "var(--text-mid)", lineHeight: 1.6, marginBottom: "2rem" }}>
              Step out of the city and into the fields! We offer exclusive weekend farm tours for families and individuals. Come see firsthand how your food is grown naturally, meet our passionate farmers, and enjoy a day in the serene countryside.
            </p>
            <ul className="story-features" style={{ listStyle: "none", padding: 0, display: "flex", flexDirection: "column", gap: "1rem", marginBottom: "2rem" }}>
              <li style={{ display: "flex", gap: "1rem", alignItems: "start" }}><div className="story-icon">🚜</div><span><strong>Tractor Rides:</strong> Fun for kids and adults alike.</span></li>
              <li style={{ display: "flex", gap: "1rem", alignItems: "start" }}><div className="story-icon">🍓</div><span><strong>Pick Your Own:</strong> Harvest fresh fruits and veggies yourself.</span></li>
              <li style={{ display: "flex", gap: "1rem", alignItems: "start" }}><div className="story-icon">🍲</div><span><strong>Farm-to-Table Lunch:</strong> Enjoy an authentic, organic meal.</span></li>
            </ul>
            <button style={{ background: "var(--green-main)", color: "white", border: "none", padding: "0.8rem 2rem", fontSize: "1rem", fontWeight: "bold", borderRadius: "100px", cursor: "pointer", boxShadow: "0 10px 20px rgba(0,0,0,0.15)", transition: "transform 0.2s" }} onMouseOver={(e) => e.target.style.transform = "translateY(-3px) scale(1.05)"} onMouseOut={(e) => e.target.style.transform = "translateY(0) scale(1)"}>
              Book a Tour Today
            </button>
          </div>
        </motion.div>
      </section>

      {/* ─── ROLE PORTALS ─── */}
      <section className="page-wrapper">
        <h2 className="page-title mb-3">{t('chooseRole')}</h2>
        <div className="role-cards-grid">
          {[
            { to: "/marketplace", imgSrc: "/node_customer.png", title: t('customerPortal'), desc: t('customerPortalDesc'), color: "var(--sky-blue)" },
            { to: "/farmer", imgSrc: "/node_farmer.png", title: t('farmerPortal'), desc: t('farmerPortalDesc'), color: "var(--green-light)" },
            { to: "/agent", imgSrc: "/node_delivery.png", title: t('agentPortal'), desc: t('agentPortalDesc'), color: "var(--yellow-wheat)" },
            { to: "/admin", imgSrc: "/role_admin.png", title: t('adminPanel'), desc: t('adminPortalDesc'), color: "var(--saffron-main)" }
          ].map((r, i) => (
            <Link to={r.to} className="role-card" key={i}>
              <div className="role-card-inner" style={{ borderColor: `${r.color}33` }}>
                <div style={{ width: "80px", height: "80px", margin: "0 auto 1rem", borderRadius: "50%", overflow: "hidden", border: `2px solid ${r.color}`, boxShadow: "0 8px 16px rgba(0,0,0,0.1)" }}>
                  <img src={r.imgSrc} alt={r.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                </div>
                <div className="role-card-title" style={{ color: r.color }}>{r.title}</div>
                <div className="role-card-desc">{r.desc}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ─── FEATURES ─── */}
      <section className="page-wrapper mt-4">
        <h2 className="page-title mb-3">{t('whyRythuSethu')}</h2>
        <div className="grid-3">
          {[
            { icon: "🤖", title: t('aiCropSuggest'), desc: t('aiCropSuggestDesc') },
            { icon: "🗺️", title: t('liveMapTracking'), desc: t('liveMapTrackingDesc') },
            { icon: "🎙️", title: t('voiceInput'), desc: t('voiceInputDesc') },
            { icon: "📈", title: t('demandForecast'), desc: t('demandForecastDescLanding') },
            { icon: "🌿", title: t('organicCertified'), desc: t('organicCertifiedDesc') },
            { icon: "💳", title: t('instantPayments'), desc: t('instantPaymentsDesc') }
          ].map((f, i) => (
            <div className="glass-card" key={i} style={{ textAlign: "center" }}>
              <div style={{ fontSize: "2.5rem", marginBottom: "0.75rem" }}>{f.icon}</div>
              <h3 style={{ color: "var(--yellow-wheat)", marginBottom: "0.5rem", fontSize: "1rem" }}>{f.title}</h3>
              <p style={{ color: "var(--text-mid)", fontSize: "0.85rem", lineHeight: 1.5 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ─── FOOTER ─── */}
      <footer style={{
        marginTop: "4rem", padding: "3rem 2rem", background: "var(--green-deep)",
        borderTop: "1px solid rgba(82,183,136,0.2)",
        textAlign: "center", color: "white", fontSize: "0.9rem"
      }}>
        <div style={{ display: "flex", justifyContent: "center", gap: "2rem", marginBottom: "1.5rem" }}>
          <a href="mailto:support@rythusethu.in" style={{ color: "var(--green-pale)", textDecoration: "none" }}>Contact Us</a>
          <a href="#" style={{ color: "var(--green-pale)", textDecoration: "none" }}>Privacy Policy</a>
          <a href="#" style={{ color: "var(--green-pale)", textDecoration: "none" }}>Terms of Service</a>
        </div>
        <p>🌾 Rythu Sethu — Connecting Farmers & Customers Across India</p>
        <p style={{ marginTop: "0.5rem", opacity: 0.8 }}>Made with ❤️ for Indian Agriculture</p>
      </footer>
    </div>
  );
}

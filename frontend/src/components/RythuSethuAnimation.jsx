import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Truck, Home, Building } from "lucide-react";

export default function RythuSethuAnimation({ onComplete }) {
  const [stones, setStones] = useState([]);
  const [truckCross, setTruckCross] = useState(false);

  // Generate 10 stones sequentially
  useEffect(() => {
    let count = 0;
    const interval = setInterval(() => {
      if (count < 10) {
        setStones((prev) => [...prev, count]);
        count++;
      } else {
        clearInterval(interval);
        setTimeout(() => setTruckCross(true), 500); // Truck starts crossing after bridge builds
        setTimeout(() => {
          if (onComplete) onComplete();
        }, 3500); // Animation finishes
      }
    }, 200); // Drop a stone every 200ms
    return () => clearInterval(interval);
  }, [onComplete]);

  return (
    <div style={{
      position: "relative",
      width: "100%",
      height: "250px",
      background: "linear-gradient(180deg, #87CEEB 0%, #E0F6FF 60%, #4682B4 100%)", // Sky to River
      borderRadius: "16px",
      overflow: "hidden",
      boxShadow: "inset 0 0 20px rgba(0,0,0,0.1)"
    }}>
      
      {/* ─── SCENERY ─── */}
      {/* Left Bank: Farm */}
      <div style={{
        position: "absolute", left: "-5%", bottom: "0", width: "30%", height: "40%",
        background: "#2E8B57", borderTopRightRadius: "40px", zIndex: 2,
        display: "flex", alignItems: "flex-end", paddingBottom: "10px", paddingLeft: "20px"
      }}>
        <div style={{ textAlign: "center", color: "white" }}>
          <Home size={32} />
          <div style={{ fontSize: "0.7rem", fontWeight: "bold" }}>Farm</div>
        </div>
      </div>

      {/* Right Bank: City */}
      <div style={{
        position: "absolute", right: "-5%", bottom: "0", width: "30%", height: "40%",
        background: "#696969", borderTopLeftRadius: "40px", zIndex: 2,
        display: "flex", alignItems: "flex-end", paddingBottom: "10px", justifyContent: "flex-end", paddingRight: "20px"
      }}>
        <div style={{ textAlign: "center", color: "white" }}>
          <Building size={32} />
          <div style={{ fontSize: "0.7rem", fontWeight: "bold" }}>Customer</div>
        </div>
      </div>

      {/* River (Middle) */}
      <motion.div 
        animate={{ x: ["-5%", "0%", "-5%"] }} 
        transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
        style={{
          position: "absolute", bottom: "0", left: "20%", width: "70%", height: "20%",
          background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)", zIndex: 1
        }} 
      />

      {/* ─── RAMSETU BRIDGE (STONES) ─── */}
      <div style={{
        position: "absolute", bottom: "35%", left: "25%", width: "50%", height: "20px",
        display: "flex", justifyContent: "space-between", zIndex: 3
      }}>
        <AnimatePresence>
          {stones.map((i) => (
            <motion.div
              key={i}
              initial={{ y: -150, opacity: 0, rotate: Math.random() * 90 - 45 }}
              animate={{ y: 0, opacity: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 15 }}
              style={{
                width: "9%", height: "25px", background: "#D2B48C",
                border: "2px solid #8B4513", borderRadius: "4px",
                boxShadow: "0 4px 6px rgba(0,0,0,0.3)"
              }}
            />
          ))}
        </AnimatePresence>
      </div>

      {/* ─── DELIVERY TRUCK ─── */}
      <motion.div
        initial={{ x: "-100px", y: 0 }}
        animate={truckCross ? { x: "calc(100vw - 100px)" } : { x: "20px" }}
        transition={truckCross ? { duration: 2.5, ease: "easeInOut" } : { duration: 0 }}
        style={{
          position: "absolute", bottom: "45%", zIndex: 4, left: "0"
        }}
      >
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "center",
          background: "var(--saffron-main)", width: "60px", height: "40px",
          borderRadius: "8px", borderTopRightRadius: "16px",
          color: "white", boxShadow: "0 4px 10px rgba(0,0,0,0.3)"
        }}>
          <Truck size={24} />
        </div>
      </motion.div>

      {/* Title */}
      <div style={{ position: "absolute", top: "15px", width: "100%", textAlign: "center", zIndex: 5 }}>
        <h3 style={{ margin: 0, color: "#1e3a8a", textShadow: "0 2px 4px rgba(255,255,255,0.8)", fontFamily: "'Algerian', serif" }}>
          Rythu Sethu
        </h3>
        <p style={{ margin: 0, fontSize: "0.85rem", color: "#3b82f6", fontWeight: "bold" }}>Bridging the gap...</p>
      </div>

    </div>
  );
}

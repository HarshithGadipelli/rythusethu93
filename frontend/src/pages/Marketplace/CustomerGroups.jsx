import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Users, TrendingDown, Target, CheckCircle } from "lucide-react";
import API from "../../api/api";
import { useAuth } from "../../context/AuthContext";

export default function CustomerGroups({ crops }) {
  const { user } = useAuth();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [joinQty, setJoinQty] = useState({});
  const [msg, setMsg] = useState("");

  const fetchGroups = async () => {
    try {
      const res = await API.get("/groups/crop/all"); // We'll need a route to fetch all open groups
      setGroups(res.data || []);
    } catch (e) {
      console.error(e);
      // Mock data if route not built yet
      setGroups([
        {
          _id: "mock1",
          name: "Hyderabad Tomato Pool",
          crop: crops.find(c => c.name?.toLowerCase().includes("tomato")) || { name: "Organic Tomatoes", price: 40, unit: "kg" },
          targetQuantity: 500,
          currentQuantity: 350,
          discountPercent: 15,
          status: "open",
          members: [{ user: { _id: "u1", name: "Ramesh" } }]
        }
      ]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchGroups();
  }, []);

  const handleJoin = async (groupId) => {
    const qty = joinQty[groupId];
    if (!qty || qty < 1) return;
    try {
      await API.post(`/groups/join/${groupId}`, { userId: user._id, quantity: qty });
      setMsg("Successfully joined the group!");
      fetchGroups();
    } catch (e) {
      setMsg("Failed to join group. You might already be in it.");
    }
  };

  return (
    <div style={{ paddingTop: "1rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
        <h2 style={{ color: "var(--text-dark)", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Users size={24} color="#2563eb" /> Bulk Buying Groups
        </h2>
      </div>

      <p style={{ color: "var(--text-muted)", marginBottom: "2rem", fontSize: "1.05rem" }}>
        Join forces with other customers to buy in bulk. Once the target is reached, everyone gets a massive wholesale discount!
      </p>

      {msg && <div className="alert alert-success mb-2">{msg}</div>}

      {loading ? (
        <div className="loader"></div>
      ) : groups.length === 0 ? (
        <div style={{ padding: "3rem", textAlign: "center", background: "white", borderRadius: "var(--radius-lg)" }}>
          <div style={{ fontSize: "4rem", marginBottom: "1rem" }}>👥</div>
          <h3 style={{ color: "var(--text-mid)" }}>No active buying groups right now.</h3>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "1.5rem" }}>
          {groups.map(g => {
            const pct = Math.min((g.currentQuantity / g.targetQuantity) * 100, 100);
            return (
              <motion.div whileHover={{ y: -5 }} key={g._id} style={{
                background: "white", borderRadius: "var(--radius-lg)", border: "1px solid #e2e8f0",
                padding: "1.5rem", position: "relative", overflow: "hidden", boxShadow: "0 10px 25px rgba(0,0,0,0.03)"
              }}>
                <div style={{ position: "absolute", top: 0, right: 0, background: "#dbeafe", color: "#2563eb", padding: "0.4rem 1rem", borderBottomLeftRadius: "16px", fontWeight: 700, fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                  <TrendingDown size={14} /> {g.discountPercent}% OFF
                </div>

                <h3 style={{ color: "var(--text-dark)", fontSize: "1.3rem", marginTop: "0.5rem", marginBottom: "0.2rem" }}>{g.name}</h3>
                <p style={{ color: "var(--green-mid)", fontWeight: 600, fontSize: "1.1rem", marginBottom: "1.5rem" }}>
                  {g.crop?.name} (₹{g.crop?.price}/{g.crop?.unit})
                </p>

                <div style={{ marginBottom: "1.5rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "0.4rem" }}>
                    <span>{g.currentQuantity} {g.crop?.unit} pledged</span>
                    <span style={{ fontWeight: 600, color: "var(--text-dark)" }}><Target size={12}/> Target: {g.targetQuantity}</span>
                  </div>
                  <div style={{ height: 8, background: "#f1f5f9", borderRadius: 10, overflow: "hidden" }}>
                    <motion.div 
                      initial={{ width: 0 }} animate={{ width: `${pct}%` }} 
                      style={{ height: "100%", background: pct === 100 ? "#16a34a" : "#2563eb" }} 
                    />
                  </div>
                </div>

                {pct === 100 ? (
                  <button className="btn-primary" disabled style={{ width: "100%", background: "#16a34a" }}>
                    <CheckCircle size={18} /> Target Reached!
                  </button>
                ) : (
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <input 
                      type="number" className="rs-input" placeholder={`Qty (${g.crop?.unit})`}
                      value={joinQty[g._id] || ""} onChange={e => setJoinQty({...joinQty, [g._id]: e.target.value})}
                      style={{ flex: 1 }}
                    />
                    <button className="btn-primary" onClick={() => handleJoin(g._id)} style={{ flex: 2, background: "#2563eb" }}>
                      Join Pool
                    </button>
                  </div>
                )}
                
                <div style={{ marginTop: "1rem", fontSize: "0.8rem", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <Users size={14} /> {g.members?.length} buyers have joined
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Users, TrendingUp, CheckCircle, Plus } from "lucide-react";
import API from "../../api/api";
import { useAuth } from "../../context/AuthContext";

export default function FarmerGroups() {
  const { user } = useAuth();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [joinQty, setJoinQty] = useState({});

  const fetchGroups = async () => {
    try {
      const res = await API.get("/groups/crop/all"); // Requires backend route for all farmer_sell groups
      const sellGroups = res.data.filter(g => g.type === "farmer_sell");
      setGroups(sellGroups);
    } catch (e) {
      // Mock data if route not ready
      setGroups([
        {
          _id: "mock_f1",
          name: "Export Quality Rice Pool",
          crop: { name: "Basmati Rice", unit: "tons" },
          targetQuantity: 100,
          currentQuantity: 45,
          status: "open",
          members: [{ user: { name: "Anand" } }, { user: { name: "Suresh" } }]
        }
      ]);
    }
    setLoading(false);
  };

  useEffect(() => { fetchGroups(); }, []);

  const handleJoin = async (groupId) => {
    const qty = joinQty[groupId];
    if (!qty || qty < 1) return;
    try {
      await API.post(`/groups/join/${groupId}`, { userId: user._id, quantity: qty });
      setMsg("Successfully pledged your harvest to the group!");
      fetchGroups();
    } catch (e) {
      setMsg("Failed to join group.");
    }
  };

  return (
    <div className="glass-card" style={{ marginTop: "1rem" }}>
      <div className="flex-between mb-2">
        <h3 className="section-title mb-0" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Users size={24} color="var(--green-mid)" /> Group Selling
        </h3>
        <button className="btn-secondary" style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
          <Plus size={16} /> Create Pool
        </button>
      </div>
      <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginBottom: "1.5rem" }}>
        Pool your harvest with other farmers to meet high-volume wholesale or export demands. Reach the target to unlock premium pricing!
      </p>

      {msg && <div className="alert alert-success mb-2">{msg}</div>}

      {loading ? (
        <div className="loader"></div>
      ) : groups.length === 0 ? (
        <div style={{ textAlign: "center", padding: "3rem", background: "rgba(22, 163, 74, 0.05)", borderRadius: "12px" }}>
          <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>🤝</div>
          <h4 style={{ color: "var(--green-deep)" }}>No selling pools active</h4>
          <p style={{ color: "var(--text-mid)" }}>Start a new pool to attract wholesale buyers.</p>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1.5rem" }}>
          {groups.map(g => {
            const pct = Math.min((g.currentQuantity / g.targetQuantity) * 100, 100);
            return (
              <motion.div whileHover={{ y: -5 }} key={g._id} style={{
                background: "white", borderRadius: "16px", padding: "1.5rem", border: "1px solid #e2e8f0"
              }}>
                <h4 style={{ color: "var(--text-dark)", fontSize: "1.2rem", marginBottom: "0.25rem" }}>{g.name}</h4>
                <p style={{ color: "var(--green-mid)", fontWeight: 600, marginBottom: "1.25rem" }}>Crop: {g.crop?.name}</p>
                
                <div style={{ marginBottom: "1.25rem" }}>
                  <div className="flex-between" style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "0.4rem" }}>
                    <span>{g.currentQuantity} {g.crop?.unit} pooled</span>
                    <span style={{ fontWeight: 600, color: "var(--text-dark)" }}>Target: {g.targetQuantity} {g.crop?.unit}</span>
                  </div>
                  <div style={{ height: 8, background: "#f1f5f9", borderRadius: 10, overflow: "hidden" }}>
                    <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} style={{ height: "100%", background: pct === 100 ? "#16a34a" : "var(--green-mid)" }} />
                  </div>
                </div>

                {pct === 100 ? (
                  <button className="btn-primary" disabled style={{ width: "100%", background: "#16a34a" }}>
                    <CheckCircle size={18} /> Pool Filled!
                  </button>
                ) : (
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <input type="number" className="rs-input" placeholder={`Qty (${g.crop?.unit})`} value={joinQty[g._id] || ""} onChange={e => setJoinQty({...joinQty, [g._id]: e.target.value})} style={{ flex: 1 }} />
                    <button className="btn-primary" onClick={() => handleJoin(g._id)} style={{ flex: 2 }}>Pledge</button>
                  </div>
                )}
                <div style={{ marginTop: "1rem", fontSize: "0.8rem", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <Users size={14} /> {g.members?.length} farmers participating
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}

import React from "react";
import { motion } from "framer-motion";
import { X } from "lucide-react";

export default function FarmTourModal({ url, onClose }) {
  // Extract YouTube ID to embed
  let embedUrl = url;
  let isLocalVideo = false;

  if (url.includes("youtube.com/watch")) {
    const id = new URL(url).searchParams.get("v");
    if (id) embedUrl = `https://www.youtube.com/embed/${id}?autoplay=1`;
  } else if (url.includes("youtu.be/")) {
    const id = url.split("youtu.be/")[1]?.split("?")[0];
    if (id) embedUrl = `https://www.youtube.com/embed/${id}?autoplay=1`;
  } else if (url.startsWith("/uploads/")) {
    isLocalVideo = true;
    embedUrl = `http://localhost:5000${url}`; // Assuming backend is on 5000
  }

  return (
    <div style={{
      position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
      background: "rgba(0,0,0,0.8)", backdropFilter: "blur(5px)",
      display: "flex", justifyContent: "center", alignItems: "center", zIndex: 9999
    }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        style={{
          background: "black", borderRadius: "16px", overflow: "hidden",
          width: "90%", maxWidth: "800px", aspectRatio: "16/9", position: "relative",
          boxShadow: "0 20px 40px rgba(0,0,0,0.5)"
        }}
      >
        <button onClick={onClose} style={{
          position: "absolute", top: "10px", right: "10px", background: "rgba(0,0,0,0.5)",
          border: "none", cursor: "pointer", color: "white", borderRadius: "50%", padding: "5px", zIndex: 2
        }}>
          <X size={24} />
        </button>
        
        {isLocalVideo ? (
          <video 
            src={embedUrl} 
            controls 
            autoPlay 
            style={{ width: "100%", height: "100%", objectFit: "contain" }}
          ></video>
        ) : (
          <iframe 
            src={embedUrl} 
            title="Virtual Farm Tour" 
            frameBorder="0" 
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
            allowFullScreen
            style={{ width: "100%", height: "100%" }}
          ></iframe>
        )}
      </motion.div>
    </div>
  );
}

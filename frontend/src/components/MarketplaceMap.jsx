/**
 * MarketplaceMap — Immersive, realistic map for the Marketplace.
 *
 * Features:
 *  • Multiple tile layer options (satellite, street, terrain)
 *  • Customer "You Are Here" marker with accuracy circle
 *  • Distance rings (5km, 10km) from customer location
 *  • Distance line from customer to hovered/selected crop
 *  • Animated farmer markers with trust badge
 *  • Polyline routing on click
 */
import React, { useState, useEffect, useRef } from "react";
import {
  MapContainer, TileLayer, Marker, Popup, useMap,
  Circle, Polyline, ZoomControl, useMapEvents
} from "react-leaflet";
import L from "leaflet";

// ─── Tile Layer Presets ───────────────────────────────────────────────────────
const TILE_LAYERS = {
  satellite: {
    label: "🛰️ Satellite",
    url: "https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}",
    attribution: "© Google Maps",
  },
  street: {
    label: "🗺️ Street",
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: "© OpenStreetMap contributors",
  },
  terrain: {
    label: "🏔️ Terrain",
    url: "https://tile.thunderforest.com/landscape/{z}/{x}/{y}.png?apikey=free",
    attribution: "© Thunderforest, © OpenStreetMap",
  },
  dark: {
    label: "🌙 Dark",
    url: "https://tiles.stadiamaps.com/tiles/alidade_smooth_dark/{z}/{x}/{y}{r}.png",
    attribution: "© Stadia Maps, © OpenMapTiles, © OpenStreetMap",
  },
};

// ─── Custom Icons ─────────────────────────────────────────────────────────────
function createFarmerIcon(grade = "New", isOrganic = false) {
  const colors = {
    Platinum: "#7c3aed",
    Gold: "#d97706",
    Silver: "#6b7280",
    Bronze: "#c2410c",
    New: "#16a34a",
  };
  const bg = colors[grade] || colors.New;
  const emoji = isOrganic ? "🌿" : "🌾";
  return L.divIcon({
    className: "",
    html: `<div style="
      position:relative;
      width:44px;height:44px;
      background:${bg};
      border:3px solid white;
      border-radius:50% 50% 50% 0;
      transform:rotate(-45deg);
      box-shadow:0 4px 15px rgba(0,0,0,0.35);
      display:flex;align-items:center;justify-content:center;
      cursor:pointer;
    ">
      <span style="transform:rotate(45deg);font-size:1.3rem;line-height:1">${emoji}</span>
    </div>`,
    iconSize: [44, 44],
    iconAnchor: [22, 44],
    popupAnchor: [0, -48],
  });
}

const customerIcon = L.divIcon({
  className: "",
  html: `<div style="
    width:20px;height:20px;
    background:white;
    border:3px solid #3b82f6;
    border-radius:50%;
    box-shadow:0 0 0 6px rgba(59,130,246,0.25);
  "></div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

// ─── Helper: fly-to on selection ─────────────────────────────────────────────
function FlyTo({ position, zoom = 14 }) {
  const map = useMap();
  useEffect(() => {
    if (position) map.flyTo(position, zoom, { duration: 1.2 });
  }, [position]);
  return null;
}

function MapInvalidator() {
  const map = useMap();
  useEffect(() => { setTimeout(() => map.invalidateSize(), 200); }, []);
  return null;
}

// ─── Distance formatter ───────────────────────────────────────────────────────
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function MarketplaceMap({
  crops = [],
  selected = null,
  onCropClick,
  trustScores = {},
  customerLat,
  customerLng,
  onCustomerLocationChange,
}) {
  const [tileKey, setTileKey] = useState("satellite");
  const [hoveredCrop, setHoveredCrop] = useState(null);
  const tile = TILE_LAYERS[tileKey];

  // Determine centre: prefer selected crop, else customer loc, else Hyderabad
  const focusCrop = hoveredCrop || selected;
  const focusLat = focusCrop?.latitude || focusCrop?.farmer?.latitude;
  const focusLng = focusCrop?.longitude || focusCrop?.farmer?.longitude;

  const centre =
    focusLat && focusLng
      ? [focusLat, focusLng]
      : customerLat && customerLng
      ? [customerLat, customerLng]
      : [17.385, 78.4867];

  // Distance from customer to focused crop
  const distKm =
    customerLat && customerLng && focusLat && focusLng
      ? haversine(customerLat, customerLng, focusLat, focusLng)
      : null;

  const routeLine =
    customerLat && customerLng && focusLat && focusLng
      ? [
          [customerLat, customerLng],
          [focusLat, focusLng],
        ]
      : null;

  return (
    <div style={{ position: "relative", height: "100%", width: "100%" }}>
      {/* Tile Layer Switcher */}
      <div style={{
        position: "absolute", top: 10, right: 10, zIndex: 1000,
        display: "flex", gap: "0.3rem", flexWrap: "wrap",
        background: "rgba(255,255,255,0.95)", borderRadius: 12,
        padding: "6px 10px", boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
        border: "1px solid #e2e8f0",
      }}>
        {Object.entries(TILE_LAYERS).map(([key, layer]) => (
          <button
            key={key}
            onClick={() => setTileKey(key)}
            style={{
              padding: "3px 10px",
              borderRadius: 100,
              border: "none",
              fontSize: "0.72rem",
              fontWeight: 600,
              cursor: "pointer",
              background: tileKey === key ? "var(--green-mid, #16a34a)" : "transparent",
              color: tileKey === key ? "white" : "#64748b",
              transition: "all 0.2s",
            }}
          >
            {layer.label}
          </button>
        ))}
      </div>

      {/* Distance Info Badge */}
      {distKm !== null && (
        <div style={{
          position: "absolute", bottom: 14, left: 14, zIndex: 1000,
          background: "rgba(255,255,255,0.97)",
          borderRadius: 12, padding: "8px 14px",
          boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
          border: "1px solid #e2e8f0",
          display: "flex", flexDirection: "column", gap: 2,
        }}>
          <span style={{ fontSize: "0.7rem", color: "#64748b", fontWeight: 600 }}>
            📍 Distance to Farm
          </span>
          <span style={{ fontSize: "1.1rem", fontWeight: 800, color: "#16a34a" }}>
            {distKm.toFixed(1)} km
          </span>
          <span style={{ fontSize: "0.7rem", color: "#94a3b8" }}>
            ~{Math.round(distKm * 2 + 30)} min ETA
          </span>
        </div>
      )}

      {/* "Use My Location" button */}
      {!customerLat && onCustomerLocationChange && (
        <div style={{
          position: "absolute", bottom: 14, left: 14, zIndex: 1000,
        }}>
          <button
            onClick={() => {
              navigator.geolocation?.getCurrentPosition(async ({ coords }) => {
                let address = `${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`;
                try {
                  const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.latitude}&lon=${coords.longitude}`);
                  const d = await r.json();
                  address = d.display_name?.split(",").slice(0, 3).join(",") || address;
                } catch {}
                onCustomerLocationChange({ lat: coords.latitude, lng: coords.longitude, address });
              });
            }}
            style={{
              padding: "8px 14px", borderRadius: 100,
              background: "#3b82f6", color: "white", border: "none",
              fontWeight: 700, fontSize: "0.8rem", cursor: "pointer",
              boxShadow: "0 4px 15px rgba(59,130,246,0.4)",
            }}
          >
            📍 Show My Location
          </button>
        </div>
      )}

      <MapContainer
        center={centre}
        zoom={customerLat ? 12 : 7}
        style={{ height: "100%", width: "100%", borderRadius: "calc(var(--radius-lg, 12px) - 4px)" }}
        zoomControl={false}
      >
        <ZoomControl position="topright" />
        <TileLayer url={tile.url} attribution={tile.attribution} maxZoom={20} />
        <MapInvalidator />
        {focusLat && focusLng && <FlyTo position={[focusLat, focusLng]} />}

        {/* Customer location */}
        {customerLat && customerLng && (
          <>
            <Marker position={[customerLat, customerLng]} icon={customerIcon} zIndexOffset={1000}>
              <Popup>
                <strong>📍 Your Location</strong>
                <br />
                <span style={{ fontSize: "0.75rem", color: "#64748b" }}>
                  You are here
                </span>
              </Popup>
            </Marker>
            {/* 5km accuracy ring */}
            <Circle
              center={[customerLat, customerLng]}
              radius={5000}
              pathOptions={{ color: "#3b82f6", fillColor: "#3b82f6", fillOpacity: 0.04, weight: 1.5, dashArray: "6 4" }}
            />
            {/* 10km ring */}
            <Circle
              center={[customerLat, customerLng]}
              radius={10000}
              pathOptions={{ color: "#3b82f6", fillColor: "#3b82f6", fillOpacity: 0.02, weight: 1, dashArray: "4 6" }}
            />
          </>
        )}

        {/* Distance line to focused crop */}
        {routeLine && (
          <Polyline
            positions={routeLine}
            pathOptions={{ color: "#22c55e", weight: 3, opacity: 0.7, dashArray: "8 5" }}
          />
        )}

        {/* Farmer / crop markers */}
        {crops.map((c) => {
          const lat = c.latitude || c.farmer?.latitude;
          const lng = c.longitude || c.farmer?.longitude;
          if (!lat || !lng) return null;
          const fid = (c.farmer?._id || c.farmer)?.toString?.() || "";
          const trust = trustScores[fid];
          const grade = trust?.grade || "New";
          const dist =
            customerLat && customerLng
              ? haversine(customerLat, customerLng, lat, lng)
              : null;

          return (
            <Marker
              key={c._id}
              position={[lat, lng]}
              icon={createFarmerIcon(grade, c.isOrganic)}
              eventHandlers={{
                click: () => onCropClick?.(c),
                mouseover: () => setHoveredCrop(c),
                mouseout: () => setHoveredCrop(null),
              }}
            >
              <Popup maxWidth={220}>
                <div style={{ fontFamily: "Poppins, sans-serif", minWidth: 180 }}>
                  {c.image && (
                    <img
                      src={c.image}
                      alt={c.name}
                      style={{ width: "100%", height: 80, objectFit: "cover", borderRadius: 8, marginBottom: 8 }}
                    />
                  )}
                  <strong style={{ fontSize: "1rem", display: "block", marginBottom: 2 }}>
                    {c.name}
                  </strong>
                  <span style={{ color: "#16a34a", fontWeight: 800, fontSize: "1.1rem" }}>
                    ₹{c.price}/{c.unit || "kg"}
                  </span>
                  <br />
                  <span style={{ color: "#64748b", fontSize: "0.78rem" }}>
                    {c.quantity} {c.unit || "kg"} available
                  </span>
                  {dist !== null && (
                    <div style={{ marginTop: 4, background: "#eff6ff", borderRadius: 8, padding: "3px 8px", display: "inline-block" }}>
                      <span style={{ fontSize: "0.75rem", color: "#2563eb", fontWeight: 700 }}>
                        📍 {dist.toFixed(1)} km away
                      </span>
                    </div>
                  )}
                  {c.isOrganic && (
                    <div style={{ marginTop: 4 }}>
                      <span style={{ background: "#dcfce7", color: "#16a34a", padding: "2px 8px", borderRadius: 10, fontSize: "0.7rem", fontWeight: 700 }}>
                        🌿 Organic
                      </span>
                    </div>
                  )}
                  {trust && (
                    <div style={{ marginTop: 4, fontSize: "0.75rem" }}>
                      {trust.emoji} {trust.grade} — {trust.score}/100
                    </div>
                  )}
                  <button
                    onClick={() => onCropClick?.(c)}
                    style={{
                      marginTop: 10, background: "#16a34a", color: "white",
                      border: "none", padding: "8px 0", borderRadius: 100,
                      cursor: "pointer", width: "100%", fontWeight: 700, fontSize: "0.85rem",
                    }}
                  >
                    🛒 View & Order
                  </button>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}

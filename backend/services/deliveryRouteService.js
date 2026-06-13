// Haversine formula
export const getDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
};

export const optimizeDeliveryRoute = (agentLat, agentLng, orders) => {
  let currentLat = parseFloat(agentLat);
  let currentLng = parseFloat(agentLng);
  
  const unvisited = [...orders];
  const optimized = [];
  let totalDistance = 0;
  
  while (unvisited.length > 0) {
    let nearestIdx = 0;
    let minDistance = Infinity;
    
    for (let i = 0; i < unvisited.length; i++) {
      const isPickup = unvisited[i].status === "assigned";
      
      const dLat = isPickup ? (unvisited[i].pickupLatitude || unvisited[i].order?.farmer?.latitude || 0) : (unvisited[i].deliveryLatitude || 0);
      const dLng = isPickup ? (unvisited[i].pickupLongitude || unvisited[i].order?.farmer?.longitude || 0) : (unvisited[i].deliveryLongitude || 0);
      
      const dist = getDistance(currentLat, currentLng, dLat, dLng);
      if (dist < minDistance) {
        minDistance = dist;
        nearestIdx = i;
      }
    }
    
    const nearest = unvisited.splice(nearestIdx, 1)[0];
    const isPickup = nearest.status === "assigned";
    
    const dLat = isPickup ? (nearest.pickupLatitude || nearest.order?.farmer?.latitude || 0) : (nearest.deliveryLatitude || 0);
    const dLng = isPickup ? (nearest.pickupLongitude || nearest.order?.farmer?.longitude || 0) : (nearest.deliveryLongitude || 0);
    
    optimized.push({
      action: isPickup ? "Pickup" : "Deliver",
      location: (isPickup ? nearest.pickupLocation : nearest.deliveryLocation) || "Unknown Location",
      deliveryId: nearest._id,
      trackingCode: nearest.trackingCode
    });
    
    totalDistance += minDistance;
    currentLat = dLat || currentLat;
    currentLng = dLng || currentLng;
  }
  
  return { optimized, totalDistance };
};
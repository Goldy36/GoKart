const DEFAULT_CITY_COORDS = {
  bengaluru: { lat: 12.9716, lng: 77.5946 },
  bangalore: { lat: 12.9716, lng: 77.5946 },
  mumbai: { lat: 19.076, lng: 72.8777 },
  delhi: { lat: 28.6139, lng: 77.209 },
  chennai: { lat: 13.0827, lng: 80.2707 },
  hyderabad: { lat: 17.385, lng: 78.4867 },
  pune: { lat: 18.5204, lng: 73.8567 },
  kolkata: { lat: 22.5726, lng: 88.3639 }
};

const toNumber = (value) => {
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
};

const normalizeKey = (value) => String(value || "").trim().toLowerCase();

const coordsFromCity = (city) => {
  const key = normalizeKey(city);
  return DEFAULT_CITY_COORDS[key] || null;
};

const buildPseudoCoordsFromZip = (cityCoords, zipCode) => {
  if (!cityCoords) return null;
  const digits = String(zipCode || "").replace(/\D/g, "");
  if (!digits) return cityCoords;

  const n = Number(digits.slice(-4));
  const latOffset = ((n % 37) - 18) * 0.0032;
  const lngOffset = ((n % 29) - 14) * 0.0032;
  return {
    lat: cityCoords.lat + latOffset,
    lng: cityCoords.lng + lngOffset
  };
};

const getAddressCoords = (address) => {
  const lat = toNumber(address?.lat);
  const lng = toNumber(address?.lng);
  if (lat !== null && lng !== null) return { lat, lng };

  const cityCoords = coordsFromCity(address?.city);
  return buildPseudoCoordsFromZip(cityCoords, address?.zipCode);
};

const getRestaurantCoords = (restaurant) => {
  const lat = toNumber(restaurant?.lat);
  const lng = toNumber(restaurant?.lng);
  if (lat !== null && lng !== null) return { lat, lng };

  const cityFromAddress = String(restaurant?.address || "").split(",").pop()?.trim();
  return coordsFromCity(cityFromAddress);
};

const haversineKm = (a, b) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const earthKm = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const c1 =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c2 = 2 * Math.atan2(Math.sqrt(c1), Math.sqrt(1 - c1));
  return earthKm * c2;
};

export const estimateDelivery = ({ restaurant, address, itemCount = 1 }) => {
  const baseMinutes = Math.max(10, Number(restaurant?.avgDeliveryTime) || 35);
  const restCoords = getRestaurantCoords(restaurant);
  const addrCoords = getAddressCoords(address);

  let distanceKm = 5;
  let confidence = "low";
  if (restCoords && addrCoords) {
    distanceKm = haversineKm(restCoords, addrCoords);
    confidence = "medium";
    const hasTrueCoords =
      toNumber(restaurant?.lat) !== null &&
      toNumber(restaurant?.lng) !== null &&
      toNumber(address?.lat) !== null &&
      toNumber(address?.lng) !== null;
    if (hasTrueCoords) confidence = "high";
  }

  const distancePenalty = distanceKm <= 2 ? 0 : Math.min(35, Math.round((distanceKm - 2) * 2.6));
  const loadPenalty = Math.min(12, Math.max(0, itemCount - 2) * 2);
  const etaMinutes = Math.max(12, Math.round(baseMinutes + distancePenalty + loadPenalty));
  const etaAt = new Date(Date.now() + etaMinutes * 60 * 1000);

  return {
    etaMinutes,
    etaAt,
    distanceKm: Number(distanceKm.toFixed(2)),
    confidence
  };
};

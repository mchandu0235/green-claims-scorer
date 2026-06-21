export function intensityColor(index) {
  if (index >= 80) return "#991b1b";
  if (index >= 65) return "#dc2626";
  if (index >= 50) return "#ea580c";
  if (index >= 35) return "#ca8a04";
  if (index >= 20) return "#65a30d";
  return "#059669";
}

export const UK_MAP_CENTER = { lat: 54.5, lng: -3.5 };
export const UK_MAP_BOUNDS = { north: 60.9, south: 49.5, west: -8.2, east: 2.0 };

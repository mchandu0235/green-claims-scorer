import { useEffect, useMemo } from "react";
import L from "leaflet";
import { Circle, MapContainer, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.heat";
import { intensityColor, UK_MAP_BOUNDS, UK_MAP_CENTER } from "./mapUtils.js";

const HEAT_GRADIENT = {
  0.0: "#059669",
  0.2: "#65a30d",
  0.4: "#ca8a04",
  0.6: "#ea580c",
  0.8: "#dc2626",
  1.0: "#991b1b",
};

const UK_MAX_BOUNDS = [
  [UK_MAP_BOUNDS.south, UK_MAP_BOUNDS.west],
  [UK_MAP_BOUNDS.north, UK_MAP_BOUNDS.east],
];

function circleRadiusMeters(claimCount) {
  return Math.max(8000, Math.min(45000, 8000 + claimCount * 4000));
}

function UkDefaultView() {
  const map = useMap();

  useEffect(() => {
    const fitUk = () => {
      map.invalidateSize();
      map.fitBounds(UK_MAX_BOUNDS, { padding: [12, 12], animate: false });
    };

    fitUk();
    const timeoutId = window.setTimeout(fitUk, 150);

    const container = map.getContainer();
    const observer = new ResizeObserver(() => fitUk());
    observer.observe(container);

    return () => {
      window.clearTimeout(timeoutId);
      observer.disconnect();
    };
  }, [map]);

  return null;
}

function HeatmapOverlay({ regions }) {
  const map = useMap();

  useEffect(() => {
    const points = regions.flatMap((region) => {
      const intensity = Math.max(0.2, region.carbon_intensity_index / 45);
      const count = Math.max(1, region.claim_count * 4);
      return Array.from({ length: count }, () => [region.latitude, region.longitude, intensity]);
    });

    if (!points.length || !L.heatLayer) return undefined;

    const layer = L.heatLayer(points, {
      radius: 28,
      blur: 18,
      maxZoom: 10,
      gradient: HEAT_GRADIENT,
    });
    layer.addTo(map);

    return () => {
      map.removeLayer(layer);
    };
  }, [map, regions]);

  return null;
}

export default function OsmUkMap({ regions, selectedArea, onSelect }) {
  const mappable = useMemo(
    () => (regions || []).filter((region) => region.latitude != null && region.longitude != null),
    [regions],
  );

  return (
    <div className="uk-map-wrap osm-map-wrap">
      <MapContainer
        center={[UK_MAP_CENTER.lat, UK_MAP_CENTER.lng]}
        zoom={5}
        className="osm-map"
        scrollWheelZoom
        maxBounds={UK_MAX_BOUNDS}
        maxBoundsViscosity={0.85}
        minZoom={5}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <UkDefaultView />
        {mappable.length > 0 && <HeatmapOverlay regions={mappable} />}
        {mappable.map((region) => {
          const selected = selectedArea === region.postcode_area;
          const dimmed = selectedArea && !selected;
          const color = intensityColor(region.carbon_intensity_index);

          return (
            <Circle
              key={region.postcode_area}
              center={[region.latitude, region.longitude]}
              radius={circleRadiusMeters(region.claim_count)}
              pathOptions={{
                fillColor: color,
                fillOpacity: dimmed ? 0.22 : selected ? 0.55 : 0.38,
                color: selected ? "#fbbf24" : "#ffffff",
                weight: selected ? 3 : 1.5,
              }}
              eventHandlers={{
                click: () => onSelect?.(region.postcode_area),
              }}
            />
          );
        })}
      </MapContainer>
    </div>
  );
}

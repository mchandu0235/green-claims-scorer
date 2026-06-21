import { useMemo } from "react";
import { Circle, GoogleMap, HeatmapLayer, useJsApiLoader } from "@react-google-maps/api";
import { intensityColor, UK_MAP_BOUNDS, UK_MAP_CENTER } from "./mapUtils.js";

const MAP_CONTAINER_STYLE = {
  width: "100%",
  height: "100%",
  minHeight: "520px",
  borderRadius: "12px",
};

const LIBRARIES = ["visualization"];

const HEATMAP_GRADIENT = ["#059669", "#65a30d", "#ca8a04", "#ea580c", "#dc2626", "#991b1b"];

function circleRadiusMeters(claimCount) {
  return Math.max(8000, Math.min(45000, 8000 + claimCount * 4000));
}

export default function GoogleUkMap({ regions, selectedArea, onSelect, apiKey }) {
  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: apiKey,
    libraries: LIBRARIES,
  });

  const mappable = useMemo(
    () => (regions || []).filter((region) => region.latitude != null && region.longitude != null),
    [regions],
  );

  const heatmapData = useMemo(() => {
    if (!isLoaded || !window.google?.maps?.LatLng) return [];
    return mappable.flatMap((region) => {
      const weight = Math.max(0.2, region.carbon_intensity_index / 45);
      const points = Math.max(1, region.claim_count * 4);
      return Array.from({ length: points }, () => ({
        location: new window.google.maps.LatLng(region.latitude, region.longitude),
        weight,
      }));
    });
  }, [isLoaded, mappable]);

  if (loadError) {
    return (
      <div className="uk-map-wrap">
        <div className="google-map-fallback">Could not load Google Maps. Check your API key and enabled APIs.</div>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="uk-map-wrap">
        <div className="google-map-loading">Loading Google Maps…</div>
      </div>
    );
  }

  return (
    <div className="uk-map-wrap google-map-wrap">
      <GoogleMap
        mapContainerStyle={MAP_CONTAINER_STYLE}
        center={UK_MAP_CENTER}
        zoom={5}
        options={{
          restriction: { latLngBounds: UK_MAP_BOUNDS, strictBounds: false },
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
          minZoom: 5,
          maxZoom: 12,
        }}
      >
        <HeatmapLayer
          data={heatmapData}
          options={{
            radius: 38,
            opacity: 0.62,
            gradient: HEATMAP_GRADIENT,
          }}
        />
        {mappable.map((region) => {
          const selected = selectedArea === region.postcode_area;
          const dimmed = selectedArea && !selected;
          const color = intensityColor(region.carbon_intensity_index);

          return (
            <Circle
              key={region.postcode_area}
              center={{ lat: region.latitude, lng: region.longitude }}
              radius={circleRadiusMeters(region.claim_count)}
              options={{
                fillColor: color,
                fillOpacity: dimmed ? 0.22 : selected ? 0.55 : 0.38,
                strokeColor: selected ? "#fbbf24" : "#ffffff",
                strokeWeight: selected ? 3 : 1.5,
                clickable: true,
                zIndex: selected ? 3 : 1,
              }}
              onClick={() => onSelect?.(region.postcode_area)}
            />
          );
        })}
      </GoogleMap>
    </div>
  );
}

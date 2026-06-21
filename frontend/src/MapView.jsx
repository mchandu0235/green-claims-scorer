import GoogleUkMap from "./GoogleUkMap.jsx";
import OsmUkMap from "./OsmUkMap.jsx";

const googleMapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim();

export function hasGoogleMapsKey() {
  return Boolean(googleMapsApiKey);
}

export default function MapView(props) {
  if (googleMapsApiKey) {
    return <GoogleUkMap {...props} apiKey={googleMapsApiKey} />;
  }

  return <OsmUkMap {...props} />;
}

// Simplified UK mainland + Northern Ireland silhouette for heatmap markers.
const UK_OUTLINE =
  "M 72 392 L 98 360 L 118 318 L 145 292 L 168 248 L 205 210 L 248 178 L 290 152 L 332 138 L 372 128 L 402 118 L 418 98 L 430 72 L 438 48 L 420 36 L 395 42 L 365 55 L 330 68 L 295 88 L 258 108 L 225 132 L 198 158 L 175 188 L 158 218 L 148 252 L 142 288 L 138 322 L 132 352 L 118 378 L 98 398 L 78 410 Z";

const NI_OUTLINE =
  "M 18 168 L 34 152 L 48 138 L 58 148 L 52 168 L 38 182 L 22 178 Z";

const LAT_MIN = 49.5;
const LAT_MAX = 60.9;
const LON_MIN = -8.2;
const LON_MAX = 2.0;

function project(lat, lon, width = 460, height = 560) {
  const x = ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * width;
  const y = ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * height;
  return { x, y };
}

function intensityColor(index) {
  if (index >= 80) return "#991b1b";
  if (index >= 65) return "#dc2626";
  if (index >= 50) return "#ea580c";
  if (index >= 35) return "#ca8a04";
  if (index >= 20) return "#65a30d";
  return "#059669";
}

function markerRadius(claimCount) {
  return Math.min(26, 8 + Math.sqrt(claimCount) * 3);
}

export default function UkMap({ regions }) {
  const mappable = (regions || []).filter((r) => r.latitude != null && r.longitude != null);
  if (!mappable.length) return null;

  return (
    <div className="uk-map-wrap">
      <svg viewBox="0 0 460 560" className="uk-map" role="img" aria-label="UK carbon heatmap">
        <defs>
          <linearGradient id="ukSea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#111827" />
          </linearGradient>
        </defs>
        <rect width="460" height="560" fill="url(#ukSea)" rx="16" />
        <path d={UK_OUTLINE} fill="#1f2937" stroke="#334155" strokeWidth="2" />
        <path d={NI_OUTLINE} fill="#1f2937" stroke="#334155" strokeWidth="1.5" />
        {mappable.map((region) => {
          const { x, y } = project(region.latitude, region.longitude);
          const radius = markerRadius(region.claim_count);
          return (
            <g key={region.postcode_area} className="uk-map__marker">
              <circle
                cx={x}
                cy={y}
                r={radius}
                fill={intensityColor(region.carbon_intensity_index)}
                fillOpacity="0.82"
                stroke="#f8fafc"
                strokeWidth="1.5"
              />
              <text x={x} y={y + 4} textAnchor="middle" className="uk-map__label">
                {region.claim_count}
              </text>
              <title>
                {region.region_label}: intensity {region.carbon_intensity_index} · {region.high_carbon_count}/
                {region.claim_count} high-carbon
              </title>
            </g>
          );
        })}
      </svg>
      <div className="uk-map__caption">
        Bubble size = claim volume · colour = carbon intensity
      </div>
    </div>
  );
}

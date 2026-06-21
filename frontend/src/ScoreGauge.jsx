export default function ScoreGauge({ score, size = "md", label = null }) {
  const radius = size === "lg" ? 36 : size === "sm" ? 22 : 28;
  const stroke = size === "sm" ? 4 : 6;
  const normalizedRadius = radius - stroke / 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const offset = circumference - (score / 100) * circumference;

  let tone = "good";
  if (score < 35) tone = "bad";
  else if (score < 70) tone = "mid";

  return (
    <div className={`score-gauge score-gauge--${size} score-gauge--${tone}`}>
      {label && <span className="score-gauge__label">{label}</span>}
      <div className="score-gauge__ring">
        <svg height={radius * 2} width={radius * 2}>
          <circle
            className="score-gauge__track"
            strokeWidth={stroke}
            r={normalizedRadius}
            cx={radius}
            cy={radius}
          />
          <circle
            className="score-gauge__fill"
            strokeWidth={stroke}
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={offset}
            r={normalizedRadius}
            cx={radius}
            cy={radius}
          />
        </svg>
        <span className="score-gauge__value">{score}</span>
      </div>
    </div>
  );
}

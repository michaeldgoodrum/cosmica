import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { signById } from "../utils/zodiac.js";
import "./ConstellationMap.css";

// Fixed star slots around "you" (viewBox 640×520) — matches the mockup.
const SLOTS = [
  [200, 120],
  [475, 150],
  [120, 330],
  [505, 345],
  [300, 450],
];

const CENTER = [320, 270];

// Deterministic faint background stars (no re-twinkle on re-render).
const BG_STARS = Array.from({ length: 60 }, (_, i) => {
  const golden = (i * 137.508) % 360;
  return {
    x: ((i * 197) % 640 + golden) % 640,
    y: ((i * 131) % 520 + golden / 2) % 520,
    r: 0.4 + ((i * 7) % 10) / 9,
    o: 0.15 + ((i * 13) % 10) / 20,
  };
});

// Star size scales with compatibility score.
const starRadius = (score) => 5 + Math.max(0, score - 70) * 0.22;

export default function ConstellationMap({ matches, selected, onSelect }) {
  const navigate = useNavigate();

  const stars = useMemo(
    () =>
      matches.slice(0, SLOTS.length).map((m, i) => ({
        ...m,
        x: SLOTS[i][0],
        y: SLOTS[i][1],
        r: starRadius(m.score),
      })),
    [matches]
  );

  return (
    <div className="sky">
      <h3>🌌 Sua constelação de hoje</h3>
      <div className="sky-sub">
        Toque em uma estrela para destacar · toque duas vezes para ver o perfil
      </div>

      <svg viewBox="0 0 640 520" aria-label="Mapa de constelação dos matches">
        <g>
          {BG_STARS.map((s, i) => (
            <circle key={i} className="bg-star" cx={s.x} cy={s.y} r={s.r} opacity={s.o} />
          ))}
        </g>

        <g className="sky-lines">
          {stars.map((s) => (
            <line key={s.user.id} x1={CENTER[0]} y1={CENTER[1]} x2={s.x} y2={s.y} />
          ))}
        </g>

        {/* you */}
        <circle cx={CENTER[0]} cy={CENTER[1]} r="26" fill="#ffe3b3" opacity="0.25" />
        <circle cx={CENTER[0]} cy={CENTER[1]} r="14" fill="#ffd98a" />
        <text className="sky-you" x={CENTER[0]} y={CENTER[1] + 38} textAnchor="middle">
          VOCÊ ☀
        </text>

        {stars.map((s) => {
          const sign = signById(s.user.sign);
          return (
            <g
              key={s.user.id}
              className={`sky-star${selected === s.user.id ? " active" : ""}`}
              transform={`translate(${s.x},${s.y})`}
              onClick={() => onSelect(s.user.id)}
              onDoubleClick={() => navigate(`/match/${s.user.id}`)}
              role="button"
              aria-label={`${s.user.name}, ${s.score}% de sintonia`}
            >
              <circle className="glow" r={s.r * 2.6} />
              <circle className="core" r={s.r} />
              <text className="sky-name" y={-s.r * 2.6 - 12} textAnchor="middle">
                {s.user.name} {sign?.symbol}
              </text>
              <text className="sky-score" y={-s.r * 2.6 + 2} textAnchor="middle">
                {s.score}%
              </text>
            </g>
          );
        })}
      </svg>

      <div className="sky-hint">
        ✨ brilho = compatibilidade · distância = afinidade do dia
      </div>
    </div>
  );
}

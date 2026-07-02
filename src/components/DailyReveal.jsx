import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Avatar from "./Avatar.jsx";
import { signById } from "../utils/zodiac.js";
import { timeToNextReading } from "../utils/format.js";
import "./DailyReveal.css";

// The day's revealed matches, ranked — paired with the constellation map via
// selected/onSelect so rows and stars highlight together.
export default function DailyReveal({ matches, selected, onSelect }) {
  const navigate = useNavigate();
  const [countdown, setCountdown] = useState(timeToNextReading);

  useEffect(() => {
    const timer = setInterval(() => setCountdown(timeToNextReading()), 30_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="card reveal">
      <h3>☾ As estrelas alinharam {matches.length} pessoas para você</h3>
      <div className="reveal-sub">
        Leitura de hoje · quanto mais brilhante a estrela, maior a sintonia
      </div>

      {matches.map(({ user, score }) => {
        const sign = signById(user.sign);
        return (
          <div
            key={user.id}
            className={`reveal-row${selected === user.id ? " active" : ""}`}
            onClick={() => onSelect(user.id)}
            onDoubleClick={() => navigate(`/match/${user.id}`)}
          >
            <Avatar user={user} size={48} showSign />
            <div className="reveal-info">
              <b>{user.name}</b>
              <span>{sign?.nome}</span>
            </div>
            <span className="pill">{score}%</span>
            <button
              className="reveal-open"
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/match/${user.id}`);
              }}
              aria-label={`Ver perfil de ${user.name}`}
            >
              →
            </button>
          </div>
        );
      })}

      <div className="reveal-countdown">⏳ próxima leitura em {countdown}</div>
    </div>
  );
}

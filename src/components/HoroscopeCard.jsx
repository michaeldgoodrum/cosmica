import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Avatar from "./Avatar.jsx";
import { signById } from "../utils/zodiac.js";
import { formatDateLong } from "../utils/format.js";
import "./HoroscopeCard.css";

// The daily horoscope with the two core actions: like it, or send it to a
// match as a conversation starter ("puxar assunto").
export default function HoroscopeCard({ daily, onLike, matches = [] }) {
  const navigate = useNavigate();
  const [picking, setPicking] = useState(false);
  const sign = signById(daily.sign);

  const sendAsOpener = (match) => {
    setPicking(false);
    navigate(`/mensagens/${match.user.id}`, {
      state: { opener: daily.horoscope },
    });
  };

  return (
    <div className="card horoscope-card">
      <div className="horoscope-top">
        <span className="badge">☀ HORÓSCOPO DE HOJE</span>
        <span className="horoscope-meta">
          {sign?.nome} · {formatDateLong(daily.date)}
        </span>
      </div>

      <p className="horoscope-text">{daily.horoscope}</p>

      {daily.likes > 0 && (
        <p className="like-count">
          💜{" "}
          {daily.likes === 1
            ? "1 pessoa curtiu este horóscopo"
            : `${daily.likes} pessoas curtiram este horóscopo`}
        </p>
      )}

      <div className="horoscope-actions">
        <button
          className={`btn btn-ghost like-btn${daily.liked ? " liked" : ""}`}
          onClick={() => onLike(!daily.liked)}
          aria-pressed={daily.liked}
        >
          {daily.liked ? "💜 Curtido" : "🤍 Curtir"}
        </button>
        <button
          className="btn btn-solid"
          onClick={() => setPicking(true)}
          disabled={matches.length === 0}
        >
          Usar para puxar assunto →
        </button>
      </div>

      {picking && (
        <div
          className="opener-overlay"
          role="dialog"
          aria-label="Escolher match"
          onClick={() => setPicking(false)}
        >
          <div className="opener-modal card" onClick={(e) => e.stopPropagation()}>
            <h3>Enviar horóscopo para...</h3>
            <p className="opener-quote">“{daily.horoscope}”</p>
            <ul className="opener-list">
              {matches.map((m) => (
                <li key={m.user.id}>
                  <button className="opener-row" onClick={() => sendAsOpener(m)}>
                    <Avatar user={m.user} size={40} showSign />
                    <span className="opener-name">{m.user.name}</span>
                    <span className="pill">{m.score}%</span>
                  </button>
                </li>
              ))}
            </ul>
            <button className="btn btn-ghost" onClick={() => setPicking(false)}>
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

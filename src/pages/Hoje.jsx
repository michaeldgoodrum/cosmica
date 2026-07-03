import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useProfile } from "../context/profile.js";
import { fetchDaily, likeHoroscope } from "../api";
import HoroscopeCard from "../components/HoroscopeCard.jsx";
import DailyReveal from "../components/DailyReveal.jsx";
import ConstellationMap from "../components/ConstellationMap.jsx";
import { greeting } from "../utils/format.js";
import "./Hoje.css";

// Home: the daily horoscope + the day's revealed matches, shown as a ranked
// list and a constellation map that highlight each other.
export default function Hoje() {
  const { profile } = useProfile();
  const [daily, setDaily] = useState(null);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let alive = true;
    fetchDaily()
      .then((data) => {
        if (!alive) return;
        setDaily(data);
        setSelected(data.matches[0]?.user.id ?? null);
      })
      .catch((err) => alive && setError(err.message));
    return () => {
      alive = false;
    };
  }, []);

  const bump = (d, liked) => ({
    ...d,
    liked,
    likes: Math.max(0, (d.likes ?? 0) + (liked ? 1 : -1)),
  });

  const onLike = async (liked) => {
    setDaily((d) => bump(d, liked)); // optimistic
    try {
      const { likes } = await likeHoroscope(liked);
      setDaily((d) => ({ ...d, likes })); // server count is authoritative
    } catch {
      setDaily((d) => bump(d, !liked));
    }
  };

  if (error) {
    return (
      <div className="page">
        <div className="empty-state">
          <div className="big">🌫</div>
          O céu está nublado: {error}
        </div>
      </div>
    );
  }

  if (!daily) {
    return (
      <div className="page">
        <div className="empty-state">
          <div className="big loading-moon">☾</div>
          Lendo os astros de hoje...
        </div>
      </div>
    );
  }

  return (
    <div className="page hoje">
      <p className="hoje-greeting">
        {greeting()}, <b>{profile.name}</b> — o céu está gentil hoje ✨
      </p>

      <div className="hoje-layout">
        <div className="hoje-list-col">
          <HoroscopeCard daily={daily} onLike={onLike} matches={daily.matches} />
          <DailyReveal
            matches={daily.matches}
            selected={selected}
            onSelect={setSelected}
          />
        </div>

        <div className="hoje-sky-col">
          <ConstellationMap
            matches={daily.matches}
            selected={selected}
            onSelect={setSelected}
          />
          <Link to="/cadastro" className="quiz-cta">
            <span className="quiz-cta-icon" aria-hidden="true">🔮</span>
            <span>
              <b>Aprofunde seu amor astral</b>
              <small>Refine suas respostas para melhorar os matches</small>
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}

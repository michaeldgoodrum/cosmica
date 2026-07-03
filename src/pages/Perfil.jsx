import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { fetchMatchProfile, reportUser } from "../api";
import { MOTIVOS_DENUNCIA } from "../data/report.js";
import Avatar from "../components/Avatar.jsx";
import { signById } from "../utils/zodiac.js";
import { calcAge } from "../utils/format.js";
import { generoLabel, orientacaoLabel } from "../data/identity.js";
import "./Perfil.css";

// Public profile of a match.
export default function Perfil() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState();
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState(null);
  const [details, setDetails] = useState("");
  const [reportState, setReportState] = useState({ sent: false, error: null });

  const submitReport = async () => {
    try {
      await reportUser(id, reason, details);
      setReportState({ sent: true, error: null });
    } catch (err) {
      setReportState({ sent: false, error: err.message });
    }
  };

  useEffect(() => {
    let alive = true;
    fetchMatchProfile(id).then((d) => alive && setData(d));
    return () => {
      alive = false;
    };
  }, [id]);

  if (data === undefined) {
    return (
      <div className="page">
        <div className="empty-state">
          <div className="big loading-moon">☾</div>
          Buscando nas estrelas...
        </div>
      </div>
    );
  }

  if (data === null) {
    return (
      <div className="page">
        <div className="empty-state">
          <div className="big">🌑</div>
          Perfil não encontrado.
          <p><Link to="/">Voltar ao início</Link></p>
        </div>
      </div>
    );
  }

  const { user, score, distanceKm, photos, orientations = [] } = data;
  const sign = signById(user.sign);

  return (
    <div className="page page-narrow perfil">
      <div className="card perfil-card">
        <Avatar user={user} size={110} showSign />
        <h1>
          {user.name}
          {user.birthDate && <span className="perfil-age">, {calcAge(user.birthDate)}</span>}
        </h1>
        <div className="perfil-sign">
          {sign?.symbol} {sign?.nome} · elemento {sign?.element}
        </div>
        {(user.gender || orientations.length > 0) && (
          <div className="perfil-chips">
            {user.gender && <span className="chip">{generoLabel(user.gender)}</span>}
            {orientations.map((o) => (
              <span key={o} className="chip">{orientacaoLabel(o)}</span>
            ))}
          </div>
        )}
        {user.city && <div className="perfil-city">📍 {user.city}</div>}
        {distanceKm != null && (
          <div className="perfil-city">📏 a ~{distanceKm} km de você</div>
        )}

        {score != null && (
          <div className="perfil-score">
            <div className="perfil-score-value">{score}%</div>
            <div className="perfil-score-label">em sintonia com você</div>
          </div>
        )}

        {user.bio && <p className="perfil-bio">“{user.bio}”</p>}

        {photos?.total > 0 &&
          (photos.unlocked ? (
            <div className="perfil-fotos">
              {photos.items.map((p, i) => (
                <img key={i} src={p} alt={`Foto de ${user.name}`} />
              ))}
            </div>
          ) : (
            <div className="perfil-fotos-lock">
              <b>
                🔒 {user.name} tem {photos.total}{" "}
                {photos.total === 1 ? "foto guardada" : "fotos guardadas"}
              </b>
              Elas se revelam quando vocês dois enviarem {photos.needed}{" "}
              mensagens cada.
              <span>
                você {photos.mineSent}/{photos.needed} · {user.name}{" "}
                {photos.theirsSent}/{photos.needed}
              </span>
            </div>
          ))}

        <button
          className="btn btn-solid perfil-msg"
          onClick={() => navigate(`/mensagens/${user.id}`)}
        >
          💬 Enviar mensagem
        </button>
      </div>

      <button className="perfil-report" onClick={() => setReporting(true)}>
        🚩 Denunciar {user.name}
      </button>

      {reporting && (
        <div
          className="report-overlay"
          role="dialog"
          aria-label={`Denunciar ${user.name}`}
          onClick={() => setReporting(false)}
        >
          <div className="report-modal card" onClick={(e) => e.stopPropagation()}>
            {reportState.sent ? (
              <>
                <h3>Denúncia enviada 💜</h3>
                <p className="report-sub">
                  Obrigado por cuidar da comunidade. Nossa equipe vai analisar.
                </p>
                <button className="btn btn-solid" onClick={() => setReporting(false)}>
                  Fechar
                </button>
              </>
            ) : (
              <>
                <h3>Por que você está denunciando {user.name}?</h3>
                <div className="report-reasons">
                  {MOTIVOS_DENUNCIA.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className={`pill-option${reason === m.id ? " selected" : ""}`}
                      onClick={() => setReason(m.id)}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={2}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Quer contar mais? (opcional)"
                />
                {reportState.error && (
                  <p className="report-error">⚠ {reportState.error}</p>
                )}
                <div className="report-actions">
                  <button className="btn btn-ghost" onClick={() => setReporting(false)}>
                    Cancelar
                  </button>
                  <button
                    className="btn btn-solid"
                    disabled={!reason}
                    onClick={submitReport}
                  >
                    Enviar denúncia
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

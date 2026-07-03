import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/context.js";
import { useProfile } from "../context/profile.js";
import Avatar from "../components/Avatar.jsx";
import { addPhoto, removePhoto } from "../api";
import { fileToDataUrl } from "../utils/image.js";
import { QUIZ_QUESTIONS } from "../data/quiz.js";
import {
  generoLabel,
  orientacaoLabel,
  MOSTRAR_ME,
} from "../data/identity.js";
import { signById } from "../utils/zodiac.js";
import { calcAge, formatDateLong } from "../utils/format.js";
import "./Perfil.css";
import "./MeuPerfil.css";

const MAX_PHOTOS = 3;

// The logged-in user's own profile, photos and questionnaire answers.
export default function MeuPerfil() {
  const { logout, user } = useAuth();
  const { profile, refreshProfile } = useProfile();
  const sign = signById(profile.sign);

  const fileRef = useRef(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState(null);
  const photos = profile.photos || [];

  const onPickPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPhotoBusy(true);
    setPhotoError(null);
    try {
      await addPhoto(await fileToDataUrl(file));
      await refreshProfile();
    } catch (err) {
      setPhotoError(err.message);
    } finally {
      setPhotoBusy(false);
    }
  };

  const onRemovePhoto = async (index) => {
    setPhotoError(null);
    try {
      await removePhoto(index);
      await refreshProfile();
    } catch (err) {
      setPhotoError(err.message);
    }
  };

  return (
    <div className="page page-narrow perfil">
      <div className="card perfil-card">
        <Avatar user={profile} size={110} showSign />
        <h1>
          {profile.name}
          <span className="perfil-age">, {calcAge(profile.birthDate)}</span>
        </h1>
        <div className="perfil-sign">
          {sign?.symbol} {sign?.nome} · nascido(a) em {formatDateLong(profile.birthDate)}
        </div>
        {(profile.gender || profile.orientations?.length > 0) && (
          <div className="perfil-chips">
            {profile.gender && (
              <span className="chip">{generoLabel(profile.gender)}</span>
            )}
            {(profile.orientations || []).map((o) => (
              <span key={o} className="chip">
                {orientacaoLabel(o)}
                {!profile.showOrientation && " 🔒"}
              </span>
            ))}
          </div>
        )}
        <div className="perfil-city">
          👀 Mostrar-me:{" "}
          {MOSTRAR_ME.find((s) => s.id === profile.showMe)?.label ?? "Todos"}
        </div>
        {profile.city && (
          <div className="perfil-city">
            📍 {profile.city}
            {profile.maxDistanceKm
              ? ` · matches até ${profile.maxDistanceKm} km`
              : " · sem limite de distância"}
          </div>
        )}
        {user?.email && <div className="perfil-city">✉️ {user.email}</div>}
        {profile.bio && <p className="perfil-bio">“{profile.bio}”</p>}

        <Link to="/cadastro" className="btn btn-solid perfil-msg">
          ✏️ Editar perfil e respostas
        </Link>
      </div>

      <div className="card meu-fotos">
        <h2>📸 Suas fotos</h2>
        <p className="meu-quiz-sub">
          Um match só vê suas fotos depois que vocês dois enviarem 50 mensagens
          cada — conexão antes de aparência.
        </p>
        <div className="fotos-grid">
          {photos.map((p, i) => (
            <div key={i} className="foto-slot">
              <img src={p} alt={`Sua foto ${i + 1}`} />
              <button
                type="button"
                onClick={() => onRemovePhoto(i)}
                aria-label={`Remover foto ${i + 1}`}
              >
                ✕
              </button>
            </div>
          ))}
          {photos.length < MAX_PHOTOS && (
            <button
              type="button"
              className="foto-add"
              onClick={() => fileRef.current?.click()}
              disabled={photoBusy}
              aria-label="Adicionar foto"
            >
              {photoBusy ? "☾" : "+"}
            </button>
          )}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={onPickPhoto}
        />
        {photoError && <p className="fotos-error">⚠ {photoError}</p>}
      </div>

      <div className="card meu-quiz">
        <h2>🔮 Suas respostas</h2>
        <p className="meu-quiz-sub">
          É com elas que as estrelas calculam sua sintonia com cada pessoa.
        </p>
        <ul>
          {QUIZ_QUESTIONS.map((q, i) => (
            <li key={q.id}>
              <span className="meu-quiz-q">{q.pergunta}</span>
              <span className="meu-quiz-a">
                {profile.quizAnswers?.[i] != null
                  ? q.opcoes[profile.quizAnswers[i]]
                  : "— sem resposta —"}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <button className="meu-logout" onClick={logout}>
        Sair da conta
      </button>
    </div>
  );
}

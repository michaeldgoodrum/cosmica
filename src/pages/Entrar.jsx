import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/context.js";
import "./Entrar.css";

export default function Entrar() {
  const { isLoading, isAuthenticated, login, mode } = useAuth();

  if (isLoading) return null;
  if (isAuthenticated) return <Navigate to="/" replace />;

  return (
    <div className="entrar">
      <div className="entrar-stars" aria-hidden="true">
        {"✦ ✧ · ✦ · ✧ ✦ · ✧".split(" ").map((s, i) => (
          <span key={i} style={{ animationDelay: `${i * 0.4}s` }}>{s}</span>
        ))}
      </div>

      <h1 className="wordmark entrar-brand">amor astral ☾</h1>
      <p className="entrar-tagline">Encontre alguém escrito nas estrelas</p>

      <ul className="entrar-features">
        <li>🌌 Todo dia, as estrelas revelam 5 pessoas em sintonia com você</li>
        <li>🔮 Seu mapa: aniversário + perguntas que guiam os matches</li>
        <li>💌 Curta seu horóscopo do dia e use-o para puxar assunto</li>
      </ul>

      <button className="btn btn-solid entrar-cta" onClick={login}>
        Entrar ✨
      </button>

      {mode === "auth0" ? (
        <p className="entrar-note">Login seguro via Auth0</p>
      ) : (
        <p className="entrar-note">
          Modo demonstração — configure o Auth0 no <code>.env</code> para login real
        </p>
      )}
    </div>
  );
}

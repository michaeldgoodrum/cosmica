import { Link } from "react-router-dom";
import { useAuth } from "../auth/context.js";
import { useProfile } from "../context/profile.js";
import Avatar from "../components/Avatar.jsx";
import { QUIZ_QUESTIONS } from "../data/quiz.js";
import { signById } from "../utils/zodiac.js";
import { calcAge, formatDateLong } from "../utils/format.js";
import "./Perfil.css";
import "./MeuPerfil.css";

// The logged-in user's own profile + their questionnaire answers.
export default function MeuPerfil() {
  const { logout, user } = useAuth();
  const { profile } = useProfile();
  const sign = signById(profile.sign);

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
        {profile.city && <div className="perfil-city">📍 {profile.city}</div>}
        {user?.email && <div className="perfil-city">✉️ {user.email}</div>}
        {profile.bio && <p className="perfil-bio">“{profile.bio}”</p>}

        <Link to="/cadastro" className="btn btn-solid perfil-msg">
          ✏️ Editar perfil e respostas
        </Link>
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

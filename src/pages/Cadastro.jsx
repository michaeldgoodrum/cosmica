import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth/context.js";
import { useProfile } from "../context/profile.js";
import { saveProfile } from "../api";
import { QUIZ_QUESTIONS, AVATARES } from "../data/quiz.js";
import {
  GENEROS,
  MOSTRAR_ME,
  ORIENTACOES,
  MAX_ORIENTACOES,
} from "../data/identity.js";
import { signFromDate, signById } from "../utils/zodiac.js";
import "./Cadastro.css";

// Onboarding: profile basics (name + birthday → sign) followed by the
// questionnaire that powers the matching. Also reused to edit answers later.
export default function Cadastro() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { profile, refreshProfile } = useProfile();

  const editing = Boolean(profile);
  const [step, setStep] = useState(0); // 0 = basics, 1..N = quiz
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const [form, setForm] = useState(() => ({
    name: profile?.name || (user?.name !== "Você" ? user?.name : "") || "",
    birthDate: profile?.birthDate || "",
    gender: profile?.gender || "",
    showMe: profile?.showMe || "todos",
    orientations: profile?.orientations || [],
    showOrientation: profile?.showOrientation ?? true,
    city: profile?.city || "",
    maxDistanceKm: profile?.maxDistanceKm ?? null,
    bio: profile?.bio || "",
    avatar: profile?.avatar || AVATARES[0],
    quizAnswers: profile?.quizAnswers || Array(QUIZ_QUESTIONS.length).fill(null),
  }));

  const totalSteps = QUIZ_QUESTIONS.length + 1;
  const sign = form.birthDate ? signById(signFromDate(form.birthDate)) : null;
  const basicsOk = form.name.trim() && form.birthDate && form.gender;

  const setField = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  const toggleOrientation = (id) =>
    setForm((f) => {
      const has = f.orientations.includes(id);
      if (!has && f.orientations.length >= MAX_ORIENTACOES) return f;
      return {
        ...f,
        orientations: has
          ? f.orientations.filter((o) => o !== id)
          : [...f.orientations, id],
      };
    });

  const answer = (idx) => {
    const quizAnswers = [...form.quizAnswers];
    quizAnswers[step - 1] = idx;
    setForm((f) => ({ ...f, quizAnswers }));
    if (step < QUIZ_QUESTIONS.length) {
      setStep(step + 1);
    } else {
      finish(quizAnswers);
    }
  };

  const finish = async (quizAnswers) => {
    setSaving(true);
    setError(null);
    try {
      await saveProfile({ ...form, quizAnswers });
      await refreshProfile();
      navigate("/");
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  if (saving) {
    return (
      <div className="cadastro-saving">
        <div className="loading-moon">☾</div>
        <p>Alinhando os astros...</p>
      </div>
    );
  }

  return (
    <div className="page page-narrow cadastro">
      <div className="cadastro-progress" aria-hidden="true">
        <div
          className="cadastro-progress-fill"
          style={{ width: `${((step + 1) / totalSteps) * 100}%` }}
        />
      </div>

      {step === 0 ? (
        <div className="card cadastro-card">
          <h2>{editing ? "Editar seu perfil" : "Quem é você sob as estrelas?"}</h2>

          <label className="field">
            <span>Seu nome</span>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setField("name", e.target.value)}
              placeholder="Como quer ser chamado(a)?"
            />
          </label>

          <label className="field">
            <span>Data de nascimento</span>
            <input
              type="date"
              value={form.birthDate}
              onChange={(e) => setField("birthDate", e.target.value)}
            />
          </label>

          {sign && (
            <div className="cadastro-sign">
              {sign.symbol} Você é de <b>{sign.nome}</b> — elemento {sign.element}
            </div>
          )}

          <div className="field">
            <span className="field-label">Gênero</span>
            <div className="pill-options">
              {GENEROS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className={`pill-option${form.gender === g.id ? " selected" : ""}`}
                  onClick={() => setField("gender", g.id)}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span className="field-label">Mostrar-me</span>
            <div className="pill-options">
              {MOSTRAR_ME.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`pill-option${form.showMe === s.id ? " selected" : ""}`}
                  onClick={() => setField("showMe", s.id)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span className="field-label">
              Orientação sexual (até {MAX_ORIENTACOES})
            </span>
            <div className="pill-options">
              {ORIENTACOES.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  className={`pill-option${
                    form.orientations.includes(o.id) ? " selected" : ""
                  }`}
                  onClick={() => toggleOrientation(o.id)}
                >
                  {o.label}
                </button>
              ))}
            </div>
            <label className="check-row">
              <input
                type="checkbox"
                checked={form.showOrientation}
                onChange={(e) => setField("showOrientation", e.target.checked)}
              />
              Mostrar minha orientação no perfil
            </label>
          </div>

          <label className="field">
            <span>Cidade</span>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setField("city", e.target.value)}
              placeholder="São Paulo, SP"
            />
          </label>

          <label className="field">
            <span>Distância máxima dos matches</span>
            <select
              value={form.maxDistanceKm ?? ""}
              onChange={(e) =>
                setField(
                  "maxDistanceKm",
                  e.target.value ? Number(e.target.value) : null
                )
              }
            >
              <option value="">Sem limite — o universo todo ✨</option>
              <option value="50">Até 50 km</option>
              <option value="100">Até 100 km</option>
              <option value="300">Até 300 km</option>
              <option value="1000">Até 1000 km</option>
            </select>
          </label>

          <label className="field">
            <span>Bio</span>
            <textarea
              rows={3}
              value={form.bio}
              onChange={(e) => setField("bio", e.target.value)}
              placeholder="Conte algo que as estrelas ainda não sabem sobre você..."
            />
          </label>

          <div className="field">
            <span className="field-label">Seu símbolo</span>
            <div className="avatar-grid">
              {AVATARES.map((a) => (
                <button
                  key={a}
                  type="button"
                  className={`avatar-option${form.avatar === a ? " selected" : ""}`}
                  onClick={() => setField("avatar", a)}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>

          <button
            className="btn btn-solid cadastro-next"
            disabled={!basicsOk}
            onClick={() => setStep(1)}
          >
            Começar as perguntas 🔮
          </button>
        </div>
      ) : (
        <div className="card cadastro-card">
          <div className="quiz-count">
            Pergunta {step} de {QUIZ_QUESTIONS.length}
          </div>
          <h2>{QUIZ_QUESTIONS[step - 1].pergunta}</h2>

          <div className="quiz-options">
            {QUIZ_QUESTIONS[step - 1].opcoes.map((opcao, idx) => (
              <button
                key={opcao}
                className={`quiz-option${
                  form.quizAnswers[step - 1] === idx ? " selected" : ""
                }`}
                onClick={() => answer(idx)}
              >
                {opcao}
              </button>
            ))}
          </div>

          <button className="quiz-back" onClick={() => setStep(step - 1)}>
            ← Voltar
          </button>
        </div>
      )}

      {error && <p className="cadastro-error">⚠ {error}</p>}
    </div>
  );
}

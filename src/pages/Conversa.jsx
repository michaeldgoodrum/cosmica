import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { fetchThread, sendMessage } from "../api";
import Avatar from "../components/Avatar.jsx";
import { signById } from "../utils/zodiac.js";
import { formatTime } from "../utils/format.js";
import "./Conversa.css";

// A conversation thread. Arriving with location.state.opener (from the
// horoscope card) prefills the input with the day's horoscope.
export default function Conversa() {
  const { id } = useParams();
  const location = useLocation();
  const [thread, setThread] = useState();
  const [text, setText] = useState(location.state?.opener || "");
  const [isOpener, setIsOpener] = useState(Boolean(location.state?.opener));
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const endRef = useRef(null);

  useEffect(() => {
    let alive = true;
    fetchThread(id).then((t) => alive && setThread(t));
    return () => {
      alive = false;
    };
  }, [id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [thread?.messages?.length]);

  const send = async (e) => {
    e.preventDefault();
    const value = text.trim();
    if (!value || sending) return;
    setSending(true);
    setError(null);
    try {
      const msg = await sendMessage(id, value, isOpener);
      setThread((t) => ({ ...t, messages: [...t.messages, { id: `local-${Date.now()}`, ...msg }] }));
      setText("");
      setIsOpener(false);
    } catch (err) {
      setError(err.message); // e.g. the conversation cap
    } finally {
      setSending(false);
    }
  };

  if (thread === undefined) {
    return (
      <div className="page">
        <div className="empty-state">
          <div className="big loading-moon">☾</div>
          Abrindo a conversa...
        </div>
      </div>
    );
  }

  if (thread === null) {
    return (
      <div className="page">
        <div className="empty-state">
          <div className="big">🌑</div>
          Conversa não encontrada.
          <p><Link to="/mensagens">Voltar às mensagens</Link></p>
        </div>
      </div>
    );
  }

  const sign = signById(thread.user.sign);

  return (
    <div className="page page-narrow conversa">
      <div className="conversa-header card">
        <Link to="/mensagens" className="conversa-back" aria-label="Voltar">←</Link>
        <Avatar user={thread.user} size={44} showSign />
        <div>
          <b>{thread.user.name}</b>
          <span className="conversa-sign">{sign?.nome}</span>
        </div>
        <Link to={`/match/${thread.user.id}`} className="conversa-profile">
          ver perfil
        </Link>
      </div>

      <div className="conversa-thread">
        {thread.messages.length === 0 && (
          <div className="empty-state">
            <div className="big">🌠</div>
            Comece a conversa — ou volte ao início e use o horóscopo de hoje
            para puxar assunto.
          </div>
        )}
        {thread.messages.map((m, i) => (
          <div key={m.id ?? i} className={`bubble${m.fromMe ? " mine" : ""}`}>
            {m.isOpener && (
              <span className="bubble-opener">🔮 horóscopo do dia</span>
            )}
            <p>{m.text}</p>
            <span className="bubble-time">{formatTime(m.at)}</span>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <form className="conversa-input" onSubmit={send}>
        {error && <p className="conversa-error">⚠ {error}</p>}
        {isOpener && (
          <div className="conversa-opener-tag">
            🔮 enviando o horóscopo de hoje
            <button type="button" onClick={() => setIsOpener(false)} aria-label="Remover marcação">✕</button>
          </div>
        )}
        <div className="conversa-input-row">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Escreva sua mensagem..."
          />
          <button className="btn btn-solid" disabled={!text.trim() || sending}>
            Enviar
          </button>
        </div>
      </form>
    </div>
  );
}

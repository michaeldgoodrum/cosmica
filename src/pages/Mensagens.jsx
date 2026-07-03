import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchConversations } from "../api";
import Avatar from "../components/Avatar.jsx";
import { formatTime } from "../utils/format.js";
import "./Mensagens.css";

export default function Mensagens() {
  const [data, setData] = useState(null);

  useEffect(() => {
    let alive = true;
    fetchConversations().then((d) => alive && setData(d));
    return () => {
      alive = false;
    };
  }, []);

  const convos = data?.conversations;
  const full = data && convos.length >= data.max;

  return (
    <div className="page page-narrow mensagens">
      <h1 className="mensagens-title">
        💬 Mensagens
        {data && (
          <span className={`mensagens-slots${full ? " full" : ""}`}>
            {convos.length}/{data.max}
          </span>
        )}
      </h1>
      {full && (
        <p className="mensagens-full">
          Todas as {data.max} vagas de conversa estão ocupadas — as estrelas
          pedem foco ✨
        </p>
      )}

      {data === null ? (
        <div className="empty-state">
          <div className="big loading-moon">☾</div>
          Abrindo suas conversas...
        </div>
      ) : convos.length === 0 ? (
        <div className="empty-state">
          <div className="big">💫</div>
          Nenhuma conversa ainda. Curta seu horóscopo de hoje e use-o para
          puxar assunto com um match!
          <p><Link to="/">Ver leituras de hoje →</Link></p>
        </div>
      ) : (
        <div className="card convo-list">
          {convos.map(({ user, last }) => (
            <Link key={user.id} to={`/mensagens/${user.id}`} className="convo-row">
              <Avatar user={user} size={50} showSign />
              <div className="convo-info">
                <b>{user.name}</b>
                <span className="convo-preview">
                  {last.fromMe && "Você: "}
                  {last.isOpener && "🔮 "}
                  {last.text}
                </span>
              </div>
              <span className="convo-time">{formatTime(last.at)}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

import { signById } from "../utils/zodiac.js";
import "./Avatar.css";

// Emoji "photo" with an optional zodiac symbol badge.
export default function Avatar({ user, size = 48, showSign = false }) {
  const sign = signById(user.sign);
  return (
    <div
      className="avatar"
      style={{ width: size, height: size, fontSize: size * 0.46 }}
    >
      <span aria-hidden="true">{user.avatar || "🌟"}</span>
      {showSign && sign && (
        <span className="avatar-sign" title={sign.nome}>
          {sign.symbol}
        </span>
      )}
    </div>
  );
}

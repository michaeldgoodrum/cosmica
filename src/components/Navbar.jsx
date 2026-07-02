import { NavLink } from "react-router-dom";
import { useAuth } from "../auth/context.js";
import "./Navbar.css";

const links = [
  { to: "/", label: "Hoje", icon: "✨" },
  { to: "/mensagens", label: "Mensagens", icon: "💬" },
  { to: "/perfil", label: "Perfil", icon: "👤" },
];

export default function Navbar() {
  const { logout } = useAuth();

  return (
    <>
      {/* Desktop top bar */}
      <header className="navbar">
        <NavLink to="/" className="navbar-brand wordmark">
          amor astral ☾
        </NavLink>
        <nav className="navbar-links">
          {links.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                `navbar-link${isActive ? " active" : ""}`
              }
            >
              <span aria-hidden="true">{icon}</span> {label}
            </NavLink>
          ))}
          <button className="navbar-logout" onClick={logout}>
            Sair
          </button>
        </nav>
      </header>

      {/* Mobile bottom bar */}
      <nav className="bottombar" aria-label="Navegação">
        {links.map(({ to, label, icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              `bottombar-link${isActive ? " active" : ""}`
            }
            aria-label={label}
          >
            <span className="bottombar-icon" aria-hidden="true">{icon}</span>
            <span className="bottombar-label">{label}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );
}

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";
import AuthProvider from "./auth/AuthProvider.jsx";
import { useAuth } from "./auth/context.js";
import { ProfileContext } from "./context/profile.js";
import { fetchMe } from "./api";
import Navbar from "./components/Navbar";
import Entrar from "./pages/Entrar";
import Cadastro from "./pages/Cadastro";
import Hoje from "./pages/Hoje";
import Perfil from "./pages/Perfil";
import MeuPerfil from "./pages/MeuPerfil";
import Mensagens from "./pages/Mensagens";
import Conversa from "./pages/Conversa";
import "./App.css";

const LoadingScreen = ({ label = "Consultando as estrelas..." }) => (
  <div className="loading-screen">
    <div className="loading-moon">☾</div>
    <p>{label}</p>
  </div>
);

// Blocks everything behind login.
function RequireAuth() {
  const { isLoading, isAuthenticated } = useAuth();
  if (isLoading) return <LoadingScreen label="Abrindo o portal astral..." />;
  if (!isAuthenticated) return <Navigate to="/entrar" replace />;
  return <Outlet />;
}

// Frozen by moderation: the only thing left to do here is log out.
function ContaSuspensa() {
  const { logout } = useAuth();
  return (
    <div className="not-found">
      <h1>❄️</h1>
      <p>
        Sua conta está temporariamente suspensa enquanto nossa equipe faz uma
        revisão. Você será avisado(a) quando ela terminar.
      </p>
      <button className="btn btn-ghost" onClick={logout}>
        Sair da conta
      </button>
    </div>
  );
}

// Loads the profile once authenticated; sends new users to onboarding.
function ProfileGate() {
  const location = useLocation();
  const [state, setState] = useState({ loading: true, profile: null });

  const refreshProfile = useCallback(async () => {
    const profile = await fetchMe().catch(() => null);
    setState({ loading: false, profile });
    return profile;
  }, []);

  useEffect(() => {
    let alive = true;
    fetchMe()
      .catch(() => null)
      .then((profile) => {
        if (alive) setState({ loading: false, profile });
      });
    return () => {
      alive = false;
    };
  }, []);

  const value = useMemo(
    () => ({ profile: state.profile, refreshProfile }),
    [state.profile, refreshProfile]
  );

  if (state.loading) return <LoadingScreen />;
  if (state.profile?.frozen) return <ContaSuspensa />;

  const onboarding = location.pathname === "/cadastro";
  if (!state.profile && !onboarding) return <Navigate to="/cadastro" replace />;

  return (
    <ProfileContext.Provider value={value}>
      <Navbar />
      <Outlet />
    </ProfileContext.Provider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/entrar" element={<Entrar />} />
          <Route element={<RequireAuth />}>
            <Route element={<ProfileGate />}>
              <Route path="/" element={<Hoje />} />
              <Route path="/cadastro" element={<Cadastro />} />
              <Route path="/match/:id" element={<Perfil />} />
              <Route path="/perfil" element={<MeuPerfil />} />
              <Route path="/mensagens" element={<Mensagens />} />
              <Route path="/mensagens/:id" element={<Conversa />} />
            </Route>
          </Route>
          <Route
            path="*"
            element={
              <div className="not-found">
                <h1>404</h1>
                <p>Esta constelação não existe.</p>
                <a href="/">Voltar ao início</a>
              </div>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

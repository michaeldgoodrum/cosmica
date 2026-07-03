// Authentication — Auth0 when configured, demo login otherwise.
//
// With VITE_AUTH0_DOMAIN + VITE_AUTH0_CLIENT_ID set, login goes through the
// Auth0 Universal Login (redirect flow) and API calls carry a bearer token.
// Without them (e.g. local dev without an Auth0 tenant), a zero-setup "demo"
// login keeps the whole app usable — same pattern as the api layer's
// placeholder-data fallback.

import { useMemo, useState, useCallback } from "react";
import { Auth0Provider, useAuth0 } from "@auth0/auth0-react";
import { AuthContext } from "./context.js";
import { setAuth } from "../api/index.js";

const DOMAIN = import.meta.env.VITE_AUTH0_DOMAIN;
const CLIENT_ID = import.meta.env.VITE_AUTH0_CLIENT_ID;
const AUDIENCE = import.meta.env.VITE_AUTH0_AUDIENCE;

// ── Auth0 mode ───────────────────────────────────────────────────────────────

function Auth0Bridge({ children }) {
  const {
    isLoading,
    isAuthenticated,
    user,
    loginWithRedirect,
    logout,
    getAccessTokenSilently,
  } = useAuth0();

  // Registered during render, not in an effect: children's mount effects run
  // before a parent's, so an effect here loses the race and the app's first
  // fetch goes out unauthenticated (prod-only — StrictMode's second effect
  // pass masks it in dev).
  useMemo(() => {
    setAuth({
      getToken: isAuthenticated ? () => getAccessTokenSilently() : null,
      sub: user?.sub || null,
    });
  }, [isAuthenticated, user, getAccessTokenSilently]);

  const value = useMemo(
    () => ({
      mode: "auth0",
      isLoading,
      isAuthenticated,
      user: user ? { sub: user.sub, name: user.name, email: user.email } : null,
      login: () => loginWithRedirect(),
      logout: () =>
        logout({ logoutParams: { returnTo: window.location.origin } }),
    }),
    [isLoading, isAuthenticated, user, loginWithRedirect, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ── Demo mode (no Auth0 configured) ─────────────────────────────────────────

const DEMO_KEY = "aa_demo_auth";
const DEMO_USER = { sub: "demo|local", name: "Você", email: "voce@demo.local" };

function DemoAuthProvider({ children }) {
  const [loggedIn, setLoggedIn] = useState(
    () => localStorage.getItem(DEMO_KEY) === "1"
  );

  // During render, before children mount — see the note in Auth0Bridge.
  useMemo(() => {
    setAuth({ getToken: null, sub: loggedIn ? DEMO_USER.sub : null });
  }, [loggedIn]);

  const login = useCallback(() => {
    localStorage.setItem(DEMO_KEY, "1");
    setLoggedIn(true);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(DEMO_KEY);
    setLoggedIn(false);
  }, []);

  const value = useMemo(
    () => ({
      mode: "demo",
      isLoading: false,
      isAuthenticated: loggedIn,
      user: loggedIn ? DEMO_USER : null,
      login,
      logout,
    }),
    [loggedIn, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ── Entry point ──────────────────────────────────────────────────────────────

export default function AuthProvider({ children }) {
  if (DOMAIN && CLIENT_ID) {
    return (
      <Auth0Provider
        domain={DOMAIN}
        clientId={CLIENT_ID}
        authorizationParams={{
          redirect_uri: window.location.origin,
          ...(AUDIENCE ? { audience: AUDIENCE } : {}),
        }}
        cacheLocation="localstorage"
      >
        <Auth0Bridge>{children}</Auth0Bridge>
      </Auth0Provider>
    );
  }
  return <DemoAuthProvider>{children}</DemoAuthProvider>;
}

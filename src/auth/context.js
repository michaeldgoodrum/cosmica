import { createContext, useContext } from "react";

// Filled by <AuthProvider>: { isLoading, isAuthenticated, user, login,
// logout, mode } where mode is "auth0" or "demo".
export const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

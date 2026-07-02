import { createContext, useContext } from "react";

// Filled by <ProfileGate>: { profile, refreshProfile }
export const ProfileContext = createContext(null);

export const useProfile = () => useContext(ProfileContext);

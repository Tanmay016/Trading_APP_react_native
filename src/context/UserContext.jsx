// src/context/UserContext.jsx
// ─────────────────────────────────────────────────────────────────────────────
// Global user state. Wrap your app with <UserProvider> and call
// useUser() in any screen to get/set the logged-in user's name.
// ─────────────────────────────────────────────────────────────────────────────

import React, { createContext, useContext, useState } from 'react';

const UserContext = createContext(null);

export function UserProvider({ children }) {
  const [user, setUser] = useState(null);
  // user shape: { name: string, email: string } | null

  const login  = (userData) => setUser(userData);
  const logout  = ()         => setUser(null);

  return (
    <UserContext.Provider value={{ user, login, logout }}>
      {children}
    </UserContext.Provider>
  );
}

// Call this hook in ANY screen to access user data
export function useUser() {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error('useUser must be used inside <UserProvider>');
  return ctx;
}
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { SIGNED_OUT } from "../services/api";
import authService from "../services/authService";
import tokens from "../services/tokens";
import { errorMessage } from "../lib/errors";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(tokens.access));
  // Set when a saved session could not be checked, e.g. while offline.
  const [error, setError] = useState(null);

  const restoreSession = useCallback(async () => {
    if (!tokens.access) return;
    setLoading(true);
    setError(null);
    try {
      setUser(await authService.getMe());
    } catch (err) {
      // An invalid session was already cleared by the API client. Anything
      // else is temporary, so the user stays signed in and can retry.
      if (tokens.access) setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    tokens.clear();
    setUser(null);
    setError(null);
  }, []);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  useEffect(() => {
    window.addEventListener(SIGNED_OUT, logout);
    return () => window.removeEventListener(SIGNED_OUT, logout);
  }, [logout]);

  const login = useCallback(async (email, password) => {
    tokens.save(await authService.login({ email, password }));
    setUser(await authService.getMe());
    setError(null);
  }, []);

  const register = useCallback(
    async (username, email, password) => {
      await authService.register({ username, email, password });
      await login(email, password);
    },
    [login],
  );

  const changePassword = useCallback(async (current_password, new_password) => {
    // The old tokens stop working, so the new ones replace them here.
    tokens.save(await authService.changePassword({ current_password, new_password }));
  }, []);

  const deleteAccount = useCallback(
    async (password) => {
      await authService.deleteAccount(password);
      logout();
    },
    [logout],
  );

  const value = useMemo(
    () => ({
      user,
      loading,
      error,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      changePassword,
      deleteAccount,
      retry: restoreSession,
    }),
    [user, loading, error, login, register, logout, changePassword, deleteAccount, restoreSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
}

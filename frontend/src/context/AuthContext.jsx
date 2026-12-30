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

  // Every way in ends here. The server answers with tokens, or with a
  // challenge (returned to the page) when it emailed a code first.
  const enter = useCallback(async (answer) => {
    if (answer.challenge_id) return answer;
    tokens.save(answer);
    setUser(await authService.getMe());
    setError(null);
    return null;
  }, []);

  const login = useCallback(
    async (email, password) => enter(await authService.login({ email, password })),
    [enter],
  );
  const register = useCallback(async (data) => enter(await authService.register(data)), [enter]);
  const signInWithGoogle = useCallback(
    async (credential) => enter(await authService.google(credential)),
    [enter],
  );
  const verifyCode = useCallback(
    async (data) => enter(await authService.verifyCode(data)),
    [enter],
  );

  const changePassword = useCallback(async (current_password, new_password) => {
    // The old tokens stop working, so the new ones replace them here.
    tokens.save(await authService.changePassword({ current_password, new_password }));
  }, []);

  const deleteAccount = useCallback(
    async (proof) => {
      await authService.deleteAccount(proof);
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
      signInWithGoogle,
      verifyCode,
      logout,
      changePassword,
      deleteAccount,
      retry: restoreSession,
    }),
    [user, loading, error, login, register, signInWithGoogle, verifyCode, logout, changePassword, deleteAccount, restoreSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
}

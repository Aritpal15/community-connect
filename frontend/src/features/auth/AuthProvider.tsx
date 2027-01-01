"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ApiError, apiFetch } from "@/lib/api-client";
import type { User } from "@/lib/types";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  authError: string | null;
  setUser: (user: User | null) => void;
  refreshUser: () => Promise<User | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const userRef = useRef<User | null>(null);
  const epochRef = useRef(0);
  const activeFetchRef = useRef<AbortController | null>(null);

  const commitUser = useCallback((nextUser: User | null) => {
    userRef.current = nextUser;
    setUserState(nextUser);
  }, []);

  const setUser = useCallback(
    (nextUser: User | null) => {
      epochRef.current += 1;
      activeFetchRef.current?.abort();
      activeFetchRef.current = null;
      setAuthError(null);
      setLoading(false);
      commitUser(nextUser);
    },
    [commitUser]
  );

  const refreshUser = useCallback(async (): Promise<User | null> => {
    const requestEpoch = (epochRef.current += 1);
    activeFetchRef.current?.abort();
    const controller = new AbortController();
    activeFetchRef.current = controller;

    try {
      const me = await apiFetch<User>("/api/auth/me", {
        method: "GET",
        cache: "no-store",
        signal: controller.signal,
      });
      if (epochRef.current !== requestEpoch) {
        return userRef.current;
      }
      setAuthError(null);
      commitUser(me);
      return me;
    } catch (error) {
      if (isAbortError(error) || epochRef.current !== requestEpoch) {
        return userRef.current;
      }
      if (error instanceof ApiError && error.status === 401) {
        setAuthError(null);
        commitUser(null);
        return null;
      }
      setAuthError(
        error instanceof ApiError
          ? error.detail
          : "Could not reach the server to verify your session."
      );
      return userRef.current;
    } finally {
      if (activeFetchRef.current === controller) {
        activeFetchRef.current = null;
      }
    }
  }, [commitUser]);

  useEffect(() => {
    const requestEpoch = (epochRef.current += 1);
    const controller = new AbortController();
    activeFetchRef.current = controller;

    (async () => {
      try {
        const me = await apiFetch<User>("/api/auth/me", {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        });
        if (epochRef.current === requestEpoch) {
          setAuthError(null);
          commitUser(me);
        }
      } catch (error) {
        if (isAbortError(error) || epochRef.current !== requestEpoch) {
          return;
        }
        if (error instanceof ApiError && error.status === 401) {
          setAuthError(null);
          commitUser(null);
        } else {
          setAuthError(
            error instanceof ApiError
              ? error.detail
              : "Could not reach the server to verify your session."
          );
        }
      } finally {
        if (activeFetchRef.current === controller) {
          activeFetchRef.current = null;
        }
        if (epochRef.current === requestEpoch) {
          setLoading(false);
        }
      }
    })();

    return () => {
      controller.abort();
    };
  }, [commitUser]);

  const logout = useCallback(async () => {
    epochRef.current += 1;
    activeFetchRef.current?.abort();
    activeFetchRef.current = null;
    try {
      await apiFetch<{ message: string }>("/api/auth/logout", {
        method: "POST",
      });
    } catch {
      // Clear local session state even if network or expired token fails logout
    } finally {
      setAuthError(null);
      setLoading(false);
      commitUser(null);
    }
  }, [commitUser]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      authError,
      setUser,
      refreshUser,
      logout,
    }),
    [user, loading, authError, setUser, refreshUser, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}

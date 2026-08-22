import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, tokenStore } from "@/api/client";

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: "creator" | "admin";
  organizations: Array<{
    id: string;
    name: string;
    slug: string;
    role: "owner" | "admin" | "editor" | "viewer";
  }>;
}

interface AuthResponse {
  user: User;
  access: string;
  refresh: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  register: (email: string, password: string, fullName?: string) => Promise<boolean>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

const persistSession = (payload: AuthResponse) => {
  tokenStore.set(payload.access, payload.refresh);
  localStorage.setItem("vtb_user", JSON.stringify(payload.user));
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  const refreshUser = useCallback(async () => {
    const current = await apiRequest<User>("/auth/me/", { auth: true });
    setUser(current);
    localStorage.setItem("vtb_user", JSON.stringify(current));
  }, []);

  useEffect(() => {
    const hydrate = async () => {
      const storedUser = localStorage.getItem("vtb_user");
      if (storedUser && tokenStore.getAccess()) {
        try {
          setUser(JSON.parse(storedUser));
          await refreshUser();
        } catch {
          tokenStore.clear();
          setUser(null);
        }
      }
      setIsLoading(false);
    };

    hydrate();
    const onAuthLost = () => setUser(null);
    window.addEventListener("vtb-auth-lost", onAuthLost);
    return () => window.removeEventListener("vtb-auth-lost", onAuthLost);
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const payload = await apiRequest<AuthResponse>("/auth/login/", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      persistSession(payload);
      setUser(payload.user);
      toast({ title: "Signed in", description: "Your creator workspace is ready." });
      return true;
    } catch (error) {
      toast({
        title: "Sign in failed",
        description: error instanceof Error ? error.message : "Check your email and password.",
        variant: "destructive",
      });
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const register = useCallback(async (email: string, password: string, fullName = "") => {
    setIsLoading(true);
    try {
      const payload = await apiRequest<AuthResponse>("/auth/register/", {
        method: "POST",
        body: JSON.stringify({ email, password, full_name: fullName }),
      });
      persistSession(payload);
      setUser(payload.user);
      toast({ title: "Account created", description: "You can start building tours now." });
      return true;
    } catch (error) {
      toast({
        title: "Registration failed",
        description: error instanceof Error ? error.message : "Please review the form and try again.",
        variant: "destructive",
      });
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  const logout = useCallback(async () => {
    const refresh = tokenStore.getRefresh();
    try {
      if (refresh) {
        await apiRequest<void>("/auth/logout/", {
          auth: true,
          method: "POST",
          body: JSON.stringify({ refresh }),
        });
      }
    } catch {
      // Local cleanup still gives the user a consistent logout experience.
    } finally {
      tokenStore.clear();
      setUser(null);
      toast({ title: "Signed out", description: "Your creator session has ended." });
    }
  }, [toast]);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: !!user,
      isLoading,
      login,
      register,
      logout,
      refreshUser,
    }),
    [isLoading, login, logout, refreshUser, register, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthProvider;

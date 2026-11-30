import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useState, type ReactNode } from "react";

import { api } from "../lib/api";
import { clearToken, getToken, setToken } from "../lib/token";
import type { LoginInput, RegisterInput, TokenResponse, User } from "../lib/types";
import { AuthContext } from "./AuthContext";

async function fetchCurrentUser(): Promise<User | null> {
  try {
    const { data } = await api.get<User>("/auth/me");
    return data;
  } catch (error) {
    // An expired or invalid token means the user is signed out.
    if (isAxiosError(error) && error.response?.status === 401) {
      clearToken();
      return null;
    }
    throw error;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setTokenState] = useState<string | null>(() => getToken());

  const meQuery = useQuery({
    queryKey: ["me", token],
    queryFn: fetchCurrentUser,
    enabled: token !== null,
    retry: false,
    staleTime: Infinity,
  });

  function startSession(session: TokenResponse) {
    setToken(session.access_token);
    queryClient.setQueryData(["me", session.access_token], session.user);
    setTokenState(session.access_token);
  }

  async function login(input: LoginInput) {
    const { data } = await api.post<TokenResponse>("/auth/login", input);
    startSession(data);
  }

  async function register(input: RegisterInput) {
    const { data } = await api.post<TokenResponse>("/auth/register", input);
    startSession(data);
  }

  function logout() {
    clearToken();
    setTokenState(null);
    queryClient.removeQueries({ queryKey: ["me"] });
    queryClient.removeQueries({ queryKey: ["favorites"] });
    queryClient.removeQueries({ queryKey: ["alerts"] });
    queryClient.removeQueries({ queryKey: ["notifications"] });
    queryClient.removeQueries({ queryKey: ["admin"] });
  }

  const value = {
    user: meQuery.data ?? null,
    isLoading: token !== null && meQuery.isPending,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

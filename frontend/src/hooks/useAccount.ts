import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";

import { api } from "../lib/api";
import type {
  AccountDeleteInput,
  PasswordChangeInput,
  ProfileUpdateInput,
  User,
} from "../lib/types";
import { useAuth } from "./useAuth";

export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (changes: ProfileUpdateInput) => {
      const { data } = await api.patch<User>("/auth/me", changes);
      return data;
    },
    onSuccess: (user) => {
      // Update the cached user so the navbar and pages show the new data at once.
      queryClient.setQueriesData<User>({ queryKey: ["me"] }, user);
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: async (input: PasswordChangeInput) => {
      await api.post("/auth/me/password", input);
    },
  });
}

export function useDeleteAccount() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: async (input: AccountDeleteInput) => {
      await api.delete("/auth/me", { data: input });
    },
    onSuccess: async () => {
      // Leave the protected page before signing out, otherwise RequireAuth
      // sees no user and sends us to the login page instead of home.
      await navigate("/", { replace: true, flushSync: true });
      logout();
    },
  });
}

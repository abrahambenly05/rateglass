import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../lib/api";
import type { AppNotification, ReadAllResult, UnreadCount } from "../lib/types"; 
import { useAuth } from "./useAuth";

const NOTIFICATIONS_KEY = ["notifications"];

export function useNotifications() {
  const { user } = useAuth();

  return useQuery({
    queryKey: [...NOTIFICATIONS_KEY, "list", user?.id],
    queryFn: async () => (await api.get<AppNotification[]>("/notifications")).data,
    enabled: user !== null,
  });
}

export function useUnreadCount() {
  const { user } = useAuth();

  return useQuery({
    queryKey: [...NOTIFICATIONS_KEY, "unread", user?.id],
    queryFn: async () => (await api.get<UnreadCount>("/notifications/unread-count")).data,
    enabled: user !== null,
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  });
}

function useRefreshNotifications() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }); 
}

export function useMarkAsRead() {
  const refresh = useRefreshNotifications();

  return useMutation({
    mutationFn: async (id: number) =>
      (await api.post<AppNotification>(`/notifications/${id}/read`)).data,
    onSuccess: refresh,
  });
}

export function useMarkAllAsRead() {
  const refresh = useRefreshNotifications();

  return useMutation({
    mutationFn: async () => (await api.post<ReadAllResult>("/notifications/read-all")).data,
    onSuccess: refresh,
  });
}
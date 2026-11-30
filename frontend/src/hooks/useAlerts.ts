import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../lib/api";
import type { AlertChanges, AlertInput, RateAlert } from "../lib/types";
import { useAuth } from "./useAuth";

const ALERTS_KEY = ["alerts"];
const NOTIFICATIONS_KEY = ["notifications"];

export function useAlerts() {
  const { user } = useAuth();

  return useQuery({
    queryKey: [...ALERTS_KEY, user?.id],
    queryFn: async () => (await api.get<RateAlert[]>("/alerts")).data,
    enabled: user !== null,
  });
}

export function useRefreshAlerts() {
  const queryClient = useQueryClient();

  // Creating or changing an alert can also add a notification, so both lists are refreshed.
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ALERTS_KEY }),
      queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
    ]);
}

export function useCreateAlert() {
  const refresh = useRefreshAlerts();

  return useMutation({
    mutationFn: async (input: AlertInput) => (await api.post<RateAlert>("/alerts", input)).data,
    onSuccess: refresh,
  });
}

export function useUpdateAlert() {
  const refresh = useRefreshAlerts();

  return useMutation({
    mutationFn: async ({ id, changes }: { id: number; changes: AlertChanges }) =>
      (await api.patch<RateAlert>(`/alerts/${id}`, changes)).data,
    onSuccess: refresh,
  });
}

export function useDeleteAlert() {
  const refresh = useRefreshAlerts();

  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/alerts/${id}`);
    },
    onSuccess: refresh,
  });
}

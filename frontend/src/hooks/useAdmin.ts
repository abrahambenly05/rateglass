import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../lib/api";
import type { AdminCurrency, AdminOverview, SyncLog, SyncStarted } from "../lib/types";
import { useAuth } from "./useAuth";

const ADMIN_KEY = ["admin"];
const OVERVIEW_KEY = [...ADMIN_KEY, "overview"];
const SYNC_LOGS_KEY = [...ADMIN_KEY, "sync-logs"];
const CURRENCIES_KEY = [...ADMIN_KEY, "currencies"];

const SYNC_POLL_MS = 3000;
// Same as the backend: a "running" log older than this is a crashed sync.
const SYNC_TIMEOUT_MS = 15 * 60 * 1000;
// The server answers only after the sync finishes. A slow source can make that take more than
// 4 minutes, and Vercel stops the sync after 5, so there is no reason to give up earlier.
const SYNC_REQUEST_TIMEOUT_MS = 5 * 60 * 1000;

function isActiveSync(log: SyncLog): boolean {
  return log.status === "running" && Date.now() - Date.parse(log.started_at) < SYNC_TIMEOUT_MS;
}

function useIsAdmin(): boolean {
  const { user } = useAuth();
  return user?.is_admin === true;
}

export function useAdminOverview() {
  const isAdmin = useIsAdmin();

  return useQuery({
    queryKey: OVERVIEW_KEY,
    queryFn: async () => (await api.get<AdminOverview>("/admin/overview")).data,
    enabled: isAdmin,
  });
}

/**
 * Sync logs, newest first. Polls while a sync is running, and while `watch` is true
 * (while the "Run sync now" request is waiting for the sync to finish).
 */
export function useSyncLogs(provider: string | null, watch: boolean) {
  const isAdmin = useIsAdmin();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: [...SYNC_LOGS_KEY, provider],
    queryFn: async () =>
      (
        await api.get<SyncLog[]>("/admin/sync-logs", {
          params: { provider: provider ?? undefined, limit: 50 },
        })
      ).data,
    enabled: isAdmin,
    refetchInterval: (current) =>
      watch || (current.state.data ?? []).some(isActiveSync) ? SYNC_POLL_MS : false,
  });

  // When the newest sync finishes, the overview and currency list have new numbers.
  const latestFinishedAt = query.data?.[0]?.finished_at;
  const previousFinishedAt = useRef(latestFinishedAt);
  useEffect(() => {
    const previous = previousFinishedAt.current;
    previousFinishedAt.current = latestFinishedAt;
    if (previous === undefined || previous === latestFinishedAt) return;
    void queryClient.invalidateQueries({ queryKey: OVERVIEW_KEY });
    void queryClient.invalidateQueries({ queryKey: CURRENCIES_KEY });
  }, [latestFinishedAt, queryClient]);

  return query;
}

export function useAdminCurrencies() {
  const isAdmin = useIsAdmin();

  return useQuery({
    queryKey: CURRENCIES_KEY,
    queryFn: async () => (await api.get<AdminCurrency[]>("/admin/currencies")).data,
    enabled: isAdmin,
  });
}

export function useStartSync() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () =>
      (
        await api.post<SyncStarted>("/admin/sync", null, {
          timeout: SYNC_REQUEST_TIMEOUT_MS,
        })
      ).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: SYNC_LOGS_KEY }),
  });
}

export function useUpdateCurrency() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ code, isActive }: { code: string; isActive: boolean }) =>
      (await api.patch<AdminCurrency>(`/admin/currencies/${code}`, { is_active: isActive })).data,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: CURRENCIES_KEY }),
        // The public currency list may change too.
        queryClient.invalidateQueries({ queryKey: ["currencies"] }),
      ]),
  });
}

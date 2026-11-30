import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../lib/api";
import type { Favorite, FavoriteInput } from "../lib/types";
import { useAuth } from "./useAuth";

const FAVORITE_KEY = ["favorites"];

export function useFavorites() {
  const { user } = useAuth();

  return useQuery({
    queryKey: [...FAVORITE_KEY, user?.id],
    queryFn: async () => (await api.get<Favorite[]>("/favorites")).data,
    enabled: user !== null,
  });
}

export function useAddFavorite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: FavoriteInput) =>
      (await api.post<Favorite>("/favorites", input)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: FAVORITE_KEY }),
  });
}

export function useRemoveFavorite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (favoriteId: number) => {
      await api.delete(`/favorites/${favoriteId}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: FAVORITE_KEY }),
  });
}

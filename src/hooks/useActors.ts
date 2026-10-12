import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@services/apiClient';
import { Actor, PaginatedResponse } from '@types';

export function useActors(page = 1, limit = 20, is_public?: boolean, keyword?: string) {
  return useQuery<PaginatedResponse<Actor>>({
    queryKey: ['actors', page, limit, is_public, keyword],
    queryFn: () =>
      apiClient.get('/actors', {
        params: {
          page,
          limit,
          is_public: is_public !== undefined ? is_public : undefined,
          keyword: keyword || undefined,
        },
      }),
    staleTime: 5 * 60 * 1000,
  });
}

export function useActor(id: string) {
  return useQuery<Actor>({
    queryKey: ['actor', id],
    queryFn: () => apiClient.get(`/actors/${id}`),
    enabled: !!id,
  });
}

export function useCreateActor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Actor>) => apiClient.post('/actors', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actors'] });
    },
  });
}

export function useUpdateActor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Actor> }) =>
      apiClient.put(`/actors/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actors'] });
    },
  });
}

export function useDeleteActor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/actors/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actors'] });
    },
  });
}

export function useSyncActorAvatars() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params?: { limit?: number; force?: boolean }) =>
      apiClient.post('/actors/sync-avatars', {}, { params }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actors'] });
    },
  });
}

export function useSyncSingleActorAvatar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.post(`/actors/${id}/sync-avatar`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actors'] });
    },
  });
}


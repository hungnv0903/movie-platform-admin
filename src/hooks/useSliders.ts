import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@services/apiClient';
import { Movie } from '@types';

export type SliderMode = 'latest' | 'manual';

export interface AdminSliderResponse {
  mode: SliderMode;
  limit: number;
  movie_ids: string[];
  selected_movies: Movie[];
  movies: Movie[];
}

export interface UpdateSliderPayload {
  mode?: SliderMode;
  limit?: number;
  movie_ids?: string[];
}

export function useAdminSlider() {
  return useQuery<AdminSliderResponse>({
    queryKey: ['admin-slider'],
    queryFn: () => apiClient.get('/sliders/admin'),
    staleTime: 30 * 1000,
  });
}

export function useUpdateAdminSlider() {
  const queryClient = useQueryClient();
  return useMutation<AdminSliderResponse, unknown, UpdateSliderPayload>({
    mutationFn: (payload) => apiClient.put('/sliders/admin', payload),
    onSuccess: (data) => {
      queryClient.setQueryData(['admin-slider'], data);
      queryClient.invalidateQueries({ queryKey: ['admin-slider'] });
    },
  });
}

export interface SyncSliderBackdropsResponse {
  totalChecked: number;
  updated: number;
  skipped: number;
  notFound: number;
  items: Array<{
    _id: string;
    name: string;
    status: 'updated' | 'skipped' | 'not_found';
    backdrop_url?: string;
  }>;
}

export function useSyncSliderBackdrops() {
  const queryClient = useQueryClient();
  return useMutation<SyncSliderBackdropsResponse, unknown, { force?: boolean } | void>({
    mutationFn: (vars) =>
      apiClient.post(`/sliders/admin/sync-backdrops${vars?.force ? '?force=true' : ''}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-slider'] });
    },
  });
}

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@services/apiClient';
import { CrawlerHistory } from '@types';

export function useCrawlerHistory(page = 1, limit = 20) {
  return useQuery<{ data: CrawlerHistory[]; total: number; page: number; totalPages: number }>({
    queryKey: ['crawler-history', page, limit],
    queryFn: () => apiClient.get('/crawler-history', { params: { page, limit } }),
    staleTime: 60 * 1000,
  });
}

export function useCrawlerDashboard() {
  return useQuery<any>({
    queryKey: ['crawler-dashboard'],
    queryFn: () => apiClient.get('/crawler-history/dashboard'),
    staleTime: 60 * 1000,
  });
}

export function useSyncRecentMovies() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (page?: number) => apiClient.post('/crawler/recent', {}, { params: { page: page || 1 } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crawler-history'] });
      queryClient.invalidateQueries({ queryKey: ['crawler-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['films'] });
    },
  });
}

export function useSyncMovieDetail() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (slug: string) => apiClient.post(`/crawler/movies/${encodeURIComponent(slug)}`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crawler-history'] });
      queryClient.invalidateQueries({ queryKey: ['crawler-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['films'] });
    },
  });
}

export function useSyncTaxonomies() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiClient.post('/crawler/taxonomies', {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crawler-history'] });
      queryClient.invalidateQueries({ queryKey: ['crawler-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['countries'] });
    },
  });
}


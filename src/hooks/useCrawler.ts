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

export interface CrawlerDashboardStats {
  totalHistory?: number;
  totalRuns?: number;
  totalTasks?: number;
  totalMovies?: number;
  successCount?: number;
  successful?: number;
  failedCount?: number;
  failed?: number;
  successRate?: number;
  avgDurationMs?: number;
  maxDurationMs?: number;
  recentFailures?: CrawlerHistory[];
  [key: string]: unknown;
}

export function useCrawlerDashboard() {
  return useQuery<CrawlerDashboardStats>({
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
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['countries'] });
    },
  });
}

export function useSyncCinemaMovies() {
  const queryClient = useQueryClient();
  return useMutation<
    { synced?: number; failed?: number; total?: number; message?: string },
    unknown,
    { page?: number; limit?: number } | void
  >({
    mutationFn: (vars) =>
      apiClient.post(
        '/crawler/cinema',
        {},
        { params: { page: vars?.page || 1, limit: vars?.limit || 24 } },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crawler-history'] });
      queryClient.invalidateQueries({ queryKey: ['crawler-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['films'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['countries'] });
    },
  });
}

export interface SyncCategoryMoviesResponse {
  synced?: number;
  failed?: number;
  total?: number;
  category?: string;
  page?: number;
  totalItems?: number;
  totalPages?: number;
  message?: string;
  is_success?: boolean;
}

export function useSyncCategoryMovies() {
  const queryClient = useQueryClient();
  return useMutation<
    SyncCategoryMoviesResponse,
    unknown,
    { slug: string; page?: number; limit?: number }
  >({
    mutationFn: ({ slug, page = 1, limit = 24 }) =>
      apiClient.post(
        `/crawler/category/${encodeURIComponent(slug)}`,
        {},
        { params: { page, limit } },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crawler-history'] });
      queryClient.invalidateQueries({ queryKey: ['crawler-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['films'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['countries'] });
    },
  });
}

export interface SyncCountryMoviesResponse {
  synced?: number;
  failed?: number;
  total?: number;
  country?: string;
  page?: number;
  totalItems?: number;
  totalPages?: number;
  message?: string;
  is_success?: boolean;
}

export function useSyncCountryMovies() {
  const queryClient = useQueryClient();
  return useMutation<
    SyncCountryMoviesResponse,
    unknown,
    { slug: string; page?: number; limit?: number }
  >({
    mutationFn: ({ slug, page = 1, limit = 24 }) =>
      apiClient.post(
        `/crawler/country/${encodeURIComponent(slug)}`,
        {},
        { params: { page, limit } },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crawler-history'] });
      queryClient.invalidateQueries({ queryKey: ['crawler-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['films'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['countries'] });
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
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['countries'] });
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


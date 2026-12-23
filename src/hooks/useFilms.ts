import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@services/apiClient';
import { Movie, PaginatedResponse } from '@types';

export interface MovieFilterParams {
  page?: number;
  limit?: number;
  category?: string;
  country?: string;
  type?: string;
  status?: string;
  year?: number;
  keyword?: string;
  actor?: string;
  sort?: string;
  chieurap?: boolean;
  is_public?: boolean | 'all' | 'true' | 'false';
}

export function useFilms(params: MovieFilterParams = {}) {
  const isPublicParam =
    params.is_public === undefined || params.is_public === 'all'
      ? 'all'
      : String(params.is_public);

  return useQuery<PaginatedResponse<Movie>>({
    queryKey: ['films', { ...params, is_public: isPublicParam }],
    queryFn: () =>
      apiClient.get('/movies', {
        params: {
          page: params.page || 1,
          limit: params.limit || 20,
          category: params.category || undefined,
          country: params.country || undefined,
          type: params.type || undefined,
          status: params.status || undefined,
          year: params.year || undefined,
          keyword: params.keyword || undefined,
          actor: params.actor || undefined,
          sort: params.sort || undefined,
          chieurap: params.chieurap !== undefined ? String(params.chieurap) : undefined,
          is_public: isPublicParam,
        },
      }),
    staleTime: 60 * 1000,
  });
}

export function useFilm(idOrSlug: string) {
  return useQuery<Movie>({
    queryKey: ['film', idOrSlug],
    queryFn: () => {
      // If it looks like a MongoDB ObjectId (24 hex chars), call /movies/id/:id, else /movies/:slug
      if (/^[0-9a-fA-F]{24}$/.test(idOrSlug)) {
        return apiClient.get(`/movies/id/${idOrSlug}`);
      }
      return apiClient.get(`/movies/${idOrSlug}`);
    },
    enabled: !!idOrSlug,
  });
}

export type ViewStatsRange = '24h' | '7d' | '28d' | '90d' | '180d' | '365d' | 'custom';

export interface ViewStatsPoint {
  date: string;
  label: string;
  views: number;
}

export interface MovieViewStatsParams {
  range?: Exclude<ViewStatsRange, 'custom'>;
  from?: string;
  to?: string;
}

export interface TopViewedMovieItem {
  _id: string;
  name: string;
  slug: string;
  origin_name?: string;
  thumb_url?: string;
  poster_url?: string;
  year?: number;
  quality?: string;
  type?: string;
  views: number;
  totalViews: number;
}

export interface MovieViewStatsResponse {
  range: ViewStatsRange;
  from: string;
  to: string;
  granularity: 'day' | 'week' | 'month';
  dayCount: number;
  total: number;
  average: number;
  peak: ViewStatsPoint | null;
  series: ViewStatsPoint[];
  today: number;
  yesterday: number;
  last7Days: number;
  last28Days: number;
  last30Days: number;
  totalAllTime: number;
  trackingSince: string | null;
  daily: ViewStatsPoint[];
  topMovies?: TopViewedMovieItem[];
  topMoviesTrackingSince?: string | null;
}

export function useMovieViewStats(params: MovieViewStatsParams = {}) {
  const isCustom = Boolean(params.from && params.to);
  return useQuery<MovieViewStatsResponse>({
    queryKey: ['movie-view-stats', isCustom ? { from: params.from, to: params.to } : { range: params.range || '7d' }],
    queryFn: () =>
      apiClient.get('/movies/stats/views', {
        params: isCustom
          ? { from: params.from, to: params.to }
          : { range: params.range || '7d' },
      }),
    staleTime: 60 * 1000,
    enabled: !((params.from && !params.to) || (!params.from && params.to)),
  });
}

export function useFilmTypes() {
  return useQuery<string[]>({
    queryKey: ['film-types'],
    queryFn: () => apiClient.get('/movies/types/list'),
    staleTime: 10 * 60 * 1000,
  });
}

export function useFilmYears() {
  return useQuery<number[]>({
    queryKey: ['film-years'],
    queryFn: () => apiClient.get('/movies/years/list'),
    staleTime: 10 * 60 * 1000,
  });
}

export function useCreateFilm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Movie>) => apiClient.post('/movies', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['films'] });
    },
  });
}

export function useUpdateFilm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Movie> }) =>
      apiClient.put(`/movies/${id}`, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['films'] });
      queryClient.invalidateQueries({ queryKey: ['film', variables.id] });
    },
  });
}

export function useDeleteFilm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/movies/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['films'] });
    },
  });
}

export interface SyncFilmBackdropResponse {
  status: 'updated' | 'skipped' | 'not_found';
  backdrop_url: string | null;
  message: string;
}

export interface StreamCheckItemResult {
  serverName: string;
  episodeName: string;
  episodeSlug: string;
  url: string;
  ok: boolean;
  status: number | null;
  latencyMs: number;
  error?: string;
}

export interface MovieStreamCheckResponse {
  movieId: string;
  slug: string;
  name: string;
  totalEpisodes: number;
  checked: number;
  ok: number;
  broken: number;
  items: StreamCheckItemResult[];
}

export function useCheckFilmStreams() {
  return useMutation<MovieStreamCheckResponse, unknown, { id: string; limit?: number }>({
    mutationFn: ({ id, limit = 6 }) =>
      apiClient.post(`/movies/${id}/check-stream`, {}, { params: { limit } }),
  });
}

export function useSyncFilmBackdrop() {
  const queryClient = useQueryClient();
  return useMutation<SyncFilmBackdropResponse, unknown, { id: string; force?: boolean }>({
    mutationFn: ({ id, force }) =>
      apiClient.post(`/movies/${id}/sync-backdrop${force ? '?force=true' : ''}`),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['films'] });
      queryClient.invalidateQueries({ queryKey: ['film', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['admin-slider'] });
    },
  });
}


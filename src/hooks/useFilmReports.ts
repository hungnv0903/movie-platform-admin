import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@services/apiClient';
import { FilmReport } from '@types';

export function useFilmReports(status?: string, page = 1, limit = 20) {
  return useQuery<{ items: FilmReport[]; total: number; page: number; totalPages: number }>({
    queryKey: ['film-reports', status, page, limit],
    queryFn: () =>
      apiClient.get('/film-reports', {
        params: {
          status: status || undefined,
          page,
          limit,
        },
      }),
    staleTime: 30 * 1000,
  });
}

export function useUpdateFilmReportStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'pending' | 'resolved' | 'ignored' }) =>
      apiClient.put(`/film-reports/${id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['film-reports'] });
    },
  });
}

export function useDeleteFilmReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/film-reports/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['film-reports'] });
    },
  });
}

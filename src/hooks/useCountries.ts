import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@services/apiClient';
import { Country } from '@types';

export function useCountries(options: { is_public?: boolean | 'all' } = {}) {
  const isPublic = options.is_public ?? 'all';
  return useQuery<Country[]>({
    queryKey: ['countries', { is_public: String(isPublic) }],
    queryFn: () =>
      apiClient.get('/countries', {
        params: { is_public: String(isPublic) },
      }),
    staleTime: 60 * 1000,
  });
}

export function useCreateCountry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Country>) => apiClient.post('/countries', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['countries'] });
    },
  });
}

export function useUpdateCountry() {
  const queryClient = useQueryClient();
  return useMutation<Country, unknown, { id: string; data: Partial<Country> }>({
    mutationFn: ({ id, data }) => apiClient.put(`/countries/${id}`, data),
    onSuccess: (updated, variables) => {
      queryClient.setQueriesData<Country[]>({ queryKey: ['countries'] }, (prev) => {
        if (!Array.isArray(prev)) return prev;
        return prev.map((item) =>
          item._id === variables.id
            ? { ...item, ...variables.data, ...(updated && typeof updated === 'object' ? updated : {}) }
            : item
        );
      });
      queryClient.invalidateQueries({ queryKey: ['countries'] });
    },
  });
}

export function useDeleteCountry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/countries/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['countries'] });
    },
  });
}

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@services/apiClient';
import { Category } from '@types';

export function useCategories(options: { is_public?: boolean | 'all' } = {}) {
  const isPublic = options.is_public ?? 'all';
  return useQuery<Category[]>({
    queryKey: ['categories', { is_public: String(isPublic) }],
    queryFn: () =>
      apiClient.get('/categories', {
        params: { is_public: String(isPublic) },
      }),
    staleTime: 60 * 1000,
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Category>) => apiClient.post('/categories', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();
  return useMutation<Category, unknown, { id: string; data: Partial<Category> }>({
    mutationFn: ({ id, data }) => apiClient.put(`/categories/${id}`, data),
    onSuccess: (updated, variables) => {
      queryClient.setQueriesData<Category[]>({ queryKey: ['categories'] }, (prev) => {
        if (!Array.isArray(prev)) return prev;
        return prev.map((item) =>
          item._id === variables.id
            ? { ...item, ...variables.data, ...(updated && typeof updated === 'object' ? updated : {}) }
            : item
        );
      });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });
}

export function useDeleteCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/categories/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });
}

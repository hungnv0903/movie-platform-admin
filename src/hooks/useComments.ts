import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@services/apiClient';
import { Comment, RatingItem, PaginatedResponse } from '@types';

export function useComments(filters: {
  page?: number;
  limit?: number;
  movie_slug?: string;
  is_approved?: boolean;
  search?: string;
}) {
  const { page = 1, limit = 20, movie_slug, is_approved, search } = filters;
  return useQuery<{ items: Comment[]; total: number; page: number; totalPages: number }>({
    queryKey: ['admin-comments', page, limit, movie_slug, is_approved, search],
    queryFn: () =>
      apiClient.get('/comments', {
        params: {
          page,
          limit,
          movie_slug: movie_slug || undefined,
          is_approved: is_approved !== undefined ? is_approved : undefined,
          search: search || undefined,
        },
      }),
    staleTime: 30 * 1000,
  });
}

export function useUpdateCommentStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_approved }: { id: string; is_approved: boolean }) =>
      apiClient.put(`/comments/${id}/status`, { is_approved }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-comments'] });
    },
  });
}

export function useDeleteComment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/comments/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-comments'] });
    },
  });
}

export function useRatings(page = 1, limit = 20) {
  return useQuery<{ items: RatingItem[]; total: number; page: number; totalPages: number }>({
    queryKey: ['admin-ratings', page, limit],
    queryFn: () =>
      apiClient.get('/ratings', {
        params: { page, limit },
      }),
    staleTime: 30 * 1000,
  });
}

export function useDeleteRating() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/ratings/admin/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-ratings'] });
    },
  });
}

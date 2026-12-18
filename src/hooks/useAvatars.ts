import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@services/apiClient';
import { TypeAvatar, ImgAvatar } from '@types';

export function useAvatarTypes(is_public?: boolean) {
  return useQuery<TypeAvatar[]>({
    queryKey: ['avatar-types', is_public],
    queryFn: () =>
      apiClient.get('/avatars/types', {
        params: { is_public: is_public !== undefined ? is_public : undefined },
      }),
    staleTime: 60 * 1000,
  });
}

export function useCreateAvatarType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: { name: string; description?: string; is_public?: boolean }) =>
      apiClient.post('/avatars/types', dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['avatar-types'] });
    },
  });
}

export function useUpdateAvatarType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: Partial<TypeAvatar> }) =>
      apiClient.put(`/avatars/types/${id}`, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['avatar-types'] });
    },
  });
}

export function useDeleteAvatarType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/avatars/types/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['avatar-types'] });
      queryClient.invalidateQueries({ queryKey: ['avatar-images'] });
    },
  });
}

export function useAvatarImages(typeAvatarId?: string, is_public?: boolean) {
  return useQuery<ImgAvatar[]>({
    queryKey: ['avatar-images', typeAvatarId, is_public],
    queryFn: () =>
      apiClient.get('/avatars/images', {
        params: {
          type_avatar_id: typeAvatarId || undefined,
          is_public: is_public !== undefined ? is_public : undefined,
        },
      }),
    staleTime: 60 * 1000,
  });
}

export function useCreateAvatarImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: { type_avatar_id: string; image_url: string; is_public?: boolean }) =>
      apiClient.post('/avatars/images', dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['avatar-images'] });
    },
  });
}

export function useUpdateAvatarImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: Partial<ImgAvatar> }) =>
      apiClient.put(`/avatars/images/${id}`, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['avatar-images'] });
    },
  });
}

export function useDeleteAvatarImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/avatars/images/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['avatar-images'] });
    },
  });
}

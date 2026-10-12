import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@services/apiClient';
import { RedisInfo, RedisKeyItem } from '@types';

export function useRedisInfo() {
  return useQuery<RedisInfo>({
    queryKey: ['redis-info'],
    queryFn: () => apiClient.get('/cache'),
    staleTime: 30 * 1000,
  });
}

export function useRedisKeys(pattern = '*', limit = 100) {
  return useQuery<RedisKeyItem[]>({
    queryKey: ['redis-keys', pattern, limit],
    queryFn: () => apiClient.get('/cache/keys', { params: { pattern, limit } }),
    staleTime: 15 * 1000,
  });
}

export function useDeleteRedisKeys() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (keys: string[]) => apiClient.delete('/cache/keys', { data: { keys } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['redis-keys'] });
      queryClient.invalidateQueries({ queryKey: ['redis-info'] });
    },
  });
}

export function useFlushRedis() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiClient.delete('/cache'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['redis-keys'] });
      queryClient.invalidateQueries({ queryKey: ['redis-info'] });
    },
  });
}

/**
 * useApiQuery — Hook wrapper autour de react-query
 * Centralise la gestion d'erreurs HTTP pour tous les composants
 */

import { useQuery, useMutation, type UseQueryOptions, type UseMutationOptions } from '@tanstack/react-query'
import { parseApiError, type ErrorCode } from '@/components/ui/ErrorState'

interface ApiQueryResult<T> {
  data: T | undefined
  isLoading: boolean
  errorCode: ErrorCode | null
  errorMessage: string | null
  refetch: () => void
}

export function useApiQuery<T>(
  queryKey: unknown[],
  queryFn: () => Promise<T>,
  options?: Omit<UseQueryOptions<T, unknown, T>, 'queryKey' | 'queryFn'>
): ApiQueryResult<T> {
  const query = useQuery<T, unknown>({
    queryKey,
    queryFn,
    retry: (failureCount, error) => {
      const { code } = parseApiError(error)
      // Ne pas retry sur 401, 403, 404
      if (code === 401 || code === 403 || code === 404) return false
      return failureCount < 2
    },
    ...options,
  })

  const { code, message } = query.error ? parseApiError(query.error) : { code: null, message: null }

  return {
    data: query.data,
    isLoading: query.isLoading,
    errorCode: code as ErrorCode | null,
    errorMessage: message,
    refetch: query.refetch,
  }
}

interface ApiMutationResult<TData, TVariables> {
  mutate: (variables: TVariables) => void
  mutateAsync: (variables: TVariables) => Promise<TData>
  isLoading: boolean
  errorCode: ErrorCode | null
  errorMessage: string | null
  isSuccess: boolean
  reset: () => void
}

export function useApiMutation<TData, TVariables>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  options?: Omit<UseMutationOptions<TData, unknown, TVariables>, 'mutationFn'>
): ApiMutationResult<TData, TVariables> {
  const mutation = useMutation<TData, unknown, TVariables>({
    mutationFn,
    ...options,
  })

  const { code, message } = mutation.error ? parseApiError(mutation.error) : { code: null, message: null }

  return {
    mutate: mutation.mutate,
    mutateAsync: mutation.mutateAsync,
    isLoading: mutation.isPending,
    errorCode: code as ErrorCode | null,
    errorMessage: message,
    isSuccess: mutation.isSuccess,
    reset: mutation.reset,
  }
}

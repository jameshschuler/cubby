import { useMutation, useQueryClient } from '@tanstack/react-query';

import { appDataQuery } from '@/lib/queries';
import { repository } from '@/lib/repository';
import type { AppData } from '@/types/app-data';

function useCacheAppData() {
  const queryClient = useQueryClient();
  return (data: AppData) => {
    queryClient.setQueryData(appDataQuery.queryKey, data);
  };
}

export function useAddGoal() {
  return useMutation({ mutationFn: repository.addGoal, onSuccess: useCacheAppData() });
}

export function useUpdateGoal() {
  return useMutation({ mutationFn: repository.updateGoal, onSuccess: useCacheAppData() });
}

export function useDeleteGoal() {
  return useMutation({ mutationFn: repository.deleteGoal, onSuccess: useCacheAppData() });
}

export function useAddProgress() {
  return useMutation({ mutationFn: repository.addProgress, onSuccess: useCacheAppData() });
}

export function useReplaceGoalProgress() {
  return useMutation({ mutationFn: repository.replaceGoalProgress, onSuccess: useCacheAppData() });
}

export function useUpdateSettings() {
  return useMutation({ mutationFn: repository.updateSettings, onSuccess: useCacheAppData() });
}

export function useRegisterLogoTap() {
  return useMutation({ mutationFn: repository.registerLogoTap, onSuccess: useCacheAppData() });
}

export function useResetAppData() {
  return useMutation({ mutationFn: repository.reset, onSuccess: useCacheAppData() });
}

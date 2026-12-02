import { useMutation, useQueryClient } from '@tanstack/react-query';

import { appDataQuery } from '@/lib/queries';
import { repository } from '@/lib/repository';
// Changes need the API. Offline they fail straight away instead of waiting to reconnect. Once one
// is saved, the data reloads before the mutation finishes, so forms close on the updated screen.
function useAppDataMutation<TInput>(mutationFn: (input: TInput) => Promise<void>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    networkMode: 'always',
    onSuccess: () => queryClient.invalidateQueries({ queryKey: appDataQuery.queryKey }),
  });
}

export function useAddGoal() {
  return useAppDataMutation(repository.addGoal);
}

export function useUpdateGoal() {
  return useAppDataMutation(repository.updateGoal);
}

export function useDeleteGoal() {
  return useAppDataMutation(repository.deleteGoal);
}

export function useAddProgress() {
  return useAppDataMutation(repository.addProgress);
}

export function useReplaceGoalProgress() {
  return useAppDataMutation(repository.replaceGoalProgress);
}

export function useUpdateSettings() {
  return useAppDataMutation(repository.updateSettings);
}

export function useRegisterLogoTap() {
  return useAppDataMutation(repository.registerLogoTap);
}

export function useResetAppData() {
  return useAppDataMutation(repository.reset);
}

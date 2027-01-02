import { useMutation, useQueryClient } from '@tanstack/react-query';

import { appDataQuery, isSavedCopy } from '@/lib/queries';
import { repository } from '@/lib/repository';

// Changes need the API. Offline they fail straight away instead of waiting to reconnect. They also
// fail on the saved copy, which may be older than the server. Once one is saved, the data reloads
// before the mutation finishes, so forms close on the updated screen.
function useAppDataMutation<TInput>(save: (input: TInput) => Promise<void>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: TInput) => {
      if (isSavedCopy(queryClient.getQueryState(appDataQuery.queryKey))) {
        throw new Error('Your latest goals are still loading.');
      }
      return save(input);
    },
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

export function useEndGoal() {
  return useAppDataMutation(repository.endGoal);
}

export function useResumeGoal() {
  return useAppDataMutation(repository.resumeGoal);
}

export function useAddProgress() {
  return useAppDataMutation(repository.addProgress);
}

export function useUpdateProgress() {
  return useAppDataMutation(repository.updateProgress);
}

export function useDeleteProgress() {
  return useAppDataMutation(repository.deleteProgress);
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

import { useEffect } from 'react';
import { toast } from 'sonner';
import { useRegisterSW } from 'virtual:pwa-register/react';

export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  useEffect(() => {
    if (needRefresh) {
      toast('A new version of Cubby is ready', {
        id: 'pwa-update',
        duration: Infinity,
        action: { label: 'Reload', onClick: () => updateServiceWorker(true) },
      });
    }
  }, [needRefresh, updateServiceWorker]);

  return null;
}

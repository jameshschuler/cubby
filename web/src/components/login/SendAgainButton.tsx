import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { resendCodeDelayMs } from '@/lib/account';

interface SendAgainButtonProps {
  disabled: boolean;
  onClick: () => void;
}

export function SendAgainButton({ disabled, onClick }: SendAgainButtonProps) {
  const [canSend, setCanSend] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setCanSend(true), resendCodeDelayMs);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Button type="button" variant="ghost" disabled={disabled || !canSend} onClick={onClick}>
      Send again
    </Button>
  );
}

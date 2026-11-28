import { Button } from '@/components/ui/button';
import { useRegisterLogoTap } from '@/hooks/useAppDataMutations';

export function LogoButton() {
  const logoTap = useRegisterLogoTap();

  return (
    <Button variant="ghost" size="icon" aria-label="Cubby logo" onClick={() => logoTap.mutate()}>
      <img src="/icon.png" alt="" className="size-7 rounded-md" />
    </Button>
  );
}

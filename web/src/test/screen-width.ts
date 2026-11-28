import { act } from '@testing-library/react';

type WidthListener = (event: { matches: boolean }) => void;

export function mockPhoneScreen() {
  let isPhone = true;
  const listeners = new Set<WidthListener>();

  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query) =>
      ({
        get matches() {
          return isPhone;
        },
        media: query,
        addEventListener: (_type: string, listener: WidthListener) => listeners.add(listener),
        removeEventListener: (_type: string, listener: WidthListener) => listeners.delete(listener),
      }) as unknown as MediaQueryList
  );

  return {
    widen: () =>
      act(() => {
        isPhone = false;
        listeners.forEach((listener) => listener({ matches: false }));
      }),
  };
}

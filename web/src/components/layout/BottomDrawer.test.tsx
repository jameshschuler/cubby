import { render, screen, waitFor } from '@testing-library/react';

import { BottomDrawer } from '@/components/layout/BottomDrawer';
import { Input } from '@/components/ui/input';

const layoutHeight = 800;
const keyboardHeight = 300;

function openKeyboard() {
  const visualViewport = Object.assign(new EventTarget(), {
    height: layoutHeight - keyboardHeight,
    offsetTop: 0,
    scale: 1,
  });
  vi.stubGlobal('innerHeight', layoutHeight);
  vi.stubGlobal('visualViewport', visualViewport);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(layoutHeight);
  return visualViewport;
}

describe('BottomDrawer', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lifts above the software keyboard while a field is focused', async () => {
    const visualViewport = openKeyboard();
    render(
      <BottomDrawer open onOpenChange={vi.fn()} title="Update contribution">
        <Input aria-label="Amount" />
      </BottomDrawer>
    );

    const amount = screen.getByLabelText('Amount');
    amount.focus();
    visualViewport.dispatchEvent(new Event('resize'));

    const viewport = document.querySelector<HTMLElement>('[data-slot="drawer-viewport"]');
    await waitFor(() => {
      expect(viewport?.style.getPropertyValue('--drawer-keyboard-inset')).toBe(
        `${keyboardHeight}px`
      );
    });
  });

  it.each([
    { fullHeight: true, fillsScreen: true },
    { fullHeight: false, fillsScreen: false },
  ])('fills the screen height only when asked: $fullHeight', ({ fullHeight, fillsScreen }) => {
    render(
      <BottomDrawer open onOpenChange={vi.fn()} title="Add contribution" fullHeight={fullHeight}>
        <Input aria-label="Amount" />
      </BottomDrawer>
    );

    const popup = document.querySelector('[data-slot="drawer-popup"]');
    expect(popup?.classList.contains('max-h-none')).toBe(fillsScreen);
  });
});

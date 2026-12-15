import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/react';
import 'fake-indexeddb/auto';
import { toast } from 'sonner';

import { offlineCopy } from '@/lib/offline-copy';
import { fakeApiFetch, resetFakeApi } from '@/test/fake-api';
import { resetFakeAuth } from '@/test/fake-auth';

// Routes are code-split, so a test's first render can wait on a module import under load.
configure({ asyncUtilTimeout: 3000 });

// jsdom has no scrolling; the router's scroll restoration calls this on every navigation.
window.scrollTo = () => {};

vi.mock('@supabase/supabase-js', async (importOriginal) => {
  const { fakeAuth } = await import('@/test/fake-auth');
  return {
    ...(await importOriginal<typeof import('@supabase/supabase-js')>()),
    createClient: () => ({ auth: fakeAuth }),
  };
});

// Requests go to an in-memory API. Tests that check requests themselves stub fetch again.
beforeEach(async () => {
  vi.stubEnv('VITE_API_URL', 'http://api.test');
  vi.stubGlobal('fetch', fakeApiFetch);
  await offlineCopy.clear();
  resetFakeApi();
  resetFakeAuth();
});

// jsdom has no media queries. Tests run at desktop width unless they stub this.
window.matchMedia = (query: string) =>
  ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }) as unknown as MediaQueryList;

// jsdom has no object URLs. Tests spy on these to read downloaded files.
URL.createObjectURL = () => 'blob:test';
URL.revokeObjectURL = () => {};

// jsdom has no pointer capture; toasts call these when clicked.
Element.prototype.setPointerCapture = () => {};
Element.prototype.releasePointerCapture = () => {};
Element.prototype.hasPointerCapture = () => false;

// jsdom has no layout; the code input calls this to look for password manager badges.
document.elementFromPoint = () => null;

// Toasts live in a module-level store, so clear them between tests.
afterEach(() => {
  toast.dismiss();
});

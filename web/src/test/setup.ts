import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/react';
import 'fake-indexeddb/auto';
import { toast } from 'sonner';

// Routes are code-split, so a test's first render can wait on a module import under load.
configure({ asyncUtilTimeout: 3000 });

// jsdom has no scrolling; the router's scroll restoration calls this on every navigation.
window.scrollTo = () => {};

// jsdom has no Web Locks. Run tasks for the same lock one at a time, as a single tab would.
const lockQueues = new Map<string, Promise<unknown>>();
Object.defineProperty(navigator, 'locks', {
  value: {
    request: (name: string, task: () => Promise<unknown>) => {
      const result = (lockQueues.get(name) ?? Promise.resolve()).then(() => task());
      lockQueues.set(
        name,
        result.catch(() => {})
      );
      return result;
    },
  },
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

// Toasts live in a module-level store, so clear them between tests.
afterEach(() => {
  toast.dismiss();
});

import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';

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

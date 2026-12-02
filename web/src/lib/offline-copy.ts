import { del, get, set } from 'idb-keyval';

import type { AppData } from '@/types/app-data';

const KEY = 'offline-app-data';

// The last data loaded from the API, shown read-only when the API can't be reached.
export const offlineCopy = {
  read: () => get<AppData>(KEY),
  save: (data: AppData) => set(KEY, data),
  clear: () => del(KEY),
};

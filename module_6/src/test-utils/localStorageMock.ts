import { vi } from 'vitest';

/** Canonical in-memory localStorage Fake (Constitution §6). */
export const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string): string | null => store[key] ?? null,
    setItem: (key: string, value: string): void => {
      store[key] = value;
    },
    removeItem: (key: string): void => {
      delete store[key];
    },
    clear: (): void => {
      store = {};
    },
  };
})();

/** Call in beforeEach to reset the fake and stub the global. */
export const setupLocalStorageMock = (): void => {
  localStorageMock.clear();
  vi.stubGlobal('localStorage', localStorageMock);
};

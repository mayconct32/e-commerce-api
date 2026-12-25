import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { invalidateProductCaches } from '../api/products';
import { tokenStore } from '../api/token';

afterEach(() => {
  cleanup();
  tokenStore.clear();
  window.localStorage.clear();
  invalidateProductCaches();
  vi.restoreAllMocks();
});

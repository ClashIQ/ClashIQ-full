/**
 * ExamArena Admin Dashboard Configuration
 * Loads environment variables provided via VITE_*
 */

export const API_CONFIG = {
  BASE_URL: import.meta.env.VITE_API_URL || 'https://examarena-api-320793842068.asia-south1.run.app/api/v1',
  USE_MOCK: import.meta.env.VITE_USE_MOCK === 'true',
  TIMEOUT_MS: 15000,
};


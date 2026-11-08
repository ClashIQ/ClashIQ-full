/**
 * ExamArena Mobile Application Configuration
 * Loads environment variables provided via EXPO_PUBLIC_*
 */

export const API_CONFIG = {
  BASE_URL: process.env.EXPO_PUBLIC_API_URL || 'https://examarena-api-320793842068.asia-south1.run.app/api/v1',
  WS_URL: process.env.EXPO_PUBLIC_WS_URL || 'wss://examarena-api-320793842068.asia-south1.run.app/ws',
  USE_MOCK: process.env.EXPO_PUBLIC_USE_MOCK === 'true',
  TIMEOUT_MS: 15000,
};


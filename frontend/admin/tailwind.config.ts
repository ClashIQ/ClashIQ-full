import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: {
          primary: '#0A0F1E',
          secondary: '#111827',
          tertiary: '#1F2937',
        },
        accent: {
          blue: '#3B82F6',
          blueLight: '#60A5FA',
          purple: '#8B5CF6',
          purpleLight: '#A78BFA',
        },
        admin: {
          bg: '#0F172A',
          surface: '#1E293B',
          border: '#334155',
        },
        status: {
          success: '#10B981',
          error: '#EF4444',
          warning: '#F59E0B',
        },
        text: {
          primary: '#F9FAFB',
          secondary: '#9CA3AF',
          muted: '#6B7280',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '10px',
        lg: '14px',
        xl: '20px',
      },
    },
  },
  plugins: [],
} satisfies Config;


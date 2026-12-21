/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Arial', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#EAF6FF',
          100: '#D6EFFF',
          200: '#B6E2FF',
          300: '#7FCDFF',
          400: '#47B4FA',
          500: '#33A7F5',
          600: '#2497E6',
          700: '#1773B8',
          800: '#175E93',
          900: '#174E79',
        },
        ink: {
          50: '#F8F9F9',
          100: '#F1F2F2',
          200: '#E4E4E4',
          300: '#C8C8C8',
          400: '#8A8B88',
          500: '#6B6C69',
          600: '#555653',
          700: '#3D3E3C',
          800: '#2A2B29',
          900: '#171918',
        },
        success: {
          50: '#EEF5F0',
          100: '#D8ECDD',
          500: '#11B01E',
          600: '#0F9A1B',
          700: '#0C7A16',
        },
        warn: {
          50: '#FFF8EB',
          100: '#FEF0C7',
          500: '#F79009',
          600: '#DC6803',
          700: '#B54708',
        },
        danger: {
          50: '#FEF3F1',
          100: '#FEE4E0',
          500: '#E65D48',
          600: '#D6452F',
          700: '#B42318',
        },
        surface: '#FBFDFF',
      },
      boxShadow: {
        card: '0 1px 2px rgba(23, 25, 24, 0.04)',
        pop: '0 12px 32px -8px rgba(23, 25, 24, 0.18), 0 4px 10px -4px rgba(23, 25, 24, 0.08)',
        hero: '0 24px 64px -16px rgba(23, 25, 24, 0.24)',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in-right': {
          from: { opacity: '0', transform: 'translateX(16px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.15s ease-out',
        'slide-up': 'slide-up 0.2s ease-out',
        'slide-in-right': 'slide-in-right 0.2s ease-out',
      },
    },
  },
  plugins: [],
};

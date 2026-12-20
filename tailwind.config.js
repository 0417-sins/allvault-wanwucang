/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Xiaowai Tongxue"', '"Noto Sans SC"', 'sans-serif'],
        mono: ['"Xiaowai Tongxue"', '"Noto Sans SC"', 'sans-serif'],
      },
      animation: {
        'aurora-slow': 'aurora 16s ease-in-out infinite alternate',
        'aurora-reverse': 'auroraReverse 20s ease-in-out infinite alternate',
        'pulse-soft': 'pulseSoft 3.5s ease-in-out infinite',
      },
      keyframes: {
        aurora: {
          '0%': { transform: 'translate3d(0px, 0px, 0) scale(1)' },
          '50%': { transform: 'translate3d(18px, -16px, 0) scale(1.08)' },
          '100%': { transform: 'translate3d(-14px, 14px, 0) scale(0.96)' },
        },
        auroraReverse: {
          '0%': { transform: 'translate3d(0px, 0px, 0) scale(1.04)' },
          '50%': { transform: 'translate3d(-20px, 16px, 0) scale(0.95)' },
          '100%': { transform: 'translate3d(16px, -12px, 0) scale(1.08)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '0.65' },
          '50%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};

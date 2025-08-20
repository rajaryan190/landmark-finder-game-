/** @type {import('tailwindcss').Config} */
import defaultTheme from 'tailwindcss/defaultTheme';

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Poppins', ...defaultTheme.fontFamily.sans],
      },
      keyframes: {
        'fade-in': { /* ... */ },
        'shake': { /* ... */ },
        'pulse-green': { /* ... */ },
        // New animation for the score
        'pop': {
          '0%, 100%': { transform: 'scale(1)', color: '#fcd34d' }, // yellow-400
          '50%': { transform: 'scale(1.3)', color: '#fef08a' }, // yellow-200
        }
      },
      animation: {
        'fade-in': 'fade-in 0.5s ease-out forwards',
        'shake': 'shake 0.5s ease-in-out',
        'pulse-green': 'pulse-green 0.8s ease-in-out 2',
        // Define the pop animation
        'pop': 'pop 0.4s ease-out',
      },
    },
  },
  plugins: [],
};
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        tz: {
          green: '#16a34a',
          greenDark: '#14532d',
          bg: '#0b0f13',
          card: '#11161c',
          brandBlue: '#0C2D57',
          brandOrange: '#FF6B35',
          brandOrangeDark: '#e85f2f',
          brandBlueDark: '#091f3c',
        },
      },
    },
  },
  darkMode: 'class',
  plugins: [],
}


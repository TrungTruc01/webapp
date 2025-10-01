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
        },
      },
    },
  },
  darkMode: 'class',
  plugins: [],
}


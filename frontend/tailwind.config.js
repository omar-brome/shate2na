/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        med: '#0077B6',
        'med-dark': '#01577f',
        sand: '#F4E1C1',
        sunset: '#F77F00',
        seafoam: '#52B788',
        coral: '#E63946',
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans Arabic', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

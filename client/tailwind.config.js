/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        leaf: { DEFAULT: '#1f7a4d', dark: '#155a37', soft: '#e3f1e8' },
        saffron: { DEFAULT: '#f5a524', dark: '#d98a0b', soft: '#fff1d6' },
        chilli: '#d9432b',
        ink: '#2a332e',
        wash: '#f4f8f4',
      },
      fontFamily: {
        display: ['"Baloo 2"', 'system-ui', 'sans-serif'],
        body: ['Nunito', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

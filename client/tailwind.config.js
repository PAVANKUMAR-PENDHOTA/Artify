/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
      colors: {
        ink: '#17151f',
        paper: '#f8f7fb',
        violet: { 50: '#f4f0ff', 100: '#e8deff', 500: '#7c4dff', 600: '#6938ef', 700: '#5524d8' }
      },
      boxShadow: { soft: '0 12px 35px rgba(35, 24, 64, .08)' }
    }
  },
  plugins: []
};

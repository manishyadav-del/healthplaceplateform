/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,jsx}',
    './src/components/**/*.{js,jsx}',
    './src/app/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: '#124B35',
          50: '#E8F5E9',
          100: '#D1ECD5',
          600: '#1D7650',
          700: '#124B35',
          800: '#0E3B29',
          900: '#0A2B1E',
        },
        health: {
          50: '#E8F5E9',
          100: '#D1ECD5',
          200: '#A5D6A7',
          300: '#81C784',
          400: '#4CAF50',
          500: '#1D7650',
          600: '#1D7650',
          700: '#124B35',
          800: '#0E3B29',
          900: '#0A2B1E',
        },
        canvas: '#F7F9F7',
        ink: '#17251E',
        muted: '#718078',
        sage: '#E5ECE7',
        warn: '#E8A23A',
        danger: '#D9534F',
      },
      fontFamily: {
        sans: ['var(--font-inter)', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        display: ['"DM Sans"', '"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        brand: {
          50: '#fdf2f4',
          100: '#fce7eb',
          200: '#f9d2da',
          500: '#be3455',
          600: '#a32947',
          700: '#88203a',
          800: '#6e1b30',
          900: '#111e38',
        },
        navy: {
          800: '#162746',
          900: '#0f1c33',
          950: '#091120',
        },
        gold: {
          400: '#e5b84b',
          500: '#d4a12a',
          600: '#b58419',
        }
      }
    },
  },
  plugins: [],
}

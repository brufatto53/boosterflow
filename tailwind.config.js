/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        winDark: {
          900: '#0f1115',
          800: '#161920',
          700: '#1e222d',
          600: '#282d3c',
          500: '#343b4f',
        },
        accent: {
          blue: '#0078d4',
          cyan: '#00b7c3',
          purple: '#8764b8',
          emerald: '#107c41',
          rose: '#d13438',
          amber: '#ffb900'
        }
      },
      fontFamily: {
        sans: ['"Segoe UI"', 'SegoeUI', '-apple-system', 'BlinkMacSystemFont', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: '#183D32',
          deep: '#244F40',
          emerald: '#3F745B',
          sage: '#DDE8DC',
          darkPrimary: '#78A98C',
        },
        ivory: {
          DEFAULT: '#F6F5EF',
          surface: '#F0F1E9',
          border: '#E4E5DC',
          strong: '#D4D8CE',
        },
        ink: {
          DEFAULT: '#202720',
          secondary: '#747D73',
          muted: '#9A9F97',
        },
        gold: {
          DEFAULT: '#B69A69',
        },
        status: {
          success: '#477A5C',
          warning: '#B58A48',
          danger: '#B85D55',
          info: '#597A91',
        },
        dark: {
          bg: '#121915',
          surface: '#1B2520',
          elevated: '#233029',
          border: '#303C34',
          text: '#F0F2ED',
          secondary: '#A3AEA5',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        display: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        popover: '0 8px 24px -4px rgba(24, 61, 50, 0.08), 0 2px 6px -1px rgba(24, 61, 50, 0.04)',
      },
    },
  },
  plugins: [],
}

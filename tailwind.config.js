/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#183153',
          hover: '#122641',
          soft: '#4F83CC',
          tint: '#EBF2FC',
        },
        canvas: {
          DEFAULT: '#F7F8FA',
          surface: '#FFFFFF',
          border: '#E5E8EF',
          strong: '#D1D6E0',
        },
        slateink: {
          DEFAULT: '#202B3C',
          secondary: '#7B8494',
          muted: '#9CA3B2',
        },
        mint: {
          DEFAULT: '#A8DCC8',
          deep: '#2E7D60',
          tint: '#EDF8F3',
        },
        semantic: {
          warning: '#F3B66D',
          danger: '#E77979',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        display: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        subtle: '0 1px 2px 0 rgba(24, 49, 83, 0.04)',
        popover: '0 10px 28px -6px rgba(24, 49, 83, 0.12), 0 2px 8px -2px rgba(24, 49, 83, 0.06)',
      },
    },
  },
  plugins: [],
}

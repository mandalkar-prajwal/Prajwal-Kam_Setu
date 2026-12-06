/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#F0F4FA',
          100: '#D9E2F2',
          200: '#B4C6E5',
          300: '#8DA8D6',
          400: '#5C80BD',
          500: '#2A4D87',
          600: '#1F3E73',
          700: '#173664',
          800: '#11294D',
          900: '#0B1D38',
          950: '#071326',
        },
        emerald: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          200: '#A7F3D0',
          300: '#6EE7B7',
          400: '#34D399',
          500: '#10B981',
          600: '#0D9468',
          700: '#047857',
          800: '#065F46',
          900: '#064E3B',
        },
        warm: {
          50: '#FAF9F6',
          100: '#F4F1EA',
          200: '#E7E1D3',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Noto Sans Devanagari"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(11, 29, 56, 0.06), 0 6px 20px rgba(11, 29, 56, 0.04)',
        'card-hover': '0 4px 12px rgba(11, 29, 56, 0.08), 0 16px 32px rgba(11, 29, 56, 0.08)',
      },
    },
  },
  plugins: [],
};

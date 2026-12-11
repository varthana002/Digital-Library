/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Newsreader"', 'Georgia', 'Cambria', '"Times New Roman"', 'serif'],
        display: ['"Playfair Display"', '"Newsreader"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        vellum: {
          50: '#FDFBF7',
          100: '#FAF6EE',
          200: '#F2EADD',
          300: '#E5D9C5',
          400: '#CBB89D',
        },
        ink: {
          900: '#16161A',
          800: '#242429',
          700: '#3D3D45',
          500: '#6C6C75',
        },
        terracotta: {
          500: '#C85A32',
          600: '#AE4722',
          100: '#FBECE6',
        },
        sage: {
          600: '#2D5A4C',
          700: '#214439',
          100: '#E6F0EC',
        },
        gold: {
          500: '#C49A45',
          100: '#FBF4E4',
        },
      },
    },
  },
  plugins: [],
};

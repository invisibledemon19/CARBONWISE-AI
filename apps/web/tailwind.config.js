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
        forest: {
          50: '#F4FAF6',
          100: '#D8F3DC',
          200: '#B7E4C7',
          300: '#95D5B2',
          400: '#74C69D',
          500: '#52B788',
          550: '#49A47A',
          600: '#40916C',
          650: '#377E5D',
          700: '#2D6A4F',
          750: '#245741',
          800: '#1B4332',
          850: '#123024',
          900: '#081C15',
          950: '#040d0a',
        },
        accent: {
          gold: '#FFD700',
          rose: '#FF6B6B',
          teal: '#20B2AA',
        }
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

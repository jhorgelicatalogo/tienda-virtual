/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FFFFFF',
        cream: '#FAF4EF',
        'blush-header': '#E4C9B8',
        'champagne-gold': '#C8A46B',
        'canvas-bg': '#F5EFEA',
        'dusty-border': '#E4D2C5',
        'rose-gold': {
          DEFAULT: '#B8836B',
          hover: '#9C6A54',
          light: '#F5E9E2',
          soft: '#DFC5B6',
        },
        'wa-green': {
          DEFAULT: '#285F45',
          hover: '#1F4C37',
          text: '#22543C',
        },
        charcoal: '#231B18',
        taupe: '#73655F',
        sage: {
          bg: '#E8F2EC',
          text: '#22543C',
          border: '#BDD8C8',
        },
        ambercream: {
          bg: '#FDF1DC',
          text: '#8F5B14',
          border: '#E9CFA0',
        },
        soldrose: {
          bg: '#F3E5E4',
          text: '#825F5D',
          border: '#DFC6C4',
        },
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        boutique: '0 4px 16px -4px rgba(35, 27, 24, 0.08)',
        'boutique-lg': '0 12px 30px -8px rgba(40, 95, 69, 0.22)',
      },
    },
  },
  plugins: [],
};

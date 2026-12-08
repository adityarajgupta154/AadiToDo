import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  future: {
    hoverOnlyWhenSupported: true,
  },
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    screens: {
      xs: '375px',
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1536px',
    },
    extend: {
      spacing: {
        'safe-top': 'env(safe-area-inset-top)',
        'safe-bottom': 'env(safe-area-inset-bottom)',
        'safe-left': 'env(safe-area-inset-left)',
        'safe-right': 'env(safe-area-inset-right)',
        'fluid-xs': 'clamp(0.5rem, 1vw, 0.75rem)',
        'fluid-sm': 'clamp(0.75rem, 1.5vw, 1.25rem)',
        'fluid-md': 'clamp(1rem, 2.5vw, 2rem)',
        'fluid-lg': 'clamp(1.5rem, 4vw, 3rem)',
      },
      colors: {
        brand: {
          red: '#D7263D',
          'red-deep': '#B3122A',
          gold: '#F5B301',
        },
        ink: {
          DEFAULT: '#1F2430',
          muted: '#6B7280',
        },
        poster: {
          pink: '#FFF5F5',
          border: '#F2B8C0',
        },
        'comic-ink': '#1F2430',
        month: {
          1: {
            from: '#E53950',
            to: '#B3122A',
            tint: '#FDECEE',
          },
          2: {
            from: '#FFC83D',
            to: '#F59E0B',
            tint: '#FFF6DD',
          },
          3: {
            from: '#6EA8FE',
            to: '#3B82F6',
            tint: '#E6F0FF',
          },
          4: {
            from: '#A78BFA',
            to: '#7C3AED',
            tint: '#F0EBFF',
          },
          5: {
            from: '#86D18B',
            to: '#34A853',
            tint: '#E8F7E9',
          },
          6: {
            from: '#7DD3E8',
            to: '#22B8CF',
            tint: '#E3F8FC',
          },
        },
      },
      backgroundImage: {
        'poster-bg': 'linear-gradient(180deg, #FFF5F5 0%, #FFFFFF 100%)',
        'ribbon-red': 'linear-gradient(90deg, #D7263D 0%, #B3122A 100%)',
        'month-1': 'linear-gradient(135deg, #E53950 0%, #B3122A 100%)',
        'month-2': 'linear-gradient(135deg, #FFC83D 0%, #F59E0B 100%)',
        'month-3': 'linear-gradient(135deg, #6EA8FE 0%, #3B82F6 100%)',
        'month-4': 'linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)',
        'month-5': 'linear-gradient(135deg, #86D18B 0%, #34A853 100%)',
        'month-6': 'linear-gradient(135deg, #7DD3E8 0%, #22B8CF 100%)',
      },
      fontFamily: {
        display: ['"Baloo 2"', 'Montserrat', 'sans-serif'],
        comic: ['Bangers', 'Caveat', 'cursive'],
        script: ['Caveat', 'cursive'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        'poster-sm': '16px',
        poster: '22px',
        'poster-lg': '28px',
      },
      boxShadow: {
        poster: '0 6px 20px rgba(0, 0, 0, 0.08)',
        sticker: '4px 4px 0 #1F2430',
        'sticker-sm': '2px 2px 0 #1F2430',
        'sticker-gold': '3px 3px 0 #F5B301',
      },
    },
  },
  plugins: [],
};

export default config;

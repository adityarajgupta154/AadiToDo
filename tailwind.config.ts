// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-YZY6N3DRO6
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
        nb: {
          desk: 'var(--paper-desk)',
          paper: 'var(--paper)',
          'paper-2': 'var(--paper-2)',
          ink: 'var(--ink)',
          'ink-2': 'var(--ink-2)',
          line: 'var(--line)',
          border: 'var(--border)',
          red: 'var(--marker-red)',
          yellow: 'var(--highlighter)',
          sage: 'var(--sage)',
          sky: 'var(--sky)',
          rose: 'var(--rose)',
          lavender: 'var(--lavender)',
        },
        brand: {
          red: 'rgb(var(--brand-red-rgb, 215 38 61) / <alpha-value>)',
          'red-deep': 'rgb(var(--brand-red-deep-rgb, 179 18 42) / <alpha-value>)',
          gold: 'rgb(var(--brand-gold-rgb, 245 179 1) / <alpha-value>)',
        },
        ink: {
          DEFAULT: '#1F2430',
          muted: '#5F6677',
        },
        poster: {
          pink: '#FFF5F5',
          border: '#F2B8C0',
        },
        navy: {
          base: '#0B1020',
          card: '#141B30',
          elevated: '#1B2440',
          border: '#2E3B61',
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
        'ribbon-red':
          'linear-gradient(180deg, rgb(var(--brand-red-rgb, 237 56 81)) 0%, rgb(var(--brand-red-deep-rgb, 179 18 42)) 100%)',
        'month-1': 'linear-gradient(135deg, #FF536A 0%, #D7263D 55%, #B3122A 100%)',
        'month-2': 'linear-gradient(135deg, #FFD859 0%, #FFC83D 55%, #F59E0B 100%)',
        'month-3': 'linear-gradient(135deg, #87BAFF 0%, #6EA8FE 55%, #3B82F6 100%)',
        'month-4': 'linear-gradient(135deg, #BEA6FF 0%, #A78BFA 55%, #7C3AED 100%)',
        'month-5': 'linear-gradient(135deg, #A2E2A6 0%, #86D18B 55%, #34A853 100%)',
        'month-6': 'linear-gradient(135deg, #9CE4F5 0%, #7DD3E8 55%, #22B8CF 100%)',
        'toy-gloss': 'linear-gradient(180deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0.08) 48%, transparent 52%)',
      },
      fontFamily: {
        hand: ['var(--font-hand)', 'Caveat', 'cursive'],
        heading: ['var(--font-heading)', 'Nunito Sans', 'sans-serif'],
        sans: ['var(--font-sans)', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'JetBrains Mono', 'monospace'],
        display: ['var(--font-heading)', 'Nunito Sans', 'sans-serif'],
        comic: ['var(--font-hand)', 'Caveat', 'cursive'],
        script: ['var(--font-hand)', 'Caveat', 'cursive'],
      },
      borderRadius: {
        'poster-sm': '16px',
        poster: '22px',
        'poster-lg': '28px',
      },
      boxShadow: {
        poster: 'var(--elev-2)',
        'elev-0': 'var(--elev-0)',
        'elev-1': 'var(--elev-1)',
        'elev-2': 'var(--elev-2)',
        'elev-3': 'var(--elev-3)',
        'elev-4': 'var(--elev-4)',
        'elev-5': 'var(--elev-5)',
        sticker: '0 5px 0 #1F2430, 0 10px 20px rgba(31, 36, 48, 0.14)',
        'sticker-sm': '0 3px 0 #1F2430',
        'sticker-gold': '0 4px 0 #F5B301',
        'toy-inset': 'var(--toy-inset)',
      },
    },
  },
  plugins: [],
};

export default config;

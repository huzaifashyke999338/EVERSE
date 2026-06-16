/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        base: '#0b0b14',
        surface: '#13131f',
        card: '#1a1a2b',
        border: '#2a2a40',
        neon: {
          blue: '#3b82f6',
          purple: '#8b5cf6',
          pink: '#ec4899',
          cyan: '#22d3ee',
        },
      },
      boxShadow: {
        glow: '0 0 20px rgba(139, 92, 246, 0.35)',
        'glow-blue': '0 0 20px rgba(59, 130, 246, 0.35)',
      },
      keyframes: {
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
        'fade-in': {
          from: { opacity: 0, transform: 'translateY(6px)' },
          to: { opacity: 1, transform: 'translateY(0)' },
        },
        marquee: {
          from: { transform: 'translateX(0)' },
          to: { transform: 'translateX(-50%)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-14px)' },
        },
        sheen: {
          '0%': { transform: 'translateX(-120%) skewX(-12deg)' },
          '60%, 100%': { transform: 'translateX(220%) skewX(-12deg)' },
        },
        'pan-bg': {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.5s infinite',
        'fade-in': 'fade-in 0.3s ease-out',
        marquee: 'marquee 40s linear infinite',
        'marquee-slow': 'marquee 55s linear infinite',
        float: 'float 6s ease-in-out infinite',
        sheen: 'sheen 5s ease-in-out infinite',
        'pan-bg': 'pan-bg 12s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

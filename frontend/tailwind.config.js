/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cv: {
          bg: '#FAF9FF',
          deep: '#F1EEFF',
          secondary: '#F1EEFF',
          card: '#FFFFFF',
          hover: '#F6F3FF',
          border: '#EEEAF7',
          purple: '#7654E8',
          violet: '#A78BFA',
          pink: '#D946A8',
          text: '#25233A',
          'text-secondary': '#77758A',
          muted: '#8E8CA3',
          success: '#16A085',
          warning: '#D97706',
          error: '#DC2626',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 8px 30px -12px rgba(118, 84, 232, 0.12), 0 2px 8px -2px rgba(32, 33, 58, 0.04)',
        'card-hover': '0 16px 36px -14px rgba(118, 84, 232, 0.2), 0 4px 12px -4px rgba(32, 33, 58, 0.06)',
        glow: '0 10px 26px -6px rgba(118, 84, 232, 0.38)',
        nav: '0 4px 20px -10px rgba(32, 33, 58, 0.1)',
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(110deg, #7654E8 0%, #9B55E8 52%, #D94AAE 100%)',
        'brand-gradient-soft': 'linear-gradient(110deg, rgba(118,84,232,0.10) 0%, rgba(217,74,174,0.10) 100%)',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translate3d(0, 0, 0) scale(1)' },
          '50%': { transform: 'translate3d(14px, -18px, 0) scale(1.04)' },
        },
        floatSlower: {
          '0%, 100%': { transform: 'translate3d(0, 0, 0) scale(1)' },
          '50%': { transform: 'translate3d(-16px, 14px, 0) scale(1.03)' },
        },
      },
      animation: {
        'fade-up': 'fadeUp 0.45s cubic-bezier(0.22, 1, 0.36, 1) both',
        'fade-in': 'fadeIn 0.3s ease-out both',
        shimmer: 'shimmer 1.6s linear infinite',
        'float-slow': 'floatSlow 12s ease-in-out infinite',
        'float-slower': 'floatSlower 16s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}

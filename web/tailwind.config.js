/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
  theme: {
    extend: {},
  },
  plugins: [require('daisyui')],
  daisyui: {
    themes: [
      {
        pulip: {
          primary: '#0DB376',
          'primary-content': '#ffffff',
          secondary: '#5dcaa5',
          'secondary-content': '#04342c',
          accent: '#efb44f',
          'accent-content': '#2a2200',
          neutral: '#1c261f',
          'neutral-content': '#e8e6f0',
          'base-100': '#141c18',
          'base-200': '#1c261f',
          'base-300': '#2a352d',
          'base-content': '#e8e6f0',
          info: '#5dcaa5',
          success: '#0DB376',
          warning: '#efb44f',
          error: '#e24b4a',
          '--rounded-box': '14px',
          '--rounded-btn': '8px',
          '--rounded-badge': '20px',
        },
      },
    ],
    darkTheme: 'pulip',
    logs: false,
  },
};

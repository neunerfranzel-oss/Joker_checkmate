/** @type {import('tailwindcss').Config} */
// Farben über CSS-Variablen → Farbdesigns (Pink/Grün/Blau/Rot) ohne Neu-Kompilieren umschaltbar.
const v = name => `rgb(var(${name}) / <alpha-value>)`;
module.exports = {
  content: ['./index.html', './assets/**/*.js'],
  theme: {
    extend: {
      colors: {
        accent: { DEFAULT: v('--c-accent'), dark: v('--c-accent-dark') },
        ui: { 900: v('--c-ui-900'), 800: v('--c-ui-800'), 700: v('--c-ui-700'), 600: v('--c-ui-600'), 500: v('--c-ui-500') }
      }
    }
  },
  plugins: []
};

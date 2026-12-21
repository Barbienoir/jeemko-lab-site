/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class', '.sombre'],
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Couleurs pilotées par des variables CSS : le mode sombre les inverse (voir index.css)
        ambre: '#F4BD3F', encre: 'rgb(var(--encre) / <alpha-value>)', creme: 'rgb(var(--creme) / <alpha-value>)', citron: 'rgb(var(--citron) / <alpha-value>)',
        pierre: 'rgb(var(--pierre) / <alpha-value>)', gris: 'rgb(var(--gris) / <alpha-value>)', olive: 'rgb(var(--olive) / <alpha-value>)', brun: 'rgb(var(--brun) / <alpha-value>)', glace: 'rgb(var(--glace) / <alpha-value>)', nuit: '#0B121B',
        valide: '#1F7A4D', alerte: '#B3261E',
      },
      boxShadow: {
        verre: '0 1px 2px rgba(14,22,33,.06)',
        lueur: '0 4px 12px -6px rgba(244,189,63,.7)',
      },
      fontFamily: {
        titre: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['Manrope', 'system-ui', 'sans-serif'],
        manuscrite: ['Caveat', 'cursive'], // titre « Avis client » uniquement
      },
    },
  },
  plugins: [],
}

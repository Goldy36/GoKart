/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        gokart: {
          black: "#09090B",
          orange: "#F97316",
          green: "#22C55E",
          cream: "#FFF7ED"
        }
      },
      boxShadow: {
        glow: "0 10px 25px rgba(249, 115, 22, 0.35)"
      }
    }
  },
  plugins: []
};


/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./client/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cyber: "#050510",
        panel: "#0A0A1F",
        neon: "#00F0FF",
        neonpink: "#FF2D95",
        neonpurple: "#A855F7",
        neongreen: "#00FF9D",
        gold: "#D4AF37"
      }
    }
  },
  plugins: []
};

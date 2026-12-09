import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Palette officielle Lukao : Noir anthracite (#1A1D21), Rouge (#E53935), Blanc (#FFFFFF)
        // + nuances neutres gris clair (#F5F6F8 / #E5E7EB) pour bordures et surfaces secondaires
        nuit: {
          DEFAULT: "#1A1D21",
          900: "#111316",
          800: "#252930",
          700: "#343A42",
          600: "#4B525C",
          500: "#646C77",
          400: "#8B939E",
          300: "#B0B7C0",
          200: "#D1D5DB",
          100: "#E5E7EB",
          50: "#F8F7F6",
        },
        anthracite: {
          DEFAULT: "#1A1D21",
          900: "#111316",
          800: "#252930",
          700: "#343A42",
          600: "#4B525C",
          500: "#646C77",
          400: "#8B939E",
          200: "#D1D5DB",
          100: "#E5E7EB",
          50: "#F8F7F6",
        },
        // Rouge (#E53935) réservé aux CTA / états actifs majeurs ; nuances 50/100/700 adoucies en sable & anthracite pour les badges secondaires
        menthe: {
          DEFAULT: "#E53935",
          500: "#E53935",
          600: "#C62828",
          700: "#1A1D21",
          800: "#111316",
          100: "#EBE6E0",
          50: "#F4F1EE",
        },
        rouge: {
          DEFAULT: "#E53935",
          500: "#E53935",
          600: "#C62828",
          700: "#B71C1C",
          800: "#8E1515",
          100: "#FDE8E8",
          50: "#FEF2F2",
        },
        alerte: {
          DEFAULT: "#E53935",
          texte: "#B71C1C",
          50: "#FEF2F2",
        },
        attente: {
          DEFAULT: "#1A1D21",
          texte: "#1A1D21",
          50: "#F5F6F8",
        },
        wave: {
          DEFAULT: "#1A1D21",
          50: "#F5F6F8",
          texte: "#1A1D21",
        },
        orangeMoney: {
          DEFAULT: "#E53935",
          50: "#FEF2F2",
          texte: "#B71C1C",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-jakarta)", "var(--font-inter)", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 3px 0 rgba(26, 29, 33, 0.06), 0 1px 2px -1px rgba(26, 29, 33, 0.06)",
        cardHover: "0 10px 15px -3px rgba(26, 29, 33, 0.10), 0 4px 6px -4px rgba(26, 29, 33, 0.06)",
      },
    },
  },
  plugins: [],
};

export default config;

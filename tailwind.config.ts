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
        nuit: {
          DEFAULT: "#0B1640",
          900: "#070E2A",
          800: "#16224F",
          700: "#24315F",
          600: "#394879",
          500: "#5B6488",
          400: "#8B95B6",
          200: "#C8CEDB",
          100: "#E3E6EF",
          50: "#F5F7FB",
        },
        menthe: {
          DEFAULT: "#3DDC97",
          500: "#3DDC97",
          600: "#2BC583",
          700: "#0F7A4F",
          800: "#0A5737",
          50: "#E9FBF3",
        },
        alerte: {
          DEFAULT: "#D93036",
          texte: "#B4232A",
          50: "#FDECEC",
        },
        attente: {
          DEFAULT: "#F59E0B",
          texte: "#B45309",
          50: "#FEF3E2",
        },
        wave: {
          DEFAULT: "#1DA1F2",
          50: "#EBF5FB",
          texte: "#0A66C2",
        },
        orangeMoney: {
          DEFAULT: "#FF7900",
          50: "#FFF2E6",
          texte: "#C45B00",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-jakarta)", "var(--font-inter)", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 3px 0 rgba(11, 22, 64, 0.05), 0 1px 2px -1px rgba(11, 22, 64, 0.05)",
        cardHover: "0 10px 15px -3px rgba(11, 22, 64, 0.08), 0 4px 6px -4px rgba(11, 22, 64, 0.04)",
      },
    },
  },
  plugins: [],
};

export default config;

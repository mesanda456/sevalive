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
        brand: {
          50: "#eff6ff",
          100: "#dbeafe",
          200: "#bfdbfe",
          500: "#1a73e8",
          600: "#1557b0",
          700: "#0d47a1",
          900: "#0a2540",
        },
        lanka: {
          maroon: "#8d153a",
          gold: "#eb7400",
          teal: "#00534e",
        },
      },
    },
  },
  plugins: [],
};

export default config;

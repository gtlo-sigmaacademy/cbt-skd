import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-plus-jakarta)", "system-ui", "sans-serif"],
      },
      colors: {
        sigma: {
          blue: "#0B4FA3",
          "blue-dark": "#073672",
          orange: "#F58220",
          "orange-light": "#FFA24D",
        },
      },
      boxShadow: {
        "glass-sm":
          "0 4px 16px -2px rgba(15, 23, 42, 0.06), 0 2px 6px -1px rgba(11, 79, 163, 0.04), inset 0 1px 1px rgba(255, 255, 255, 0.65)",
        "glass-md":
          "0 12px 32px -4px rgba(15, 23, 42, 0.08), 0 4px 12px -2px rgba(11, 79, 163, 0.06), inset 0 1px 1px rgba(255, 255, 255, 0.7)",
        "glass-lg":
          "0 24px 48px -12px rgba(15, 23, 42, 0.12), 0 8px 20px -4px rgba(11, 79, 163, 0.08), inset 0 1px 1.5px rgba(255, 255, 255, 0.75)",
        "glass-glow":
          "0 0 0 2px rgba(14, 165, 233, 0.35), 0 8px 24px -4px rgba(11, 79, 163, 0.2)",
      },
      keyframes: {
        "mesh-drift": {
          "0%, 100%": { transform: "translate(0%, 0%) scale(1)" },
          "33%": { transform: "translate(3%, -2%) scale(1.04)" },
          "66%": { transform: "translate(-2%, 3%) scale(0.98)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      animation: {
        "mesh-drift": "mesh-drift 18s ease-in-out infinite",
        shimmer: "shimmer 2s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;

import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#F5F1E7",
        "ink-2": "#FFFFFF",
        "ink-3": "#EDE7D8",
        paper: "#2B322D",
        "paper-dim": "#6E7268",
        gold: "#A8823F",
        "gold-bright": "#8C6A2E",
        sage: "#5C776D",
        clay: "#9C5C4A"
      },
      fontFamily: {
        display: ["'Aref Ruqaa'", "serif"],
        body: ["'IBM Plex Sans Arabic'", "sans-serif"],
        mono: ["'IBM Plex Mono'", "monospace"]
      }
    }
  },
  plugins: []
};
export default config;

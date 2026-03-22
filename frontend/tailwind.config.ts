import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"DM Serif Display"', "serif"],
        body: ['"IBM Plex Sans"', "sans-serif"],
        mono: ['"JetBrains Mono"', "monospace"],
      },
      colors: {
        surface: {
          0: "#0a0c10",
          1: "#11141b",
          2: "#181c26",
          3: "#1f2533",
        },
        accent: {
          warm: "#e8734a",
          cool: "#4a9ee8",
          green: "#4ae87a",
          muted: "#8892a6",
        },
      },
    },
  },
  plugins: [],
};

export default config;

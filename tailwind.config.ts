import type { Config } from "tailwindcss";

// Colors come from CSS variables so the Night and Morning modes can swap them.
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        white: v("c-tx"),
        gray: { 200: v("c-g200"), 300: v("c-g300"), 400: v("c-g400"), 500: v("c-g500") },
        surface: { bg: v("c-bg"), sidebar: v("c-side"), card: v("c-card") },
        income: v("c-inc"),
        expense: v("c-exp"),
        accent: { DEFAULT: v("c-acc"), text: v("c-acct") },
        "on-accent": "#FFFFFF",
      },
    },
  },
  plugins: [],
};

export default config;

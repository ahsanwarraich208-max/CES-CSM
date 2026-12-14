const tailwindConfig = {
  theme: {
    extend: {
      colors: {
        primary: {
          50: "#eff6fc",
          100: "#dceafa",
          200: "#bad5f0",
          300: "#8bb9e1",
          400: "#5797ca",
          500: "#1d64a6",
          600: "#19578f",
          700: "#174a78",
          800: "#153e63",
          900: "#123553",
        },
        secondary: {
          50: "#f8f0f1",
          100: "#f0dfe2",
          200: "#e1c0c6",
          300: "#cc929d",
          400: "#ae5d6c",
          500: "#8b3545",
          600: "#681c2a",
          700: "#571724",
          800: "#46131e",
          900: "#350f17",
        },
        accent: {
          50: "#fff7e8",
          100: "#ffedc2",
          200: "#ffdc87",
          300: "#ffc24b",
          400: "#f9b233",
          500: "#e86a24",
          600: "#1d64a6",
          700: "#8d387c",
          800: "#154b7d",
          900: "#1e4692",
        },
        surface: "#ffffff",
        "surface-muted": "#f4f8fc",
        "brand-gold": "#f9b233",
        "brand-orange": "#e86a24",
        "brand-purple": "#8d387c",
        ink: {
          DEFAULT: "#1d2939",
          muted: "#667085",
        },
      },
      fontFamily: {
        sans: ["var(--font-body)", "Arial", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
      },
      fontSize: {
        h1: ["clamp(3.5rem, 7vw, 4.5rem)", { lineHeight: "1.02", letterSpacing: "-.045em" }],
        h2: ["2.25rem", { lineHeight: "1.12", letterSpacing: "-.035em" }],
        h3: ["1.5rem", { lineHeight: "1.25" }],
        body: ["1.0625rem", { lineHeight: "1.7" }],
      },
      borderRadius: {
        card: "1.5rem",
      },
      boxShadow: {
        card: "0 1px 3px rgba(0,0,0,.06), 0 8px 24px rgba(0,0,0,.08)",
      },
    },
  },
};

export default tailwindConfig;

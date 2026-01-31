module.exports = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,jsx}",
    "./src/components/**/*.{js,jsx}",
    "./src/app/**/*.{js,jsx}",
    "./src/**/*.{js,jsx}",
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        sage: {
          DEFAULT: "#4A6C58",
          dark: "#3A5545",
          light: "#E8F0EB",
        },
        cream: {
          DEFAULT: "#FDFCF8",
          subtle: "#F7F5F0",
        },
        warmText: {
          primary: "#2C3E34",
          secondary: "#5C6F64",
          muted: "#8C9E94",
        },
        // Healthcare UI colors - soft blues and greens
        healthcare: {
          blue: {
            light: "#E3F2FD",
            DEFAULT: "#42A5F5",
            dark: "#1976D2",
          },
          green: {
            light: "#E8F5E9",
            DEFAULT: "#66BB6A",
            dark: "#388E3C",
          },
          teal: {
            light: "#E0F2F1",
            DEFAULT: "#26A69A",
            dark: "#00796B",
          },
        },
        medical: {
          primary: "#2196F3",
          secondary: "#4CAF50",
          background: "#F5F9FC",
          text: "#263238",
          textSecondary: "#546E7A",
          border: "#CFD8DC",
        },
      },
      fontFamily: {
        heading: ["Manrope", "sans-serif"],
        body: ["DM Sans", "sans-serif"],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
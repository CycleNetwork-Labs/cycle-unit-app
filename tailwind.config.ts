import path from "node:path"
import { createRequire } from "node:module"
import { fileURLToPath } from "node:url"

import type { Config } from "tailwindcss"

const require = createRequire(import.meta.url)
const workspaceRoot = fileURLToPath(new URL(".", import.meta.url))
const resolveWorkspaceModule = (moduleId: string) => {
  const searchRoots = [
    "./node_modules",
    "./packages/sdk/node_modules",
    "./apps/playground/node_modules",
    "./apps/admin/node_modules",
  ]

  for (const relativeRoot of searchRoots) {
    try {
      return require.resolve(moduleId, {
        paths: [fileURLToPath(new URL(relativeRoot, import.meta.url))],
      })
    } catch {
      continue
    }
  }

  return require.resolve(moduleId)
}

const tailwindcssAnimate = loadOptionalPlugin("tailwindcss-animate")

const toPosix = (...segments: string[]) =>
  path.join(workspaceRoot, ...segments).replace(/\\/g, "/")

const config: Config = {
  darkMode: ["class"],
  content: [
    toPosix("packages/sdk/src/**/*.{ts,tsx}"),
    toPosix("apps/playground/src/**/*.{ts,tsx,html}"),
    toPosix("apps/admin/src/**/*.{ts,tsx,html}"),
    toPosix("apps/playground/index.html"),
    toPosix("apps/admin/index.html"),
  ],
  theme: {
    extend: {
      colors: {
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
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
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
  plugins: [tailwindcssAnimate],
}

export default config

function loadOptionalPlugin(moduleId: string) {
  try {
    return require(resolveWorkspaceModule(moduleId))
  } catch {
    return () => {}
  }
}

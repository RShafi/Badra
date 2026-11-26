import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,

  // Guardrail 3: src/engine/* is pure deterministic TypeScript — no React/Next, no timers.
  {
    files: ["src/engine/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["react", "react-dom", "react/*", "react-dom/*"], message: "Engines must not import React." },
            { group: ["next", "next/*"], message: "Engines must not import Next.js." },
            { group: ["@/components/*", "@/app/*", "@/store/*"], message: "Engines must not depend on UI or state." },
          ],
        },
      ],
      "no-restricted-globals": [
        "error",
        { name: "setTimeout", message: "Engines must be timer-free." },
        { name: "setInterval", message: "Engines must be timer-free." },
        { name: "window", message: "Engines must not touch the browser." },
        { name: "document", message: "Engines must not touch the browser." },
      ],
      "no-restricted-properties": [
        "error",
        { object: "window", property: "setTimeout", message: "Engines must be timer-free." },
        { object: "window", property: "setInterval", message: "Engines must be timer-free." },
        { object: "globalThis", property: "setTimeout", message: "Engines must be timer-free." },
        { object: "globalThis", property: "setInterval", message: "Engines must be timer-free." },
      ],
    },
  },

  // Guardrail 4: all audio goes through src/lib/audio.ts.
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/lib/audio.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        { selector: "NewExpression[callee.name='Audio']", message: "Use src/lib/audio.ts instead of new Audio()." },
        { selector: "MemberExpression[property.name='speechSynthesis']", message: "Use src/lib/audio.ts instead of speechSynthesis." },
      ],
    },
  },

  // Override default ignores of eslint-config-next.
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);

export default eslintConfig;

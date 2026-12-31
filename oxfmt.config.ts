import { defineConfig } from "oxfmt";

export default defineConfig({
  semi: true,
  singleQuote: false,
  trailingComma: "es5",
  ignorePatterns: [
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "node_modules/**",
    "pnpm-lock.yaml",
    "next-env.d.ts",
  ],
});

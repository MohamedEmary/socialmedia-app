import { defineConfig } from "oxlint";

export default defineConfig({
  plugins: ["eslint", "typescript", "react", "nextjs", "jsx-a11y", "import", "vitest", "oxc"],
  options: {
    typeAware: true,
  },
  ignorePatterns: [".next/**", "out/**", "build/**", "coverage/**", "next-env.d.ts"],
  rules: {
    "react/react-in-jsx-scope": "off",
  },
  overrides: [
    {
      files: ["**/*.test.{ts,tsx}"],
      rules: {
        "nextjs/no-img-element": "off",
      },
    },
  ],
});

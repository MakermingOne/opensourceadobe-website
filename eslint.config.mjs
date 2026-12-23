import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypeScript,
  globalIgnores([
    ".next/**",
    ".open-next/**",
    ".vercel/**",
    ".wrangler/**",
    "out/**",
    "node_modules/**",
    "_temp/**",
    "_knowledge_base/**",
    ".playwright-cli/**",
    "sponsor-kit/.local/**",
    "sponsor-kit/.wrangler/**",
    "output/**",
  ]),
]);

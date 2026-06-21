import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import prettier from "eslint-config-prettier";

// Next 16 removed `next lint`; ESLint 9 runs this flat config directly via the eslint CLI.
// eslint-config-next now ships native flat configs, so no FlatCompat bridge is needed.
const config = [
  { ignores: ["node_modules/**", ".next/**", "coverage/**", "next-env.d.ts", "e2e/**"] },
  ...nextCoreWebVitals,
  prettier, // turn off stylistic rules that fight Prettier
  {
    rules: {
      "@next/next/no-img-element": "off",
    },
  },
];

export default config;

import { defineConfig, configDefaults } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    css: false,
    // Playwright specs live in e2e/ and run via `npm run test:e2e`; keep them out
    // of the Vitest sweep (default include is **/*.{test,spec}.*).
    exclude: [...configDefaults.exclude, "e2e/**"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: [
        "src/**/*.d.ts",
        "src/**/*.{test,spec}.{ts,tsx}",
        "src/test/**",
        "src/components/ui/**",
      ],
      // Locks in the bar reached by this suite (~70% lines/funcs, ~79% branches overall).
      // Set just below the achieved numbers so honest refactors don't trip CI, while a real
      // regression still fails the build.
      thresholds: {
        lines: 66,
        functions: 66,
        branches: 76,
        statements: 66,
        // Critical correctness-bearing modules must stay near-fully covered.
        "src/lib/auth.ts": { lines: 85, functions: 80, branches: 70, statements: 85 },
        "src/lib/api.ts": { lines: 100, functions: 100, branches: 100, statements: 100 },
        "src/hooks/abilities/use-ability.ts": { lines: 100, functions: 100, branches: 100, statements: 100 },
        "src/hooks/use-realtime.ts": { lines: 95, functions: 60, branches: 100, statements: 95 },
        "src/hooks/**/use-*.ts": { lines: 95, functions: 90, branches: 85, statements: 95 },
        // Per-file regression floors for critical view/form/RBAC files: set just below
        // today's achieved coverage so the suite stays green but any drop fails CI.
        "**/format.ts": { lines: 100, functions: 100, branches: 100, statements: 100 },
        "**/data-grid.tsx": { lines: 100, functions: 88, branches: 84, statements: 100 },
        "**/row-actions.tsx": { lines: 100, functions: 100, branches: 100, statements: 100 },
        "**/status-badge.tsx": { lines: 100, functions: 100, branches: 100, statements: 100 },
        "**/page-header.tsx": { lines: 100, functions: 100, branches: 100, statements: 100 },
        "**/staff/permission-dialog.tsx": { lines: 100, functions: 40, branches: 66, statements: 100 },
        "**/staff/permission-matrix.tsx": { lines: 100, functions: 100, branches: 94, statements: 100 },
        "**/members/member-modal.tsx": { lines: 100, functions: 77, branches: 100, statements: 100 },
        "**/rewards/reward-modal.tsx": { lines: 98, functions: 75, branches: 88, statements: 98 },
      },
    },
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});

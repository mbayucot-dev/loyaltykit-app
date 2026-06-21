import { create } from "zustand";
import { persist } from "zustand/middleware";

type Density = "compact" | "comfortable";

type TablePreferencesState = {
  // How tightly rows pack: "comfortable" is the default spacing, "compact" is denser.
  density: Density;
  // Whether reference-code columns are shown across grids.
  showRefCodes: boolean;
  setDensity: (density: Density) => void;
  toggleRefCodes: () => void;
};

// Persisted so a user's grid layout choices survive reloads (localStorage via the persist
// middleware). Keyed under a stable name so the cache is easy to find/clear.
export const useTablePreferencesStore = create<TablePreferencesState>()(
  persist(
    (set) => ({
      density: "comfortable",
      showRefCodes: true,
      setDensity: (density) => set({ density }),
      toggleRefCodes: () => set((s) => ({ showRefCodes: !s.showRefCodes })),
    }),
    { name: "loyaltykit-table-preferences" },
  ),
);

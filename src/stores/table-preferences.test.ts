import { describe, it, expect, beforeEach } from "vitest";
import { useTablePreferencesStore } from "./table-preferences";

// Reset to the documented defaults before each test — the store is a module singleton.
beforeEach(() => useTablePreferencesStore.setState({ density: "comfortable", showRefCodes: true }));

describe("useTablePreferencesStore", () => {
  it("defaults to comfortable density with ref codes shown", () => {
    expect(useTablePreferencesStore.getState()).toMatchObject({
      density: "comfortable",
      showRefCodes: true,
    });
  });

  it("setDensity switches between compact and comfortable", () => {
    useTablePreferencesStore.getState().setDensity("compact");
    expect(useTablePreferencesStore.getState().density).toBe("compact");
    useTablePreferencesStore.getState().setDensity("comfortable");
    expect(useTablePreferencesStore.getState().density).toBe("comfortable");
  });

  it("toggleRefCodes flips the flag each call", () => {
    useTablePreferencesStore.getState().toggleRefCodes();
    expect(useTablePreferencesStore.getState().showRefCodes).toBe(false);
    useTablePreferencesStore.getState().toggleRefCodes();
    expect(useTablePreferencesStore.getState().showRefCodes).toBe(true);
  });

  it("configures persistence under the loyaltykit-table-preferences key", () => {
    expect(useTablePreferencesStore.persist.getOptions().name).toBe("loyaltykit-table-preferences");
  });
});

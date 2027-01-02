import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getCloudSyncChoice,
  setCloudSyncChoice,
} from "../../src/lib/profile/sync-choice";

afterEach(() => vi.unstubAllGlobals());

describe("per-account cloud-sync choices", () => {
  it("persists choices separately for each account", () => {
    const values = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
      },
    });

    expect(getCloudSyncChoice("account-a")).toBeNull();
    setCloudSyncChoice("account-a", "dismissed");
    setCloudSyncChoice("account/b", "enabled");

    expect(getCloudSyncChoice("account-a")).toBe("dismissed");
    expect(getCloudSyncChoice("account/b")).toBe("enabled");
  });

  it("surfaces browser storage failures instead of losing the choice", () => {
    vi.stubGlobal("window", {
      localStorage: {
        getItem: () => {
          throw new Error("blocked");
        },
        setItem: () => {
          throw new Error("blocked");
        },
      },
    });

    expect(() => getCloudSyncChoice("account-a")).toThrow(
      "cloud-sync choice could not be read",
    );
    expect(() => setCloudSyncChoice("account-a", "dismissed")).toThrow(
      "cloud-sync choice could not be saved",
    );
  });
});

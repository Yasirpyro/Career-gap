import type { User } from "firebase/auth";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  profileRequest: vi.fn(),
}));

vi.mock("../../src/lib/auth/client", () => ({
  profileRequest: mocks.profileRequest,
}));

import { syncProfileData } from "../../src/lib/profile/cloud-sync";

const user = { uid: "account-a" } as User;
const localData = new Map<string, string>();

beforeEach(() => {
  localData.clear();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => localData.get(key) ?? null,
      setItem: (key: string, value: string) => localData.set(key, value),
      removeItem: (key: string) => localData.delete(key),
    },
    dispatchEvent: vi.fn(),
  });
  mocks.profileRequest.mockReset();
  mocks.profileRequest.mockResolvedValue({ reports: [] });
});

afterEach(() => vi.unstubAllGlobals());

describe("saved report sync", () => {
  it("does not request PDF metadata or files", async () => {
    await syncProfileData(user);

    expect(mocks.profileRequest).toHaveBeenCalledTimes(1);
    expect(mocks.profileRequest).toHaveBeenCalledWith(user, "/reports");
    expect(
      mocks.profileRequest.mock.calls.some(([, path]) => path === "/cvs"),
    ).toBe(false);
  });
});

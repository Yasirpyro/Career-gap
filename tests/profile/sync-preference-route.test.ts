import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  readJson: vi.fn(),
  profileUser: vi.fn(),
  profileError: vi.fn(),
  runTransaction: vi.fn(),
  set: vi.fn(),
}));

vi.mock("../../src/lib/ai/guards", () => ({
  readJson: mocks.readJson,
}));
vi.mock("../../src/lib/profile/server", () => ({
  ProfileError: class ProfileError extends Error {},
  profileError: mocks.profileError,
  profileUser: mocks.profileUser,
}));

import {
  GET,
  POST,
} from "../../src/app/api/profile/sync/route";

let savedPreference: Record<string, unknown> | null;
const lock = {};

function request(method = "GET", body?: unknown) {
  return new Request("http://localhost/api/profile/sync", {
    method,
    headers: { "content-type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  savedPreference = null;
  const settingReference = {
    get: vi.fn(async () => ({ data: () => savedPreference })),
  };
  mocks.profileUser.mockResolvedValue({
    root: {
      collection: () => ({ doc: () => settingReference }),
    },
    db: { runTransaction: mocks.runTransaction },
    lock,
  });
  mocks.readJson.mockImplementation((input: Request) => input.json());
  mocks.runTransaction.mockImplementation(async (callback) =>
    callback({
      get: async (reference: object) =>
        reference === lock
          ? { exists: false }
          : { data: () => savedPreference },
      set: (_reference: object, value: Record<string, unknown>) => {
        savedPreference = value;
        mocks.set(_reference, value);
      },
    }),
  );
});

describe("cloud-sync account preference", () => {
  it("returns an existing dismissal for this account", async () => {
    savedPreference = { enabled: false, choice: "dismissed", version: 1 };
    const response = await GET(request());

    expect(await response.json()).toMatchObject({
      enabled: false,
      choice: "dismissed",
    });
  });

  it("persists Not now as an account-level choice", async () => {
    const response = await POST(request("POST", { choice: "dismissed" }));

    expect(response.status).toBe(200);
    expect(savedPreference).toMatchObject({
      enabled: false,
      choice: "dismissed",
      version: 1,
    });
    expect(await response.json()).toMatchObject({
      enabled: false,
      choice: "dismissed",
    });
  });

  it("does not overwrite sync already enabled on another device", async () => {
    savedPreference = { enabled: true, choice: "enabled", version: 1 };
    const response = await POST(request("POST", { choice: "dismissed" }));

    expect(await response.json()).toMatchObject({
      enabled: true,
      choice: "enabled",
    });
    expect(mocks.set).not.toHaveBeenCalled();
  });
});

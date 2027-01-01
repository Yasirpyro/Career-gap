import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
const mocks = vi.hoisted(() => ({
  verifyIdToken: vi.fn(),
  rateLimit: vi.fn(),
  readJson: vi.fn((request: Request) => request.json()),
  collection: vi.fn(),
  runTransaction: vi.fn(),
}));
vi.mock("../../src/lib/firebase/admin", () => ({
  adminServices: () => ({
    auth: { verifyIdToken: mocks.verifyIdToken },
    db: {
      collection: mocks.collection,
      runTransaction: mocks.runTransaction,
    },
  }),
}));
vi.mock("../../src/lib/ai/guards", () => ({
  rateLimit: mocks.rateLimit,
  readJson: mocks.readJson,
}));
import { POST } from "../../src/app/api/profile/cvs/route";

const now = "2026-01-01T00:00:00.000Z";
let consentEnabled = false;
let stored: Map<string, Record<string, unknown>>;
let lockRef: { get: ReturnType<typeof vi.fn> };
let rootRef: { collection: ReturnType<typeof vi.fn> };
let setTransactionValue: ReturnType<typeof vi.fn>;

function request(cvs: unknown[]) {
  return new Request("http://localhost/api/profile/cvs", {
    method: "POST",
    headers: {
      authorization: "Bearer valid",
      "content-type": "application/json",
    },
    body: JSON.stringify({ cvs }),
  });
}

function inputCv(id: string) {
  return {
    id,
    name: "resume.pdf",
    size: 1024,
    savedAt: now,
    text: "Confirmed resume text",
  };
}

function existingCv(slot: number) {
  return {
    ...inputCv(String(slot).padStart(64, "0")),
    slot,
    status: "ready",
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  consentEnabled = true;
  stored = new Map();
  lockRef = { get: vi.fn().mockResolvedValue({ exists: false }) };
  const consentRef = {
    get: vi.fn().mockImplementation(async () => ({
      data: () => ({ enabled: consentEnabled }),
    })),
  };
  rootRef = {
    collection: vi.fn((name: string) => {
      if (name === "settings")
        return { doc: () => consentRef };
      return {
        doc: (id: string) => ({ id }),
      };
    }),
  };
  mocks.collection.mockImplementation((name: string) => ({
    doc: () => (name === "profileLocks" ? lockRef : rootRef),
  }));
  mocks.verifyIdToken.mockResolvedValue({ uid: "owner-a" });
  setTransactionValue = vi.fn((reference, value) =>
    stored.set(reference.id, value),
  );
  mocks.runTransaction.mockImplementation(async (callback) =>
    callback({
      get: async (reference: { id?: string }) => {
        if (reference === lockRef)
          return { exists: false, data: () => undefined };
        const value = stored.get(String(reference.id));
        return {
          exists: value !== undefined,
          data: () => value,
          ref: reference,
        };
      },
      set: setTransactionValue,
      delete: vi.fn(),
    }),
  );
});

describe("cloud PDF sync authorization and quota", () => {
  it("requires explicit account-sync consent before reserving a PDF", async () => {
    consentEnabled = false;
    const response = await POST(request([inputCv("a".repeat(64))]));
    expect(response.status).toBe(403);
    expect(mocks.runTransaction).not.toHaveBeenCalled();
  });

  it("reserves an owner-scoped slot for a consented user", async () => {
    const response = await POST(request([inputCv("a".repeat(64))]));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      cvs: [
        {
          id: "a".repeat(64),
          slot: 0,
          status: "pending",
        },
      ],
    });
    expect(mocks.collection).toHaveBeenCalledWith("profiles");
    expect(setTransactionValue).toHaveBeenCalledOnce();
  });

  it("rejects a PDF when all ten server-controlled slots are occupied", async () => {
    for (let slot = 0; slot < 10; slot++)
      stored.set(String(slot), existingCv(slot));
    const response = await POST(request([inputCv("f".repeat(64))]));
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({
      message: expect.stringContaining("10 synced PDF CVs"),
    });
    expect(setTransactionValue).not.toHaveBeenCalled();
  });
});

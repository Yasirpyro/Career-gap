import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
const mocks = vi.hoisted(() => ({
  verifyIdToken: vi.fn(),
  deleteUser: vi.fn(),
  recursiveDelete: vi.fn(),
  doc: vi.fn(),
  collection: vi.fn(),
  lockGet: vi.fn(),
  lockSet: vi.fn(),
  entryDelete: vi.fn(),
  transactionGet: vi.fn(),
  transactionSet: vi.fn(),
  runTransaction: vi.fn(),
}));
vi.mock("../../src/lib/firebase/admin", () => ({
  adminServices: () => ({
    auth: { verifyIdToken: mocks.verifyIdToken, deleteUser: mocks.deleteUser },
    db: {
      collection: mocks.collection,
      recursiveDelete: mocks.recursiveDelete,
      runTransaction: mocks.runTransaction,
    },
  }),
}));
vi.mock("../../src/lib/ai/guards", () => ({
  rateLimit: vi.fn(),
  readJson: (request: Request) => request.json(),
}));
import { profileUser } from "../../src/lib/profile/server";
import { DELETE } from "../../src/app/api/profile/account/route";
import {
  POST as saveProject,
  DELETE as deleteProject,
} from "../../src/app/api/profile/projects/route";
const request = () =>
  new Request("http://localhost/api/profile/account", {
    method: "DELETE",
    headers: { authorization: "Bearer valid" },
  });
beforeEach(() => {
  vi.clearAllMocks();
  mocks.collection.mockReturnValue({ doc: mocks.doc });
  mocks.doc.mockImplementation((uid: string) => ({
    id: uid,
    get: mocks.lockGet,
    set: mocks.lockSet,
    collection: () => ({
      doc: (id: string) => ({ id, delete: () => mocks.entryDelete(uid, id) }),
    }),
  }));
  mocks.lockGet.mockResolvedValue({ exists: false });
  mocks.lockSet.mockResolvedValue(undefined);
  mocks.entryDelete.mockResolvedValue(undefined);
  mocks.transactionGet.mockResolvedValue({
    exists: false,
    data: () => undefined,
  });
  mocks.runTransaction.mockImplementation(async (callback) =>
    callback({ get: mocks.transactionGet, set: mocks.transactionSet }),
  );
  mocks.verifyIdToken.mockResolvedValue({
    uid: "owner-a",
    auth_time: Date.now() / 1000,
  });
  mocks.recursiveDelete.mockResolvedValue(undefined);
  mocks.deleteUser.mockResolvedValue(undefined);
});
describe("profile authentication and ownership", () => {
  it("rejects anonymous access before database access", async () => {
    await expect(
      profileUser(new Request("http://localhost/api/profile")),
    ).rejects.toThrow("Sign in");
    expect(mocks.collection).not.toHaveBeenCalled();
  });
  it("uses authenticated ownership regardless of submitted identifiers", async () => {
    await profileUser(
      new Request("http://localhost/api/profile?uid=other-user", {
        headers: { authorization: "Bearer valid" },
      }),
    );
    expect(mocks.doc).toHaveBeenCalledWith("owner-a");
    expect(mocks.verifyIdToken).toHaveBeenCalledWith("valid", true);
  });
  it("rejects expired tokens", async () => {
    mocks.verifyIdToken.mockRejectedValue(new Error("expired"));
    await expect(profileUser(request())).rejects.toThrow("session expired");
  });
  it("requires recent sign-in for account deletion", async () => {
    mocks.verifyIdToken.mockResolvedValue({ uid: "owner-a", auth_time: 0 });
    expect((await DELETE(request())).status).toBe(401);
    expect(mocks.recursiveDelete).not.toHaveBeenCalled();
  });
  it("preserves authentication when cloud deletion fails and supports retries", async () => {
    mocks.recursiveDelete.mockRejectedValueOnce(new Error("offline"));
    expect((await DELETE(request())).status).toBe(503);
    expect(mocks.deleteUser).not.toHaveBeenCalled();
    expect((await DELETE(request())).status).toBe(200);
    expect(mocks.deleteUser).toHaveBeenCalledWith("valid");
  });
});

describe("profile mutation isolation", () => {
  it("deletes only the authenticated user's project", async () => {
    await deleteProject(
      new Request(
        "http://localhost/api/profile/projects?id=project-1&uid=owner-b",
        { method: "DELETE", headers: { authorization: "Bearer valid" } },
      ),
    );
    expect(mocks.entryDelete).toHaveBeenCalledWith("owner-a", "project-1");
    mocks.verifyIdToken.mockResolvedValue({
      uid: "owner-b",
      auth_time: Date.now() / 1000,
    });
    await deleteProject(
      new Request("http://localhost/api/profile/projects?id=project-1", {
        method: "DELETE",
        headers: { authorization: "Bearer valid" },
      }),
    );
    expect(mocks.entryDelete).toHaveBeenLastCalledWith("owner-b", "project-1");
  });
  it("blocks a write authorized before account deletion began", async () => {
    mocks.transactionGet.mockResolvedValue({ exists: true });
    const response = await saveProject(
      new Request("http://localhost/api/profile/projects", {
        method: "POST",
        headers: {
          authorization: "Bearer valid",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          title: "Project",
          description: "Built an application",
          url: "",
          skills: ["React"],
        }),
      }),
    );
    expect(response.status).toBe(409);
    expect(mocks.transactionSet).not.toHaveBeenCalled();
  });
  it("retains an account deletion tombstone before deleting data", async () => {
    expect((await DELETE(request())).status).toBe(200);
    expect(mocks.lockSet).toHaveBeenCalledWith({
      deleting: true,
      account: true,
    });
    expect(mocks.deleteUser).toHaveBeenCalledWith("valid");
    expect(mocks.lockSet.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.recursiveDelete.mock.invocationCallOrder[0],
    );
  });
  it("blocks stale requests when a tombstone exists", async () => {
    mocks.lockGet.mockResolvedValue({ exists: true });
    await expect(profileUser(request())).rejects.toThrow(
      "deletion is in progress",
    );
  });
});

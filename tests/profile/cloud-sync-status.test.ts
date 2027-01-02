import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CLOUD_SYNC_STATUS_EVENT,
  dispatchCloudSyncStatus,
} from "../../src/lib/profile/cloud-sync";

describe("cloud sync status events", () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    { uid: "account-a", state: "syncing" },
    { uid: "account-a", state: "synced" },
    { uid: "account-a", state: "failed", message: "Upload failed." },
  ] as const)("dispatches the $state state for the matching account", (detail) => {
    const dispatchEvent = vi.fn();
    vi.stubGlobal("window", { dispatchEvent });

    dispatchCloudSyncStatus(detail);

    expect(dispatchEvent).toHaveBeenCalledOnce();
    expect(dispatchEvent.mock.calls[0][0]).toMatchObject({
      type: CLOUD_SYNC_STATUS_EVENT,
      detail,
    });
  });
});

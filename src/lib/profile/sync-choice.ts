export type CloudSyncChoice = "enabled" | "dismissed";

const KEY_PREFIX = "careergap.cloud-sync-choice.v1.";

export function getCloudSyncChoice(uid: string): CloudSyncChoice | null {
  let value: string | null;
  try {
    value = window.localStorage.getItem(`${KEY_PREFIX}${encodeURIComponent(uid)}`);
  } catch {
    throw new Error("Your cloud-sync choice could not be read. Allow browser storage, then retry.");
  }
  if (value === null) return null;
  if (value === "enabled" || value === "dismissed") return value;
  throw new Error("Your saved cloud-sync choice is invalid. Clear this site's browser storage, then retry.");
}

export function setCloudSyncChoice(
  uid: string,
  choice: CloudSyncChoice,
): void {
  try {
    window.localStorage.setItem(
      `${KEY_PREFIX}${encodeURIComponent(uid)}`,
      choice,
    );
  } catch {
    throw new Error("Your cloud-sync choice could not be saved. Allow browser storage, then retry.");
  }
}

export function authErrorMessage(error: unknown): string {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String(error.code)
      : "";
  switch (code) {
    case "auth/unauthorized-domain":
      return "Google sign-in is not enabled for this website yet. Add this site's domain in Firebase Authentication settings.";
    case "auth/popup-blocked":
      return "Your browser blocked the Google sign-in popup. Allow popups or site storage for this site, then retry.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Google sign-in closed before completion. Select Continue with Google to try again.";
    case "auth/operation-not-allowed":
      return "Google sign-in is not enabled yet. Enable the Google provider in Firebase Authentication.";
    case "auth/invalid-api-key":
    case "auth/configuration-not-found":
    case "auth/invalid-auth-domain":
      return "Google sign-in configuration is incomplete. Check the Firebase web settings and redeploy.";
    case "auth/network-request-failed":
      return "Google sign-in could not connect. Check your connection and browser privacy settings, then retry.";
    case "auth/web-storage-unsupported":
      return "Google sign-in needs browser storage. Allow site storage or try a regular browser window.";
    default:
      return "Sign-in did not complete. Please retry and allow the Google popup.";
  }
}

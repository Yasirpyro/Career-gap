import "server-only";
import {
  Auth,
  ServiceAccountCredential,
  type EmulatorEnv,
  type FirebaseIdToken,
  type KeyStorer,
} from "firebase-auth-cloudflare-workers";
import {
  cert,
  getApps,
  initializeApp,
} from "@ljoukov/firebase-admin-cloudflare/app";
import {
  DocumentReference,
  Firestore,
  type CollectionReference,
  type DocumentData,
  type Transaction,
} from "@ljoukov/firebase-admin-cloudflare/firestore";

type ProfileAuth = {
  verifyIdToken(
    idToken: string,
    checkRevoked: boolean,
  ): Promise<FirebaseIdToken>;
  deleteUser(idToken: string): Promise<void>;
};

type ProfileDatabase = {
  collection<T extends DocumentData = DocumentData>(
    path: string,
  ): CollectionReference<T>;
  runTransaction<T>(
    updateFn: (transaction: Transaction) => Promise<T>,
  ): Promise<T>;
  recursiveDelete(reference: DocumentReference): Promise<void>;
};

type AdminServices = {
  auth: ProfileAuth;
  db: ProfileDatabase;
};

class MemoryKeyStore implements KeyStorer {
  private value: unknown = null;
  private expiresAt = 0;

  async get<ExpectedValue = unknown>(): Promise<ExpectedValue | null> {
    if (Date.now() >= this.expiresAt) return null;
    return this.value as ExpectedValue;
  }

  async put(value: string, expirationTtl: number): Promise<void> {
    this.value = JSON.parse(value) as unknown;
    this.expiresAt = Date.now() + expirationTtl * 1000;
  }
}

let cachedServices: AdminServices | undefined;

function deleteAuthUser(idToken: string, emulatorHost?: string) {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();
  if (!apiKey && !emulatorHost)
    throw new Error("Firebase client API key is not configured.");

  const endpoint = emulatorHost
    ? `http://${emulatorHost}/identitytoolkit.googleapis.com/v1/accounts:delete`
    : "https://identitytoolkit.googleapis.com/v1/accounts:delete";
  const key = apiKey || "fake-api-key";

  return fetch(`${endpoint}?key=${encodeURIComponent(key)}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ idToken }),
  }).then((response) => {
    if (!response.ok)
      throw new Error(
        `Firebase account deletion failed with status ${response.status}.`,
      );
  });
}

async function deleteDocumentTree(
  reference: DocumentReference,
  firestore: Firestore,
): Promise<void> {
  for (const collection of await reference.listCollections()) {
    while (true) {
      const snapshot = await collection.limit(450).get();
      if (snapshot.empty) break;

      for (let index = 0; index < snapshot.docs.length; index += 25) {
        const page = snapshot.docs.slice(index, index + 25);
        const batch = firestore.batch();
        const nestedDocuments: DocumentReference[] = [];

        for (const document of page) {
          if ((await document.ref.listCollections()).length > 0) {
            nestedDocuments.push(document.ref);
          } else {
            batch.delete(document.ref);
          }
        }

        if (nestedDocuments.length > 0)
          await Promise.all(
            nestedDocuments.map((document) =>
              deleteDocumentTree(document, firestore),
            ),
          );
        if (page.length > nestedDocuments.length) await batch.commit();
      }
    }
  }

  await reference.delete();
}

export function adminServices(): AdminServices {
  if (cachedServices) return cachedServices;

  const projectId =
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) throw new Error("Firebase is not configured.");

  const authEmulatorHost =
    process.env.FIREBASE_AUTH_EMULATOR_HOST?.trim() || undefined;
  const firestoreEmulatorHost =
    process.env.FIRESTORE_EMULATOR_HOST?.trim() || undefined;
  const isDemoProject = projectId.startsWith("demo-");

  if ((authEmulatorHost || firestoreEmulatorHost) && !isDemoProject)
    throw new Error("Firebase emulators require a demo-* project ID.");
  if (authEmulatorHost?.includes("://"))
    throw new Error("FIREBASE_AUTH_EMULATOR_HOST must be a host and port.");

  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(
    /\\n/g,
    "\n",
  );
  if (Boolean(clientEmail) !== Boolean(privateKey))
    throw new Error("Both Firebase service account credentials are required.");

  const hasServiceAccount = Boolean(clientEmail && privateKey);
  if (!hasServiceAccount && !authEmulatorHost)
    throw new Error("Firebase service account credentials are not configured.");

  const serviceAccount = {
    projectId,
    clientEmail:
      clientEmail || `firebase-adminsdk@${projectId}.iam.gserviceaccount.com`,
    privateKey: privateKey || "",
  };
  const authCredential = hasServiceAccount
    ? new ServiceAccountCredential(
        JSON.stringify({
          project_id: serviceAccount.projectId,
          client_email: serviceAccount.clientEmail,
          private_key: serviceAccount.privateKey,
        }),
      )
    : undefined;
  const app =
    getApps().find((candidate) => candidate.name === "careergap-admin") ||
    initializeApp(
      { projectId, credential: cert(serviceAccount) },
      "careergap-admin",
    );
  const firestoreBaseUrl = firestoreEmulatorHost
    ? firestoreEmulatorHost.includes("://")
      ? firestoreEmulatorHost.replace(/\/+$/, "")
      : `http://${firestoreEmulatorHost}`
    : "https://firestore.googleapis.com";
  const firestore = new Firestore({
    app,
    baseUrl: firestoreBaseUrl,
  });
  const firebaseAuth = Auth.getOrInitialize(
    projectId,
    new MemoryKeyStore(),
    authCredential,
  );
  const emulatorEnv: EmulatorEnv | undefined = authEmulatorHost
    ? { FIREBASE_AUTH_EMULATOR_HOST: authEmulatorHost }
    : undefined;

  cachedServices = {
    auth: {
      verifyIdToken: (idToken, checkRevoked) =>
        firebaseAuth.verifyIdToken(
          idToken,
          checkRevoked && !authEmulatorHost,
          emulatorEnv,
        ),
      deleteUser: (idToken) => deleteAuthUser(idToken, authEmulatorHost),
    },
    db: {
      collection: <T extends DocumentData = DocumentData>(path: string) =>
        firestore.collection<T>(path),
      runTransaction: <T>(
        updateFn: (transaction: Transaction) => Promise<T>,
      ) => firestore.runTransaction(updateFn),
      recursiveDelete: (reference) =>
        deleteDocumentTree(reference, firestore),
    },
  };

  return cachedServices;
}

import type { Auth } from 'firebase/auth';
import type { Database } from 'firebase/database';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyPlaceholder",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "placeholder.firebaseapp.com",
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL || "https://placeholder-default-rtdb.firebaseio.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "placeholder",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "placeholder.appspot.com",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "123456789",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:123456789:web:placeholder",
};

export interface MultiplayerFirebase {
  auth: Auth;
  rtdb: Database;
  signInAnonymously: typeof import('firebase/auth').signInAnonymously;
  ref: typeof import('firebase/database').ref;
  set: typeof import('firebase/database').set;
  get: typeof import('firebase/database').get;
  update: typeof import('firebase/database').update;
  onValue: typeof import('firebase/database').onValue;
  off: typeof import('firebase/database').off;
}

let cachedPromise: Promise<MultiplayerFirebase> | null = null;

/**
 * Lazily loads only the Firebase modules needed for online multiplayer
 * (app, auth, and Realtime Database — Firestore is intentionally excluded).
 * Keeps `/` and solo `/game` completely free of Firebase SDK bloat.
 */
export function getMultiplayerFirebase(): Promise<MultiplayerFirebase> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Firebase multiplayer is client-only'));
  }
  if (!cachedPromise) {
    cachedPromise = Promise.all([
      import('firebase/app'),
      import('firebase/auth'),
      import('firebase/database'),
    ]).then(([appMod, authMod, dbMod]) => {
      const app = appMod.getApps().length
        ? appMod.getApp()
        : appMod.initializeApp(firebaseConfig);
      return {
        auth: authMod.getAuth(app),
        rtdb: dbMod.getDatabase(app),
        signInAnonymously: authMod.signInAnonymously,
        ref: dbMod.ref,
        set: dbMod.set,
        get: dbMod.get,
        update: dbMod.update,
        onValue: dbMod.onValue,
        off: dbMod.off,
      };
    });
    cachedPromise.catch(() => {
      cachedPromise = null;
    });
  }
  return cachedPromise;
}

import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, Firestore, initializeFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase App singleton
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Initialize Firestore with custom databaseId if configured in firebase-applet-config.json
// and always enable ignoreUndefinedProperties to prevent setDoc crashes
const databaseId = (firebaseConfig as any).firestoreDatabaseId;

let firestoreInstance: Firestore;
try {
  firestoreInstance = databaseId
    ? initializeFirestore(app, { ignoreUndefinedProperties: true }, databaseId)
    : initializeFirestore(app, { ignoreUndefinedProperties: true });
} catch (e) {
  firestoreInstance = databaseId
    ? getFirestore(app, databaseId)
    : getFirestore(app);
}

export const db: Firestore = firestoreInstance;
export const FIREBASE_CONFIG = firebaseConfig;

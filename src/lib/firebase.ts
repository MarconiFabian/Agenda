import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore, initializeFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = (firebaseConfig as any).firestoreDatabaseId 
  ? initializeFirestore(app, { databaseId: (firebaseConfig as any).firestoreDatabaseId } as any)
  : getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

// Standard prompt selection to force Google to show account selector if desired
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

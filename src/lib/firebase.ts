import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
  onAuthStateChanged,
  User
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  collection,
  serverTimestamp
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId || undefined);

// Providers
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  favoriteTeams: string[];
  role: 'user' | 'admin';
  createdAt?: any;
  updatedAt?: any;
}

// User document helpers
export async function syncUserProfile(user: User): Promise<UserProfile> {
  const userRef = doc(db, 'users', user.uid);
  const snap = await getDoc(userRef);

  if (snap.exists()) {
    const data = snap.data() as UserProfile;
    // Update last seen if needed
    await updateDoc(userRef, {
      displayName: user.displayName || data.displayName,
      photoURL: user.photoURL || data.photoURL,
      updatedAt: serverTimestamp()
    });
    return {
      ...data,
      displayName: user.displayName || data.displayName,
      photoURL: user.photoURL || data.photoURL
    };
  } else {
    // New user initial profile
    const newProfile: UserProfile = {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName || user.email?.split('@')[0] || 'Torcedor',
      photoURL: user.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.uid}`,
      favoriteTeams: ['Flamengo', 'Palmeiras', 'Real Madrid'],
      role: user.email?.includes('admin') ? 'admin' : 'user',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    await setDoc(userRef, newProfile);
    return newProfile;
  }
}

// Authentication Service Functions
export async function loginWithGoogle(): Promise<{ user: User; profile: UserProfile }> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const profile = await syncUserProfile(result.user);
    return { user: result.user, profile };
  } catch (error: any) {
    if (error.code === 'auth/popup-blocked' || error.code === 'auth/popup-closed-by-user') {
      // Fallback to redirect if popup is blocked
      await signInWithRedirect(auth, googleProvider);
      throw new Error('Redirecionando para login com Google...');
    }
    throw error;
  }
}

export async function loginWithEmailPassword(email: string, pass: string): Promise<{ user: User; profile: UserProfile }> {
  const result = await signInWithEmailAndPassword(auth, email.trim(), pass);
  const profile = await syncUserProfile(result.user);
  return { user: result.user, profile };
}

export async function registerWithEmailPassword(
  email: string,
  pass: string,
  displayName: string
): Promise<{ user: User; profile: UserProfile }> {
  const result = await createUserWithEmailAndPassword(auth, email.trim(), pass);
  if (displayName.trim()) {
    await updateProfile(result.user, { displayName: displayName.trim() });
  }
  const profile = await syncUserProfile(result.user);
  return { user: result.user, profile };
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

export async function updateUserFavorites(uid: string, favoriteTeams: string[]): Promise<void> {
  const userRef = doc(db, 'users', uid);
  await updateDoc(userRef, {
    favoriteTeams,
    updatedAt: serverTimestamp()
  });
}

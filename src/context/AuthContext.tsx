import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import {
  auth,
  UserProfile,
  syncUserProfile,
  loginWithGoogle as fbLoginWithGoogle,
  loginWithEmailPassword as fbLoginWithEmail,
  registerWithEmailPassword as fbRegisterWithEmail,
  sendPasswordReset as fbSendPasswordReset,
  logoutUser as fbLogoutUser,
  updateUserFavorites
} from '../lib/firebase';

export type AuthModalTab = 'login' | 'register' | 'forgot';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAuthModalOpen: boolean;
  authModalTab: AuthModalTab;
  openAuthModal: (tab?: AuthModalTab) => void;
  closeAuthModal: () => void;
  setAuthModalTab: (tab: AuthModalTab) => void;
  loginGoogle: () => Promise<void>;
  loginEmail: (email: string, pass: string) => Promise<void>;
  registerEmail: (email: string, pass: string, name: string) => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  updateFavorites: (teams: string[]) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalTab, setAuthModalTab] = useState<AuthModalTab>('login');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        try {
          const userProf = await syncUserProfile(currentUser);
          setProfile(userProf);
        } catch (e) {
          console.warn('Error loading user profile from Firestore:', e);
          setProfile({
            uid: currentUser.uid,
            email: currentUser.email,
            displayName: currentUser.displayName || 'Torcedor',
            photoURL: currentUser.photoURL,
            favoriteTeams: [],
            role: 'user'
          });
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const openAuthModal = (tab: AuthModalTab = 'login') => {
    setAuthModalTab(tab);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const loginGoogle = async () => {
    const res = await fbLoginWithGoogle();
    setUser(res.user);
    setProfile(res.profile);
    setIsAuthModalOpen(false);
  };

  const loginEmail = async (email: string, pass: string) => {
    const res = await fbLoginWithEmail(email, pass);
    setUser(res.user);
    setProfile(res.profile);
    setIsAuthModalOpen(false);
  };

  const registerEmail = async (email: string, pass: string, name: string) => {
    const res = await fbRegisterWithEmail(email, pass, name);
    setUser(res.user);
    setProfile(res.profile);
    setIsAuthModalOpen(false);
  };

  const forgotPassword = async (email: string) => {
    await fbSendPasswordReset(email);
  };

  const logout = async () => {
    await fbLogoutUser();
    setUser(null);
    setProfile(null);
  };

  const updateFavorites = async (teams: string[]) => {
    if (!user) return;
    try {
      await updateUserFavorites(user.uid, teams);
      if (profile) {
        setProfile({ ...profile, favoriteTeams: teams });
      }
    } catch (e) {
      console.warn('Error saving favorite teams to Firestore:', e);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isAuthModalOpen,
        authModalTab,
        openAuthModal,
        closeAuthModal,
        setAuthModalTab,
        loginGoogle,
        loginEmail,
        registerEmail,
        forgotPassword,
        logout,
        updateFavorites
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

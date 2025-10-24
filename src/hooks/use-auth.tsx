'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { 
    useUser as useFirebaseUser, 
    useAuth as useFirebaseAuth, 
    useFirestore,
    useMemoFirebase,
} from '@/firebase';
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    User as FirebaseUser,
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import type { User, UserRole } from '@/lib/types';
import { useDoc } from '@/firebase/firestore/use-doc';

interface AuthContextType {
  user: User | null;
  firebaseUser: FirebaseUser | null;
  signup: (name: string, email: string, password: string, role: UserRole) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const { user: firebaseUser, isUserLoading: isFirebaseUserLoading } = useFirebaseUser();
  const auth = useFirebaseAuth();
  const firestore = useFirestore();
  const router = useRouter();
  const pathname = usePathname();
  const [appUser, setAppUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !firebaseUser) return null;
    return doc(firestore, 'users', firebaseUser.uid);
  }, [firestore, firebaseUser]);
  
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<User>(userDocRef);

  useEffect(() => {
    setIsLoading(isFirebaseUserLoading || isProfileLoading);
    if (!isFirebaseUserLoading && !isProfileLoading) {
      if (firebaseUser && userProfile) {
        // If kiosk user is created for the first time, create a kiosk doc
        if (userProfile.role === 'kiosk') {
          const kioskDocRef = doc(firestore, 'kiosks', firebaseUser.uid);
          getDoc(kioskDocRef).then(kioskDoc => {
            if(!kioskDoc.exists()) {
              const name = userProfile.id === 'kiosk-1' ? 'aditya 2' : userProfile.id === 'kiosk-2' ? 'Pranav K' : userProfile.name;
              setDoc(kioskDocRef, { 
                id: firebaseUser.uid,
                name: name,
                location: 'Default Location',
                openingTime: null,
                closingTime: null,
                openingPhoto: null,
                closingPhoto: null,
              });
            }
          })
        }
        setAppUser(userProfile);
      } else {
        setAppUser(null);
      }
    }
  }, [isFirebaseUserLoading, isProfileLoading, firebaseUser, userProfile, firestore]);

  const signup = async (name: string, email: string, password: string, role: UserRole) => {
    if (!auth || !firestore) throw new Error("Firebase not initialized");
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const { user } = userCredential;

    const newUser: User = {
      id: user.uid,
      name,
      email: user.email!,
      role,
    };
    
    await setDoc(doc(firestore, "users", user.uid), {
        ...newUser,
        createdAt: serverTimestamp()
    });

    setAppUser(newUser);
    router.push(`/${role}`);
  };

  const login = async (email: string, password: string) => {
     if (!auth) throw new Error("Firebase not initialized");
    await signInWithEmailAndPassword(auth, email, password);
    // onAuthStateChanged will handle the rest
  };

  const logout = useCallback(() => {
    if (!auth) return;
    signOut(auth).then(() => {
        setAppUser(null);
        router.push('/');
    });
  }, [auth, router]);
  
  // Redirect logic
  useEffect(() => {
    if (!isLoading && !appUser && !['/', '/signup'].includes(pathname)) {
      router.push('/');
    }
    if (!isLoading && appUser && (pathname === '/' || pathname === '/signup')) {
      router.push(`/${appUser.role}`);
    }
  }, [isLoading, appUser, pathname, router]);


  return (
    <AuthContext.Provider value={{ user: appUser, firebaseUser, signup, login, logout, isAuthenticated: !!appUser, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

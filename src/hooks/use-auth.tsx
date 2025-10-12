'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import type { User, UserRole } from '@/lib/types';

interface AuthContextType {
  user: User | null;
  login: (role: UserRole) => void;
  logout: () => void;
  isAuthenticated: boolean;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const users: Record<UserRole, User> = {
  kiosk: { id: 'user-kiosk-01', name: 'Kiosk Seller', email: 'kiosk@nandan.com', role: 'kiosk' },
  factory: { id: 'user-factory-01', name: 'Factory Manager', email: 'factory@nandan.com', role: 'factory' },
  owner: { id: 'user-owner-01', name: 'Shop Owner', email: 'owner@nandan.com', role: 'owner' },
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem('nandan-user');
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
    } catch (error) {
      console.error('Failed to parse user from localStorage', error);
      localStorage.removeItem('nandan-user');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = (role: UserRole) => {
    const userToLogin = users[role];
    setUser(userToLogin);
    localStorage.setItem('nandan-user', JSON.stringify(userToLogin));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('nandan-user');
    router.push('/');
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user, isLoading }}>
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

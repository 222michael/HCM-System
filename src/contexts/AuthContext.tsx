import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { useToast } from '../components/ui/toast';
import { showConfirmDialog } from '../components/ui/dialog';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  role: 'employee' | 'admin';
  timezone: string;
  employeeId?: string;  // Optional since it might be generated on first punch
  schedule: {
    startTime: string; // HH:MM format
    endTime: string;   // HH:MM format
  };
  createdAt: Date;
}

interface AuthContextType {
  currentUser: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  signup: (email: string, password: string, fullName: string, role?: 'employee' | 'admin') => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  logoutWithConfirmation: () => Promise<void>;
  refreshUserProfile: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const signup = async (email: string, password: string, fullName: string, role: 'employee' | 'admin' = 'employee') => {
    try {
      const { user } = await createUserWithEmailAndPassword(auth, email, password);
      
      // Parse first and last name
      const nameParts = fullName.trim().split(' ');
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '';
      
      // Generate employee ID
      const employeeId = `EMP${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`;
      
      // Create user profile in Firestore with new schema
      const userProfileData = {
        userId: user.uid,
        email,
        firstName,
        lastName,
        role,
        employeeId,
        shift: {
          start: '09:00',
          end: '17:00'
        },
        status: 'active' as const,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      await setDoc(doc(db, 'users', user.uid), userProfileData);
      
      // Update userProfile to match old interface for compatibility
      setUserProfile({
        uid: user.uid,
        fullName,
        email,
        role,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        schedule: {
          startTime: '09:00',
          endTime: '17:00'
        },
        createdAt: new Date()
      });
      
      showToast({
        type: 'success',
        title: 'Account Created',
        message: `Welcome to the team, ${fullName}! Your account has been successfully created with Employee ID: ${employeeId}`
      });
    } catch (error: any) {
      console.error('Signup error:', error);
      showToast({
        type: 'error',
        title: 'Registration Failed',
        message: error.message || 'Failed to create account. Please try again.'
      });
      throw error;
    }
  };

  const login = async (email: string, password: string) => {
    try {
      await signInWithEmailAndPassword(auth, email, password);
      showToast({
        type: 'success',
        title: 'Login Successful',
        message: 'Welcome back! You have been successfully logged in.'
      });
    } catch (error: any) {
      console.error('Login error:', error);
      let errorMessage = 'Failed to login. Please try again.';
      
      if (error.code === 'auth/user-not-found') {
        errorMessage = 'No account found with this email address.';
      } else if (error.code === 'auth/wrong-password') {
        errorMessage = 'Incorrect password. Please try again.';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Invalid email address format.';
      } else if (error.code === 'auth/user-disabled') {
        errorMessage = 'This account has been disabled.';
      }
      
      showToast({
        type: 'error',
        title: 'Login Failed',
        message: errorMessage
      });
      throw error;
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      setUserProfile(null);
      showToast({
        type: 'info',
        title: 'Logged Out',
        message: 'You have been successfully logged out. See you soon!'
      });
    } catch (error: any) {
      console.error('Logout error:', error);
      showToast({
        type: 'error',
        title: 'Logout Failed',
        message: 'Failed to logout. Please try again.'
      });
      throw error;
    }
  };

  const logoutWithConfirmation = async () => {
    try {
      const confirmed = await showConfirmDialog({
        title: 'Confirm Logout',
        description: 'Are you sure you want to logout? Any unsaved changes will be lost.',
        confirmText: 'Logout',
        cancelText: 'Cancel',
        type: 'warning'
      });
      
      if (confirmed) {
        await logout();
      }
    } catch (error) {
      console.error('Logout confirmation error:', error);
    }
  };

  const refreshUserProfile = async () => {
    if (currentUser) {
      const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
      if (userDoc.exists()) {
        const data = userDoc.data();
        setUserProfile({
          ...data,
          createdAt: data.createdAt?.toDate() || new Date()
        } as UserProfile);
      }
    }
  };

  const resetPassword = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email);
      showToast({
        type: 'success',
        title: 'Reset Email Sent',
        message: 'Password reset email has been sent to your email address. Please check your inbox.'
      });
    } catch (error: any) {
      console.error('Password reset error:', error);
      let errorMessage = 'Failed to send password reset email. Please try again.';
      
      if (error.code === 'auth/user-not-found') {
        errorMessage = 'No account found with this email address.';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Invalid email address format.';
      }
      
      showToast({
        type: 'error',
        title: 'Reset Failed',
        message: errorMessage
      });
      throw error;
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      console.log('Auth state changed:', user ? `User logged in: ${user.email}` : 'User logged out');
      setCurrentUser(user);
      
      if (user) {
        try {
          // Fetch user profile from Firestore
          console.log('Fetching user profile for:', user.uid);
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            const data = userDoc.data();
            console.log('User profile loaded:', { uid: user.uid, role: data.role, email: data.email });
            setUserProfile({
              ...data,
              createdAt: data.createdAt?.toDate() || new Date()
            } as UserProfile);
          } else {
            console.warn('User profile document does not exist for:', user.uid);
            setUserProfile(null);
          }
        } catch (error) {
          console.error('Error fetching user profile:', error);
          setUserProfile(null);
        }
      } else {
        setUserProfile(null);
      }
      
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const value: AuthContextType = {
    currentUser,
    userProfile,
    loading,
    signup,
    login,
    logout,
    logoutWithConfirmation,
    refreshUserProfile,
    resetPassword
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
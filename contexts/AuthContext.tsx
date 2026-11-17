'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { usePathname } from 'next/navigation';

export interface User {
  id: string;
  phone: string;
  name: string | null;
  isVerified: boolean;
  role: string;
}

interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  loading: boolean;
  sendOTP: (phone: string) => Promise<{ success: boolean; error?: string; timeUntilReset?: number }>;
  verifyOTP: (phone: string, code: string) => Promise<{ success: boolean; user?: User; error?: string }>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const pathname = usePathname();

  const checkAuth = async () => {
    if (typeof window === 'undefined') {
      setLoading(false);
      return;
    }

    if (pathname === '/login' || pathname === '/') {
      if (pathname === '/login' && isAuthenticated) {
        setLoading(false);
        return;
      }
      
      setLoading(false);
      return;
    }

    try {
      const response = await fetch('/api/auth/me', {
        method: 'GET',
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.user) {
          setIsAuthenticated(true);
          setUser({
            id: data.user.id,
            phone: data.user.phone,
            name: data.user.name,
            isVerified: data.user.isVerified,
            role: data.user.role,
          });
        } else {
          setIsAuthenticated(false);
          setUser(null);
        }
      } else {
        if (response.status !== 401) {
          console.error('Unexpected error checking auth status:', response.status);
        }
        setIsAuthenticated(false);
        setUser(null);
      }
    } catch (error) {
      console.error('Network error checking auth status:', error);
      setIsAuthenticated(false);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (pathname === '/login' || pathname === '/') {
      setLoading(false);
      if (!isAuthenticated) {
        setUser(null);
      }
      return;
    }
    checkAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const sendOTP = async (phone: string): Promise<{ success: boolean; error?: string; timeUntilReset?: number }> => {
    try {
      const response = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ phone }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        return { success: true };
      } else {
        return {
          success: false,
          error: data.error || 'خطا در ارسال کد تأیید',
          timeUntilReset: data.timeUntilReset,
        };
      }
    } catch (error) {
      console.error('Error sending OTP:', error);
      return {
        success: false,
        error: 'خطا در اتصال به سرور',
      };
    }
  };

  const verifyOTP = async (phone: string, code: string): Promise<{ success: boolean; user?: User; error?: string }> => {
    try {
      const response = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ phone, code }),
      });

      const data = await response.json();

      if (response.ok && data.success && data.user) {
        setIsAuthenticated(true);
        setUser({
          id: data.user.id,
          phone: data.user.phone,
          name: data.user.name,
          isVerified: data.user.isVerified,
          role: data.user.role,
        });
        
        return {
          success: true,
          user: {
            id: data.user.id,
            phone: data.user.phone,
            name: data.user.name,
            isVerified: data.user.isVerified,
            role: data.user.role,
          },
        };
      } else {
        return {
          success: false,
          error: data.error || 'کد تأیید نامعتبر است',
        };
      }
    } catch (error) {
      console.error('Error verifying OTP:', error);
      return {
        success: false,
        error: 'خطا در اتصال به سرور',
      };
    }
  };

  const logout = async (): Promise<void> => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch (error) {
      console.error('Error logging out:', error);
    } finally {
      setIsAuthenticated(false);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        user,
        loading,
        sendOTP,
        verifyOTP,
        logout,
        checkAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}


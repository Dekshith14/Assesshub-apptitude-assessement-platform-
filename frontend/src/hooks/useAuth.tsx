import { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import { authAPI } from '@/lib/api';

interface User {
  id: string;
  email: string;
  fullName: string | null;
  companyName: string | null;
  roles: string[];
  permissions: string[];
  tenantId: string | null;
  mustChangePassword?: boolean;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signUp: (email: string, password: string, fullName: string, companyName?: string) => Promise<{ error: any | null }>;
  signIn: (email: string, password: string) => Promise<{ error: any | null; forcePasswordReset?: boolean }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for existing token and fetch user
    const token = sessionStorage.getItem('auth_token');
    if (token) {
      fetchUser();
    } else {
      setLoading(false);
    }
  }, []);

  const fetchUser = async () => {
    try {
      const response = await authAPI.getMe();
      setUser({
        id: response.data.id,
        email: response.data.email,
        fullName: response.data.fullName,
        companyName: response.data.companyName,
        roles: response.data.roles || [],
        permissions: response.data.permissions || [],
        tenantId: response.data.tenantId,
        mustChangePassword: response.data.mustChangePassword
      });
    } catch (error) {
      console.error('Failed to fetch user:', error);
      sessionStorage.removeItem('auth_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (email: string, password: string, fullName: string, companyName?: string) => {
    try {
      await authAPI.register(email, password, fullName, companyName);
      return { error: null };
    } catch (error) {
      return { error: error as any };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const response = await authAPI.login(email, password);

      // Store token
      sessionStorage.setItem('auth_token', response.data.token);

      // Set user
      setUser({
        id: response.data.user.id,
        email: response.data.user.email,
        fullName: response.data.user.fullName,
        companyName: response.data.user.companyName,
        roles: response.data.user.roles || [],
        permissions: response.data.user.permissions || [],
        tenantId: response.data.user.tenantId,
        mustChangePassword: response.data.user.mustChangePassword
      });

      return { error: null, forcePasswordReset: response.data.forcePasswordReset };
    } catch (error) {
      return { error: error as any };
    }
  };


  const signOut = async () => {
    sessionStorage.removeItem('auth_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, signUp, signIn, signOut }}>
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

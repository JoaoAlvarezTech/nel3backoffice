import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { AppUser, getCurrentUser, isAuthenticated as isAuthenticatedAsync, loginWithEmail, registerWithEmail, RegisterResult, signOut, forceLogin } from '@/lib/auth';
import { useBiometricAuth } from '@/hooks/use-biometric-auth';

interface AuthContextType {
  user: AppUser | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  register: (email: string, password: string, name?: string) => Promise<RegisterResult>;
  loginWithBiometric: () => Promise<boolean>;
  logout: () => Promise<void>;
  loading: boolean;
  biometricAuth: ReturnType<typeof useBiometricAuth>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const biometricAuth = useBiometricAuth();

  useEffect(() => {
    const init = async () => {
      const alreadyAuth = await isAuthenticatedAsync();
      if (alreadyAuth) {
        const currentUser = await getCurrentUser();
        if (currentUser) setUser(currentUser);
      }
      setLoading(false);
    };
    init();
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    const res = await loginWithEmail(email, password);
    if (!res.ok) return false;
    const current = await getCurrentUser();
    setUser(current);
    return true;
  };

  const register = async (email: string, password: string, name?: string): Promise<RegisterResult> => {
    const result = await registerWithEmail(email, password, name);
    if (result.ok) {
      const current = await getCurrentUser();
      setUser(current);
    }
    return result;
  };

  const loginWithBiometric = async (): Promise<boolean> => {
    try {
      const result = await biometricAuth.loginWithBiometric();
      
      if (result.success) {
        // Em ambiente local, efetiva sessão após biometria
        forceLogin();
        const currentUser = await getCurrentUser();
        if (currentUser) setUser(currentUser);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Erro no login biométrico:', error);
      return false;
    }
  };

  const logout = async () => {
    await signOut();
    setUser(null);
  };

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    login,
    register,
    loginWithBiometric,
    logout,
    loading,
    biometricAuth
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

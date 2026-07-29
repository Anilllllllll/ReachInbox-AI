import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Sender } from '../types';
import { api } from '../api/axios';
import { toast } from 'sonner';

interface AuthContextType {
  user: User | null;
  senders: Sender[];
  isLoading: boolean;
  loginWithGoogle: (credential?: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [senders, setSenders] = useState<Sender[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchCurrentUser = async () => {
    try {
      const res = await api.get('/auth/me');
      if (res.data.success) {
        setUser(res.data.data.user);
        setSenders(res.data.data.senders);
      }
    } catch {
      setUser(null);
      setSenders([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCurrentUser();
  }, []);

  const loginWithGoogle = async (credential?: string) => {
    setIsLoading(true);
    try {
      const res = await api.post('/auth/google', { credential });
      if (res.data.success) {
        toast.success('Successfully logged in!');
        await fetchCurrentUser();
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Authentication failed');
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
      setUser(null);
      setSenders([]);
      toast.info('Logged out');
    } catch (err: any) {
      toast.error('Logout error');
    }
  };

  return (
    <AuthContext.Provider value={{ user, senders, isLoading, loginWithGoogle, logout }}>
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

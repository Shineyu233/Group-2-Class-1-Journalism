import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../supabase/client';
import type { User } from '../types';

interface AuthContextType {
  user: User | null;
  userId: string | null;
  isLoading: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  userId: null,
  isLoading: true,
  signIn: async () => {},
  signOut: async () => {},
  refreshUser: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) {
      setUser(null);
      setUserId(null);
      setIsLoading(false);
      return;
    }
    setUserId(session.user.id);
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .single();

    if (profile) {
      setUser({
        id: profile.id,
        avatar: profile.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.id}`,
        nickname: profile.username || '用户',
        school: profile.school || '',
        campus: profile.campus || '',
        city: profile.city || '',
        major: profile.major || '',
        grade: profile.grade || '',
        skills: profile.skills || [],
        experience: [],
        bio: profile.bio || '',
      });
    } else {
      setUser({
        id: session.user.id,
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${session.user.id}`,
        nickname: session.user.email?.split('@')[0] || '用户',
        school: '',
        campus: '',
        city: '',
        major: '',
        grade: '',
        skills: [],
        experience: [],
        bio: '',
      });
    }
    setIsLoading(false);
  };

  const signIn = async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'github',
      options: { redirectTo: window.location.origin },
    });
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setUserId(null);
  };

  useEffect(() => {
    refreshUser();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      refreshUser();
    });
    return () => subscription.unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, userId, isLoading, signIn, signOut, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

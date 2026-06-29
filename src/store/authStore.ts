import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { localAuth, getProfile, localDb } from '../lib/localDataService';
import type { User } from '../types';

interface AuthState {
  user: User | null;
  session: unknown;
  loading: boolean;
  initialized: boolean;
  error: string | null;
  signUp: (email: string, password: string, fullName: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updateProfile: (updates: Partial<User>) => Promise<void>;
  fetchProfile: () => Promise<void>;
  initialize: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      session: null,
      loading: false,
      initialized: false,
      error: null,

      initialize: async () => {
        try {
          set({ loading: true });

          const { data: { session } } = await localAuth.getSession();

          if (session?.user) {
            const profile = getProfile((session.user as User).id);
            set({
              session,
              user: profile || null,
              initialized: true,
              loading: false
            });
          } else {
            set({ initialized: true, loading: false });
          }

          localAuth.onAuthStateChange(async (event, session) => {
            if (event === 'SIGNED_IN' && session?.user) {
              const profile = getProfile((session.user as User).id);
              set({ session, user: profile || null });
            } else if (event === 'SIGNED_OUT') {
              set({ session: null, user: null });
            }
          });
        } catch {
          set({ initialized: true, loading: false, error: 'Failed to initialize auth' });
        }
      },

      signUp: async (email, password, fullName) => {
        try {
          set({ loading: true, error: null });

          const result = await localAuth.signUp(email, password, fullName);

          if (result.error) throw new Error(result.error.message);

          if (result.data.user) {
            const profile = getProfile(result.data.user.id);
            set({ user: profile as User, session: result.data.session, loading: false });
          }
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Sign up failed';
          set({ error: message, loading: false });
          throw err;
        }
      },

      signIn: async (email, password) => {
        try {
          set({ loading: true, error: null });

          const result = await localAuth.signIn(email, password);

          if (result.error) throw new Error(result.error.message);

          if (result.data.user) {
            const profile = getProfile(result.data.user.id);
            if (!profile) {
              throw new Error('Profile not found. Please try signing up again.');
            }
            set({ user: profile, session: result.data.session, loading: false });
          }
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Sign in failed';
          set({ error: message, loading: false });
          throw err;
        }
      },

      signOut: async () => {
        try {
          set({ loading: true });
          await localAuth.signOut();
          set({ user: null, session: null, loading: false });
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Sign out failed';
          set({ error: message, loading: false });
          throw err;
        }
      },

      resetPassword: async (_email) => {
        set({ loading: true, error: null });
        set({ loading: false });
      },

      updateProfile: async (updates) => {
        try {
          set({ loading: true, error: null });
          const { user } = get();
          if (!user) throw new Error('No user logged in');

          await localDb.from('users').update(updates).eq('id', user.id);

          set({
            user: { ...user, ...updates },
            loading: false
          });
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Update failed';
          set({ error: message, loading: false });
          throw err;
        }
      },

      fetchProfile: async () => {
        try {
          const { user } = get();
          if (!user) return;

          const profile = getProfile(user.id);
          if (profile) {
            set({ user: profile });
          }
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to fetch profile';
          set({ error: message });
        }
      },

      clearError: () => set({ error: null })
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ user: state.user })
    }
  )
);

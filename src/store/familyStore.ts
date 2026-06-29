import { create } from 'zustand';
import {
  localDb,
  createFamily as createFamilyLocal,
  joinFamily as joinFamilyLocal,
  updateMemberStatus as updateMemberStatusLocal,
  leaveFamily as leaveFamilyLocal,
  regenerateInviteCode as regenerateInviteCodeLocal,
  getCurrentUserId,
  getProfile
} from '../lib/localDataService';
import type { Family, FamilyMember, User } from '../types';

interface FamilyState {
  families: (Family & { membership: FamilyMember })[];
  currentFamily: (Family & { membership: FamilyMember }) | null;
  familyMembers: (FamilyMember & { profile?: User })[];
  loading: boolean;
  error: string | null;

  fetchFamilies: () => Promise<void>;
  createFamily: (name: string, description?: string) => Promise<Family>;
  joinFamily: (inviteCode: string) => Promise<void>;
  setCurrentFamily: (family: Family | null) => void;
  fetchFamilyMembers: (familyId: string) => Promise<void>;
  updateMemberStatus: (familyId: string, userId: string, status: 'approved' | 'rejected') => Promise<void>;
  inviteMember: (familyId: string, email: string) => Promise<void>;
  regenerateInviteCode: (familyId: string) => Promise<string>;
  leaveFamily: (familyId: string) => Promise<void>;
  clearError: () => void;
}

export const useFamilyStore = create<FamilyState>((set, get) => ({
  families: [],
  currentFamily: null,
  familyMembers: [],
  loading: false,
  error: null,

  fetchFamilies: async () => {
    try {
      set({ loading: true, error: null });

      const userId = getCurrentUserId();

      const { data: memberships } = await localDb
        .from('family_members')
        .select('*')
        .eq('user_id', userId)
        .eq('status', 'approved');

      if (!memberships || memberships.length === 0) {
        set({ families: [], loading: false, currentFamily: null });
        return;
      }

      const families: (Family & { membership: FamilyMember })[] = [];

      for (const m of memberships) {
        const { data: family } = await localDb
          .from('families')
          .select('*')
          .eq('id', m.family_id as string)
          .maybeSingle();

        if (family) {
          families.push({
            ...family,
            membership: {
              id: m.id as string,
              family_id: m.family_id as string,
              user_id: m.user_id as string,
              status: m.status as 'pending' | 'approved' | 'rejected',
              role: m.role as 'admin' | 'member',
              joined_at: m.joined_at as string | undefined,
              created_at: m.created_at as string,
              updated_at: m.updated_at as string
            }
          });
        }
      }

      set({
        families,
        loading: false,
        currentFamily: get().currentFamily || families[0] || null
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch families';
      set({ error: message, loading: false });
    }
  },

  createFamily: async (name, description) => {
    try {
      set({ loading: true, error: null });

      const userId = getCurrentUserId();
      const family = createFamilyLocal(name, description, userId);

      const { data: membership } = await localDb
        .from('family_members')
        .select('*')
        .eq('family_id', family.id)
        .eq('user_id', userId)
        .maybeSingle();

      const newFamily = {
        ...family,
        membership: membership || {
          id: `fm-${Date.now()}`,
          family_id: family.id,
          user_id: userId,
          status: 'approved' as const,
          role: 'admin' as const,
          joined_at: new Date().toISOString()
        }
      };

      set(state => ({
        families: [...state.families, newFamily],
        currentFamily: newFamily,
        loading: false
      }));

      return family;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create family';
      set({ error: message, loading: false });
      throw err;
    }
  },

  joinFamily: async (inviteCode) => {
    try {
      set({ loading: true, error: null });

      const userId = getCurrentUserId();

      const { data: family } = await localDb
        .from('families')
        .select('*')
        .eq('invite_code', inviteCode.toUpperCase())
        .maybeSingle();

      if (!family) throw new Error('Invalid invite code');

      const { data: existing } = await localDb
        .from('family_members')
        .select('*')
        .eq('family_id', family.id)
        .eq('user_id', userId)
        .maybeSingle();

      if (existing) {
        if (existing.status === 'approved') {
          throw new Error('You are already a member of this family');
        }
        throw new Error('You already have a pending request to join this family');
      }

      joinFamilyLocal(family.id, userId, 'pending');

      set({ loading: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to join family';
      set({ error: message, loading: false });
      throw err;
    }
  },

  setCurrentFamily: (family) => set({ currentFamily: family as (Family & { membership: FamilyMember }) | null }),

  fetchFamilyMembers: async (familyId) => {
    try {
      set({ loading: true, error: null });

      const { data } = await localDb
        .from('family_members')
        .select('*')
        .eq('family_id', familyId)
        .order('created_at', { ascending: true });

      const membersWithProfiles = (data || []).map(m => ({
        ...m,
        profile: getProfile(m.user_id as string)
      })) as (FamilyMember & { profile?: User })[];

      set({ familyMembers: membersWithProfiles, loading: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch members';
      set({ error: message, loading: false });
    }
  },

  updateMemberStatus: async (familyId, userId, status) => {
    try {
      set({ loading: true, error: null });

      updateMemberStatusLocal(familyId, userId, status);

      const { fetchFamilyMembers } = get();
      await fetchFamilyMembers(familyId);

      set({ loading: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update member status';
      set({ error: message, loading: false });
      throw err;
    }
  },

  inviteMember: async (_familyId, _email) => {
    try {
      set({ loading: true, error: null });
      set({ loading: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to send invite';
      set({ error: message, loading: false });
      throw err;
    }
  },

  regenerateInviteCode: async (familyId) => {
    try {
      set({ loading: true, error: null });

      const newCode = regenerateInviteCodeLocal(familyId);

      const { families, currentFamily } = get();
      const updatedFamilies = families.map(f =>
        f.id === familyId ? { ...f, invite_code: newCode } : f
      );

      set({
        families: updatedFamilies,
        currentFamily: currentFamily?.id === familyId
          ? { ...currentFamily, invite_code: newCode }
          : currentFamily,
        loading: false
      });

      return newCode;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to regenerate code';
      set({ error: message, loading: false });
      throw err;
    }
  },

  leaveFamily: async (familyId) => {
    try {
      set({ loading: true, error: null });

      const userId = getCurrentUserId();
      leaveFamilyLocal(familyId, userId);

      const { families, currentFamily } = get();
      const updatedFamilies = families.filter(f => f.id !== familyId);

      set({
        families: updatedFamilies,
        currentFamily: currentFamily?.id === familyId ? updatedFamilies[0] || null : currentFamily,
        loading: false
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to leave family';
      set({ error: message, loading: false });
      throw err;
    }
  },

  clearError: () => set({ error: null })
}));

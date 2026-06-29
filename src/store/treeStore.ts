import { create } from 'zustand';
import {
  localDb,
  getProfile,
  addFamilyRelationship as addFamilyRelationshipLocal,
  deleteFamilyRelationship as deleteFamilyRelationshipLocal
} from '../lib/localDataService';
import type { FamilyRelationship, User } from '../types';

interface TreeState {
  members: User[];
  relationships: FamilyRelationship[];
  loading: boolean;
  error: string | null;

  fetchTreeData: (familyId: string) => Promise<void>;
  addRelationship: (familyId: string, userId: string, relatedUserId: string, relationshipType: string) => Promise<void>;
  deleteRelationship: (relationshipId: string) => Promise<void>;
  clearError: () => void;
}

export const useTreeStore = create<TreeState>((set, get) => ({
  members: [],
  relationships: [],
  loading: false,
  error: null,

  fetchTreeData: async (familyId) => {
    try {
      set({ loading: true, error: null });

      const { data: members } = await localDb
        .from('family_members')
        .select('*')
        .eq('family_id', familyId)
        .eq('status', 'approved');

      const profiles: User[] = [];
      for (const m of members || []) {
        const profile = getProfile(m.user_id as string);
        if (profile) {
          profiles.push(profile);
        }
      }

      const { data: relationships } = await localDb
        .from('family_relationships')
        .select('*')
        .eq('family_id', familyId);

      set({
        members: profiles,
        relationships: (relationships || []) as FamilyRelationship[],
        loading: false
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch tree data';
      set({ error: message, loading: false });
    }
  },

  addRelationship: async (familyId, userId, relatedUserId, relationshipType) => {
    try {
      set({ loading: true, error: null });

      addFamilyRelationshipLocal(familyId, userId, relatedUserId, relationshipType);

      const reverseMap: Record<string, string> = {
        parent: 'child',
        child: 'parent',
        father: 'child',
        mother: 'child',
        son: 'parent',
        daughter: 'parent',
        sibling: 'sibling',
        brother: 'sibling',
        sister: 'sibling',
        spouse: 'spouse',
        husband: 'spouse',
        wife: 'spouse',
        grandparent: 'grandchild',
        grandchild: 'grandparent',
        uncle: 'nephew',
        aunt: 'niece',
        nephew: 'uncle',
        niece: 'aunt',
        cousin: 'cousin'
      };

      const reverse = reverseMap[relationshipType];
      if (reverse && reverse !== relationshipType) {
        addFamilyRelationshipLocal(familyId, relatedUserId, userId, reverse);
      }

      const { fetchTreeData } = get();
      await fetchTreeData(familyId);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to add relationship';
      set({ error: message, loading: false });
      throw err;
    }
  },

  deleteRelationship: async (relationshipId) => {
    try {
      deleteFamilyRelationshipLocal(relationshipId);

      set(state => ({
        relationships: state.relationships.filter(r => r.id !== relationshipId)
      }));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete relationship';
      set({ error: message });
    }
  },

  clearError: () => set({ error: null })
}));

import { create } from 'zustand';
import {
  localDb,
  getCurrentUserId,
  createEvent as createEventLocal,
  updateEvent as updateEventLocal,
  deleteEvent as deleteEventLocal
} from '../lib/localDataService';
import type { Event } from '../types';

interface EventState {
  events: Event[];
  upcomingEvents: Event[];
  pastEvents: Event[];
  loading: boolean;
  error: string | null;

  fetchEvents: (familyId: string) => Promise<void>;
  createEvent: (familyId: string, title: string, eventType: string, eventDate: string, description?: string, location?: string) => Promise<void>;
  updateEvent: (eventId: string, updates: Partial<Event>) => Promise<void>;
  deleteEvent: (eventId: string) => Promise<void>;
  clearError: () => void;
}

export const useEventStore = create<EventState>((set) => ({
  events: [],
  upcomingEvents: [],
  pastEvents: [],
  loading: false,
  error: null,

  fetchEvents: async (familyId) => {
    try {
      set({ loading: true, error: null });

      const { data: events } = await localDb
        .from('events')
        .select('*')
        .eq('family_id', familyId)
        .order('event_date', { ascending: true });

      const now = new Date();
      now.setHours(0, 0, 0, 0);

      const typedEvents = (events || []).map(e => ({
        ...e,
        id: e.id as string,
        family_id: e.family_id as string,
        user_id: e.user_id as string,
        title: e.title as string,
        description: e.description as string | undefined,
        event_type: e.event_type as Event['event_type'],
        event_date: e.event_date as string,
        location: e.location as string | undefined,
        photo_urls: e.photo_urls as string[] | undefined,
        created_at: e.created_at as string,
        updated_at: e.updated_at as string
      })) as Event[];

      const upcoming = typedEvents.filter(e => new Date(e.event_date) >= now);
      const past = typedEvents.filter(e => new Date(e.event_date) < now);

      set({
        events: typedEvents,
        upcomingEvents: upcoming,
        pastEvents: past.reverse(),
        loading: false
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch events';
      set({ error: message, loading: false });
    }
  },

  createEvent: async (familyId, title, eventType, eventDate, description, location) => {
    try {
      set({ loading: true, error: null });

      const userId = getCurrentUserId();
      createEventLocal(familyId, userId, title, eventType, eventDate, description, location);

      const { fetchEvents } = useEventStore.getState();
      await fetchEvents(familyId);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create event';
      set({ error: message, loading: false });
      throw err;
    }
  },

  updateEvent: async (eventId, updates) => {
    try {
      updateEventLocal(eventId, updates);

      set(state => ({
        events: state.events.map(e => e.id === eventId ? { ...e, ...updates } : e),
        upcomingEvents: state.upcomingEvents.map(e => e.id === eventId ? { ...e, ...updates } : e)
      }));
    } catch (err) {
      console.error('Failed to update event:', err);
    }
  },

  deleteEvent: async (eventId) => {
    try {
      deleteEventLocal(eventId);

      set(state => ({
        events: state.events.filter(e => e.id !== eventId),
        upcomingEvents: state.upcomingEvents.filter(e => e.id !== eventId),
        pastEvents: state.pastEvents.filter(e => e.id !== eventId)
      }));
    } catch (err) {
      console.error('Failed to delete event:', err);
    }
  },

  clearError: () => set({ error: null })
}));

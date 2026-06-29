import { create } from 'zustand';
import {
  localDb,
  getCurrentUserId,
  getProfile,
  sendMessage as sendMessageLocal,
  markMessagesAsRead,
  createConversation as createConversationLocal,
  addConversationParticipants
} from '../lib/localDataService';
import type { Message, Conversation, ConversationParticipant, User } from '../types';

interface ConversationWithDetails extends Conversation {
  participants: (ConversationParticipant & { profile: User })[];
  last_message?: Message & { sender: User };
  unread_count: number;
}

interface ChatState {
  conversations: ConversationWithDetails[];
  currentConversation: ConversationWithDetails | null;
  messages: (Message & { sender: User })[];
  loading: boolean;
  sending: boolean;
  error: string | null;

  fetchConversations: () => Promise<void>;
  fetchMessages: (conversationId: string) => Promise<void>;
  sendMessage: (conversationId: string, content: string, mediaUrl?: string) => Promise<void>;
  createPrivateConversation: (otherUserId: string) => Promise<Conversation>;
  createFamilyConversation: (name: string, participantIds: string[]) => Promise<Conversation>;
  setCurrentConversation: (conversation: ConversationWithDetails | null) => void;
  markAsRead: (conversationId: string) => Promise<void>;
  subscribeToMessages: (conversationId: string) => () => void;
  clearError: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  conversations: [],
  currentConversation: null,
  messages: [],
  loading: false,
  sending: false,
  error: null,

  fetchConversations: async () => {
    try {
      set({ loading: true, error: null });

      const userId = getCurrentUserId();

      const { data: participations } = await localDb
        .from('conversation_participants')
        .select('*')
        .eq('user_id', userId);

      if (!participations || participations.length === 0) {
        set({ conversations: [], loading: false });
        return;
      }

      const conversationsWithDetails: ConversationWithDetails[] = [];

      for (const p of participations) {
        const { data: conv } = await localDb
          .from('conversations')
          .select('*')
          .eq('id', p.conversation_id as string)
          .maybeSingle();

        if (!conv) continue;

        const { data: participants } = await localDb
          .from('conversation_participants')
          .select('*')
          .eq('conversation_id', conv.id as string);

        const { data: messages } = await localDb
          .from('messages')
          .select('*')
          .eq('conversation_id', conv.id as string)
          .order('created_at', { ascending: false })
          .limit(1);

        const { data: unreadMessages } = await localDb
          .from('messages')
          .select('*')
          .eq('conversation_id', conv.id as string)
          .is('read_at', null)
          .neq('sender_id', userId);

        const participantsWithProfiles = (participants || []).map(part => ({
          ...part,
          profile: getProfile(part.user_id as string)!
        }));

        conversationsWithDetails.push({
          ...conv,
          id: conv.id as string,
          is_group: conv.is_group as boolean,
          created_at: conv.created_at as string,
          updated_at: conv.updated_at as string,
          participants: participantsWithProfiles,
          last_message: messages?.[0] ? {
            ...(messages[0] as Message),
            sender: getProfile((messages[0] as Message).sender_id)!
          } : undefined,
          unread_count: unreadMessages?.length || 0
        });
      }

      conversationsWithDetails.sort((a, b) => {
        const aTime = a.last_message?.created_at || a.updated_at;
        const bTime = b.last_message?.created_at || b.updated_at;
        return new Date(bTime || 0).getTime() - new Date(aTime || 0).getTime();
      });

      set({ conversations: conversationsWithDetails, loading: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch conversations';
      set({ error: message, loading: false });
    }
  },

  fetchMessages: async (conversationId) => {
    try {
      set({ loading: true });

      const { data: messages } = await localDb
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });

      const messagesWithSenders = (messages || []).map(m => ({
        ...m,
        sender: getProfile((m as Message).sender_id)!
      })) as (Message & { sender: User })[];

      set({ messages: messagesWithSenders, loading: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch messages';
      set({ error: message, loading: false });
    }
  },

  sendMessage: async (conversationId, content, mediaUrl) => {
    try {
      set({ sending: true });

      const userId = getCurrentUserId();
      const message = sendMessageLocal(conversationId, userId, content, mediaUrl);

      set(state => ({
        messages: [...state.messages, message],
        sending: false
      }));

      const { conversations } = get();
      const updated = conversations.map(c => {
        if (c.id === conversationId) {
          return {
            ...c,
            last_message: message,
            updated_at: new Date().toISOString()
          };
        }
        return c;
      });

      set({ conversations: updated });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to send message';
      set({ error: message, sending: false });
      throw err;
    }
  },

  createPrivateConversation: async (otherUserId) => {
    try {
      const userId = getCurrentUserId();

      const conversation = createConversationLocal(false);
      addConversationParticipants(conversation.id, [userId, otherUserId]);

      const { fetchConversations } = get();
      await fetchConversations();

      return conversation;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create conversation';
      set({ error: message });
      throw err;
    }
  },

  createFamilyConversation: async (name, participantIds) => {
    try {
      const userId = getCurrentUserId();

      const conversation = createConversationLocal(true, name);
      addConversationParticipants(conversation.id, [userId, ...participantIds]);

      const { fetchConversations } = get();
      await fetchConversations();

      return conversation;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create conversation';
      set({ error: message });
      throw err;
    }
  },

  setCurrentConversation: (conversation) => {
    set({ currentConversation: conversation, messages: [] });
    if (conversation) {
      const { fetchMessages, markAsRead } = get();
      fetchMessages(conversation.id);
      markAsRead(conversation.id);
    }
  },

  markAsRead: async (conversationId) => {
    try {
      const userId = getCurrentUserId();

      markMessagesAsRead(conversationId, userId);

      set(state => ({
        conversations: state.conversations.map(c =>
          c.id === conversationId ? { ...c, unread_count: 0 } : c
        )
      }));
    } catch (err) {
      console.error('Failed to mark as read:', err);
    }
  },

  subscribeToMessages: (_conversationId) => {
    return () => {};
  },

  clearError: () => set({ error: null })
}));

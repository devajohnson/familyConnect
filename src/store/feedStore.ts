import { create } from 'zustand';
import {
  localDb,
  getCurrentUserId,
  getProfile,
  getReactionCounts,
  getUserReaction,
  addReaction as addReactionLocal,
  removeReaction as removeReactionLocal,
  addComment as addCommentLocal,
  getPostComments,
  getCommentCount,
  createPost as createPostLocal,
  deletePost as deletePostLocal
} from '../lib/localDataService';
import type { Post, PostReaction, Comment, ReactionType, User } from '../types';

interface PostWithDetails extends Post {
  author: { id: string; full_name: string; avatar_url: string | null };
  reactions: (PostReaction & { user: { id: string; full_name: string } })[];
  reaction_counts: Record<ReactionType, number>;
  user_reaction?: ReactionType;
  comment_count: number;
  comments?: (Comment & { author: { id: string; full_name: string; avatar_url: string | null } })[];
}

interface FeedState {
  posts: PostWithDetails[];
  loading: boolean;
  error: string | null;
  hasMore: boolean;
  page: number;

  fetchPosts: (familyId: string, reset?: boolean) => Promise<void>;
  createPost: (familyId: string, content: string, mediaUrls?: string[], visibility?: string, visibilityMembers?: string[]) => Promise<void>;
  addReaction: (postId: string, reactionType: ReactionType) => Promise<void>;
  removeReaction: (postId: string) => Promise<void>;
  addComment: (postId: string, content: string, parentId?: string) => Promise<void>;
  fetchComments: (postId: string) => Promise<void>;
  deletePost: (postId: string) => Promise<void>;
  clearError: () => void;
}

export const useFeedStore = create<FeedState>((set, get) => ({
  posts: [],
  loading: false,
  error: null,
  hasMore: true,
  page: 0,

  fetchPosts: async (familyId, reset = false) => {
    try {
      set({ loading: true, error: null });
      const page = reset ? 0 : get().page;
      const pageSize = 10;

      const userId = getCurrentUserId();

      const { data: posts } = await localDb
        .from('posts')
        .select('*')
        .eq('family_id', familyId)
        .order('created_at', { ascending: false })
        .range(page * pageSize, (page + 1) * pageSize - 1);

      const postsWithDetails: PostWithDetails[] = (posts || []).map(post => {
        const author = getProfile(post.user_id as string);
        const reaction_counts = getReactionCounts(post.id as string);
        const user_reaction = getUserReaction(post.id as string, userId);
        const comment_count = getCommentCount(post.id as string);

        return {
          ...post,
          id: post.id as string,
          family_id: post.family_id as string,
          user_id: post.user_id as string,
          content: post.content as string | undefined,
          media_urls: post.media_urls as string[] | undefined,
          visibility: post.visibility as Post['visibility'],
          created_at: post.created_at as string,
          updated_at: post.updated_at as string,
          author: author ? {
            id: author.id,
            full_name: author.full_name,
            avatar_url: author.avatar_url || null
          } : { id: 'unknown', full_name: 'Unknown', avatar_url: null },
          reactions: [],
          reaction_counts,
          user_reaction,
          comment_count
        };
      });

      set(state => ({
        posts: reset ? postsWithDetails : [...state.posts, ...postsWithDetails],
        hasMore: (posts || []).length === pageSize,
        page: page + 1,
        loading: false
      }));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch posts';
      set({ error: message, loading: false });
    }
  },

  createPost: async (familyId, content, mediaUrls = [], visibility = 'family', visibilityMembers = []) => {
    try {
      set({ loading: true, error: null });

      const userId = getCurrentUserId();
      createPostLocal(familyId, userId, content, mediaUrls, visibility, visibilityMembers);

      const { fetchPosts } = get();
      await fetchPosts(familyId, true);

      set({ loading: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create post';
      set({ error: message, loading: false });
      throw err;
    }
  },

  addReaction: async (postId, reactionType) => {
    try {
      const userId = getCurrentUserId();

      addReactionLocal(postId, userId, reactionType);

      set(state => ({
        posts: state.posts.map(post => {
          if (post.id === postId) {
            const reaction_counts = { ...post.reaction_counts };
            if (post.user_reaction) {
              reaction_counts[post.user_reaction]--;
            }
            reaction_counts[reactionType]++;
            return { ...post, user_reaction: reactionType, reaction_counts };
          }
          return post;
        })
      }));
    } catch (err) {
      console.error('Failed to add reaction:', err);
    }
  },

  removeReaction: async (postId) => {
    try {
      const userId = getCurrentUserId();

      removeReactionLocal(postId, userId);

      set(state => ({
        posts: state.posts.map(post => {
          if (post.id === postId && post.user_reaction) {
            const reaction_counts = { ...post.reaction_counts };
            reaction_counts[post.user_reaction]--;
            return { ...post, user_reaction: undefined, reaction_counts };
          }
          return post;
        })
      }));
    } catch (err) {
      console.error('Failed to remove reaction:', err);
    }
  },

  addComment: async (postId, content, parentId) => {
    try {
      const userId = getCurrentUserId();

      addCommentLocal(postId, userId, content, parentId);

      set(state => ({
        posts: state.posts.map(post =>
          post.id === postId
            ? { ...post, comment_count: post.comment_count + 1 }
            : post
        )
      }));

      const { fetchComments } = get();
      await fetchComments(postId);
    } catch (err) {
      console.error('Failed to add comment:', err);
    }
  },

  fetchComments: async (postId) => {
    try {
      const comments = getPostComments(postId);

      set(state => ({
        posts: state.posts.map(post =>
          post.id === postId
            ? { ...post, comments }
            : post
        )
      }));
    } catch (err) {
      console.error('Failed to fetch comments:', err);
    }
  },

  deletePost: async (postId) => {
    try {
      deletePostLocal(postId);

      set(state => ({
        posts: state.posts.filter(post => post.id !== postId)
      }));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete post';
      set({ error: message });
    }
  },

  clearError: () => set({ error: null })
}));

// Core types for FamilyConnect

export type RelationshipType =
  | 'parent'
  | 'child'
  | 'sibling'
  | 'spouse'
  | 'grandparent'
  | 'grandchild'
  | 'uncle'
  | 'aunt'
  | 'nephew'
  | 'niece'
  | 'cousin'
  | 'father'
  | 'mother'
  | 'son'
  | 'daughter'
  | 'brother'
  | 'sister'
  | 'husband'
  | 'wife';

export type PostVisibility =
  | 'family'
  | 'parents'
  | 'children'
  | 'siblings'
  | 'spouse'
  | 'custom'
  | 'only_me';

export type ReactionType = 'like' | 'love' | 'haha' | 'wow' | 'sad' | 'angry';

export type EventType = 'birthday' | 'wedding' | 'anniversary' | 'graduation' | 'other';

export type MemberStatus = 'pending' | 'approved' | 'rejected';

export interface User {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  bio?: string;
  date_of_birth?: string;
  phone?: string;
  location?: string;
  created_at: string;
  updated_at: string;
}

export type Profile = User;

export interface Family {
  id: string;
  name: string;
  description?: string;
  avatar_url?: string;
  invite_code: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface FamilyMember {
  id: string;
  family_id: string;
  user_id: string;
  status: MemberStatus;
  role: 'admin' | 'member';
  joined_at?: string;
  created_at: string;
  updated_at: string;
}

export interface FamilyRelationship {
  id: string;
  family_id: string;
  user_id: string;
  related_user_id: string;
  relationship_type: RelationshipType;
}

export interface Post {
  id: string;
  family_id: string;
  user_id: string;
  content?: string;
  media_urls?: string[];
  visibility: PostVisibility;
  visibility_members?: string[];
  created_at: string;
  updated_at: string;
}

export interface PostReaction {
  id: string;
  post_id: string;
  user_id: string;
  reaction_type: ReactionType;
  created_at: string;
}

export interface Comment {
  id: string;
  post_id: string;
  user_id: string;
  parent_id?: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface Album {
  id: string;
  family_id: string;
  user_id: string;
  name: string;
  description?: string;
  cover_url?: string;
  created_at: string;
  updated_at: string;
}

export interface Photo {
  id: string;
  album_id: string;
  user_id: string;
  url: string;
  caption?: string;
  created_at: string;
}

export interface Event {
  id: string;
  family_id: string;
  user_id: string;
  title: string;
  description?: string;
  event_type: EventType;
  event_date: string;
  location?: string;
  photo_urls?: string[];
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  media_url?: string;
  read_at?: string;
  created_at: string;
}

export interface Conversation {
  id: string;
  family_id?: string;
  is_group: boolean;
  name?: string;
  avatar_url?: string;
  created_at: string;
  updated_at: string;
}

export interface ConversationParticipant {
  id: string;
  conversation_id: string;
  user_id: string;
  last_read_at?: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: 'post_reaction' | 'comment' | 'message' | 'family_join' | 'event' | 'mention';
  title: string;
  content?: string;
  data?: Record<string, unknown>;
  read: boolean;
  created_at: string;
}

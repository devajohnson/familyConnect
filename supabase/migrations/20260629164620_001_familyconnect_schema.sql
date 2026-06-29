/*
# FamilyConnect Database Schema

This migration creates the complete database schema for FamilyConnect, a private social network for family members.

## Tables Created:

### 1. profiles
- Extends auth.users with additional profile information
- `id` (uuid, primary key, references auth.users)
- `full_name` (text, required)
- `avatar_url` (text, optional)
- `bio` (text, optional)
- `date_of_birth` (date, optional)
- `phone` (text, optional)
- `location` (text, optional)
- Timestamps: created_at, updated_at

### 2. families
- Core family entity
- `id` (uuid, primary key)
- `name` (text, required)
- `description` (text, optional)
- `avatar_url` (text, optional)
- `invite_code` (text, unique, required - 8 character code)
- `created_by` (uuid, references auth.users)
- Timestamps: created_at, updated_at

### 3. family_members
- Junction table for family membership
- `id` (uuid, primary key)
- `family_id` (uuid, references families)
- `user_id` (uuid, references auth.users)
- `status` (enum: pending, approved, rejected)
- `role` (enum: admin, member)
- `joined_at` (timestamp, optional)
- Timestamps: created_at, updated_at
- Unique constraint on (family_id, user_id)

### 4. family_relationships
- Defines relationships between family members
- `id` (uuid, primary key)
- `family_id` (uuid, references families)
- `user_id` (uuid, references auth.users)
- `related_user_id` (uuid, references auth.users)
- `relationship_type` (enum: parent, child, sibling, spouse, grandparent, grandchild, uncle, aunt, nephew, niece, cousin, father, mother, son, daughter, brother, sister, husband, wife)
- Unique constraint on (family_id, user_id, related_user_id)

### 5. posts
- Facebook-style feed posts
- `id` (uuid, primary key)
- `family_id` (uuid, references families)
- `user_id` (uuid, references auth.users, defaults to auth.uid())
- `content` (text, optional)
- `media_urls` (text array, optional)
- `visibility` (enum: family, parents, children, siblings, spouse, custom, only_me)
- `visibility_members` (uuid array, optional)
- Timestamps: created_at, updated_at

### 6. post_reactions
- Reactions (like, love, etc.) on posts
- `id` (uuid, primary key)
- `post_id` (uuid, references posts)
- `user_id` (uuid, references auth.users)
- `reaction_type` (enum: like, love, haha, wow, sad, angry)
- `created_at` (timestamp)
- Unique constraint on (post_id, user_id)

### 7. comments
- Comments on posts
- `id` (uuid, primary key)
- `post_id` (uuid, references posts)
- `user_id` (uuid, references auth.users)
- `parent_id` (uuid, references comments, optional for threading)
- `content` (text, required)
- Timestamps: created_at, updated_at

### 8. albums
- Photo albums
- `id` (uuid, primary key)
- `family_id` (uuid, references families)
- `user_id` (uuid, references auth.users)
- `name` (text, required)
- `description` (text, optional)
- `cover_url` (text, optional)
- Timestamps: created_at, updated_at

### 9. photos
- Photos within albums
- `id` (uuid, primary key)
- `album_id` (uuid, references albums)
- `user_id` (uuid, references auth.users)
- `url` (text, required)
- `caption` (text, optional)
- `created_at` (timestamp)

### 10. events
- Family events (birthdays, weddings, etc.)
- `id` (uuid, primary key)
- `family_id` (uuid, references families)
- `user_id` (uuid, references auth.users)
- `title` (text, required)
- `description` (text, optional)
- `event_type` (enum: birthday, wedding, anniversary, graduation, other)
- `event_date` (date, required)
- `location` (text, optional)
- `photo_urls` (text array, optional)
- Timestamps: created_at, updated_at

### 11. conversations
- Chat conversations
- `id` (uuid, primary key)
- `family_id` (uuid, references families, optional for private chats)
- `is_group` (boolean)
- `name` (text, optional)
- `avatar_url` (text, optional)
- Timestamps: created_at, updated_at

### 12. conversation_participants
- Participants in conversations
- `id` (uuid, primary key)
- `conversation_id` (uuid, references conversations)
- `user_id` (uuid, references auth.users)
- `last_read_at` (timestamp, optional)
- Unique constraint on (conversation_id, user_id)

### 13. messages
- Chat messages
- `id` (uuid, primary key)
- `conversation_id` (uuid, references conversations)
- `sender_id` (uuid, references auth.users)
- `content` (text, required)
- `media_url` (text, optional)
- `read_at` (timestamp, optional)
- `created_at` (timestamp)

### 14. notifications
- User notifications
- `id` (uuid, primary key)
- `user_id` (uuid, references auth.users)
- `type` (enum: post_reaction, comment, message, family_join, event, mention)
- `title` (text, required)
- `content` (text, optional)
- `data` (jsonb, optional)
- `read` (boolean, default false)
- `created_at` (timestamp)

## Security (RLS)
- RLS enabled on all tables
- Policies ensure users can only access data they're authorized to see
- Family membership is checked before allowing access to family content
- Users own their own profiles, posts, comments, etc.

## Indexes
- Indexes on foreign keys and frequently queried columns for performance
*/

-- Enable UUID extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create enums
CREATE TYPE member_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE member_role AS ENUM ('admin', 'member');
CREATE TYPE relationship_type AS ENUM (
  'parent', 'child', 'sibling', 'spouse', 
  'grandparent', 'grandchild', 'uncle', 'aunt', 
  'nephew', 'niece', 'cousin', 'father', 'mother',
  'son', 'daughter', 'brother', 'sister', 'husband', 'wife'
);
CREATE TYPE post_visibility AS ENUM ('family', 'parents', 'children', 'siblings', 'spouse', 'custom', 'only_me');
CREATE TYPE reaction_type AS ENUM ('like', 'love', 'haha', 'wow', 'sad', 'angry');
CREATE TYPE event_type AS ENUM ('birthday', 'wedding', 'anniversary', 'graduation', 'other');
CREATE TYPE notification_type AS ENUM ('post_reaction', 'comment', 'message', 'family_join', 'event', 'mention');

-- Create profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  avatar_url text,
  bio text,
  date_of_birth date,
  phone text,
  location text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create families table
CREATE TABLE IF NOT EXISTS families (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  avatar_url text,
  invite_code text UNIQUE NOT NULL DEFAULT upper(substr(md5(random()::text), 1, 8)),
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create family_members table
CREATE TABLE IF NOT EXISTS family_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status member_status NOT NULL DEFAULT 'pending',
  role member_role NOT NULL DEFAULT 'member',
  joined_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE (family_id, user_id)
);

-- Create family_relationships table
CREATE TABLE IF NOT EXISTS family_relationships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  related_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  relationship_type relationship_type NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE (family_id, user_id, related_user_id),
  CHECK (user_id != related_user_id)
);

-- Create posts table
CREATE TABLE IF NOT EXISTS posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  content text,
  media_urls text[],
  visibility post_visibility NOT NULL DEFAULT 'family',
  visibility_members uuid[],
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create post_reactions table
CREATE TABLE IF NOT EXISTS post_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  reaction_type reaction_type NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE (post_id, user_id)
);

-- Create comments table
CREATE TABLE IF NOT EXISTS comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES comments(id) ON DELETE CASCADE,
  content text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create albums table
CREATE TABLE IF NOT EXISTS albums (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  cover_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create photos table
CREATE TABLE IF NOT EXISTS photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  album_id uuid NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  url text NOT NULL,
  caption text,
  created_at timestamptz DEFAULT now()
);

-- Create events table
CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  event_type event_type NOT NULL DEFAULT 'other',
  event_date date NOT NULL,
  location text,
  photo_urls text[],
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create conversations table
CREATE TABLE IF NOT EXISTS conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid REFERENCES families(id) ON DELETE CASCADE,
  is_group boolean NOT NULL DEFAULT false,
  name text,
  avatar_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create conversation_participants table
CREATE TABLE IF NOT EXISTS conversation_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  last_read_at timestamptz,
  created_at timestamptz DEFAULT now(),
  UNIQUE (conversation_id, user_id)
);

-- Create messages table
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  content text NOT NULL,
  media_url text,
  read_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Create notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  type notification_type NOT NULL,
  title text NOT NULL,
  content text,
  data jsonb,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE families ENABLE ROW LEVEL SECURITY;
ALTER TABLE family_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE family_relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversation_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Helper function to check if user is approved family member
CREATE OR REPLACE FUNCTION is_family_member(fam_id uuid)
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM family_members 
    WHERE family_id = fam_id 
    AND user_id = auth.uid() 
    AND status = 'approved'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function to check if user is family admin
CREATE OR REPLACE FUNCTION is_family_admin(fam_id uuid)
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM family_members 
    WHERE family_id = fam_id 
    AND user_id = auth.uid() 
    AND status = 'approved'
    AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Profiles policies
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT
  TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can view family member profiles" ON profiles;
CREATE POLICY "Users can view family member profiles" ON profiles FOR SELECT
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM family_members fm1
      JOIN family_members fm2 ON fm1.family_id = fm2.family_id
      WHERE fm1.user_id = auth.uid() 
      AND fm1.status = 'approved'
      AND fm2.user_id = profiles.id
      AND fm2.status = 'approved'
    )
  );

DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Families policies
DROP POLICY IF EXISTS "Users can view their families" ON families;
CREATE POLICY "Users can view their families" ON families FOR SELECT
  TO authenticated USING (is_family_member(id));

DROP POLICY IF EXISTS "Users can create families" ON families;
CREATE POLICY "Users can create families" ON families FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "Family admins can update family" ON families;
CREATE POLICY "Family admins can update family" ON families FOR UPDATE
  TO authenticated USING (is_family_admin(id)) WITH CHECK (is_family_admin(id));

-- Family members policies
DROP POLICY IF EXISTS "Users can view family members" ON family_members;
CREATE POLICY "Users can view family members" ON family_members FOR SELECT
  TO authenticated USING (is_family_member(family_id));

DROP POLICY IF EXISTS "Family admins can manage members" ON family_members;
CREATE POLICY "Family admins can manage members" ON family_members FOR INSERT
  TO authenticated WITH CHECK (is_family_admin(family_id));

DROP POLICY IF EXISTS "Family admins can update member status" ON family_members;
CREATE POLICY "Family admins can update member status" ON family_members FOR UPDATE
  TO authenticated USING (is_family_admin(family_id)) WITH CHECK (is_family_admin(family_id));

DROP POLICY IF EXISTS "Family admins can delete members" ON family_members;
CREATE POLICY "Family admins can delete members" ON family_members FOR DELETE
  TO authenticated USING (is_family_admin(family_id) OR user_id = auth.uid());

-- Family relationships policies
DROP POLICY IF EXISTS "Family members can view relationships" ON family_relationships;
CREATE POLICY "Family members can view relationships" ON family_relationships FOR SELECT
  TO authenticated USING (is_family_member(family_id));

DROP POLICY IF EXISTS "Family members can add relationships" ON family_relationships;
CREATE POLICY "Family members can add relationships" ON family_relationships FOR INSERT
  TO authenticated WITH CHECK (is_family_member(family_id));

DROP POLICY IF EXISTS "Family admins can delete relationships" ON family_relationships;
CREATE POLICY "Family admins can delete relationships" ON family_relationships FOR DELETE
  TO authenticated USING (is_family_admin(family_id));

-- Posts policies
DROP POLICY IF EXISTS "Family members can view posts" ON posts;
CREATE POLICY "Family members can view posts" ON posts FOR SELECT
  TO authenticated USING (
    is_family_member(family_id)
    AND (
      visibility = 'family'
      OR visibility = 'only_me' AND user_id = auth.uid()
      OR visibility = 'custom' AND (visibility_members && ARRAY[auth.uid()]::uuid[])
      OR user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Family members can create posts" ON posts;
CREATE POLICY "Family members can create posts" ON posts FOR INSERT
  TO authenticated WITH CHECK (is_family_member(family_id));

DROP POLICY IF EXISTS "Users can update own posts" ON posts;
CREATE POLICY "Users can update own posts" ON posts FOR UPDATE
  TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete own posts" ON posts;
CREATE POLICY "Users can delete own posts" ON posts FOR DELETE
  TO authenticated USING (user_id = auth.uid() OR is_family_admin(family_id));

-- Post reactions policies
DROP POLICY IF EXISTS "Family members can view reactions" ON post_reactions;
CREATE POLICY "Family members can view reactions" ON post_reactions FOR SELECT
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM posts WHERE posts.id = post_reactions.post_id AND is_family_member(posts.family_id)
    )
  );

DROP POLICY IF EXISTS "Family members can add reactions" ON post_reactions;
CREATE POLICY "Family members can add reactions" ON post_reactions FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM posts WHERE posts.id = post_reactions.post_id AND is_family_member(posts.family_id)
    )
  );

DROP POLICY IF EXISTS "Users can delete own reactions" ON post_reactions;
CREATE POLICY "Users can delete own reactions" ON post_reactions FOR DELETE
  TO authenticated USING (user_id = auth.uid());

-- Comments policies
DROP POLICY IF EXISTS "Family members can view comments" ON comments;
CREATE POLICY "Family members can view comments" ON comments FOR SELECT
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM posts WHERE posts.id = comments.post_id AND is_family_member(posts.family_id)
    )
  );

DROP POLICY IF EXISTS "Family members can add comments" ON comments;
CREATE POLICY "Family members can add comments" ON comments FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM posts WHERE posts.id = comments.post_id AND is_family_member(posts.family_id)
    )
  );

DROP POLICY IF EXISTS "Users can update own comments" ON comments;
CREATE POLICY "Users can update own comments" ON comments FOR UPDATE
  TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete own comments" ON comments;
CREATE POLICY "Users can delete own comments" ON comments FOR DELETE
  TO authenticated USING (user_id = auth.uid());

-- Albums policies
DROP POLICY IF EXISTS "Family members can view albums" ON albums;
CREATE POLICY "Family members can view albums" ON albums FOR SELECT
  TO authenticated USING (is_family_member(family_id));

DROP POLICY IF EXISTS "Family members can create albums" ON albums;
CREATE POLICY "Family members can create albums" ON albums FOR INSERT
  TO authenticated WITH CHECK (is_family_member(family_id));

DROP POLICY IF EXISTS "Album creators can update albums" ON albums;
CREATE POLICY "Album creators can update albums" ON albums FOR UPDATE
  TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Album creators can delete albums" ON albums;
CREATE POLICY "Album creators can delete albums" ON albums FOR DELETE
  TO authenticated USING (user_id = auth.uid() OR is_family_admin(family_id));

-- Photos policies
DROP POLICY IF EXISTS "Family members can view photos" ON photos;
CREATE POLICY "Family members can view photos" ON photos FOR SELECT
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM albums WHERE albums.id = photos.album_id AND is_family_member(albums.family_id)
    )
  );

DROP POLICY IF EXISTS "Family members can add photos" ON photos;
CREATE POLICY "Family members can add photos" ON photos FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM albums WHERE albums.id = photos.album_id AND is_family_member(albums.family_id)
    )
  );

DROP POLICY IF EXISTS "Users can delete own photos" ON photos;
CREATE POLICY "Users can delete own photos" ON photos FOR DELETE
  TO authenticated USING (user_id = auth.uid());

-- Events policies
DROP POLICY IF EXISTS "Family members can view events" ON events;
CREATE POLICY "Family members can view events" ON events FOR SELECT
  TO authenticated USING (is_family_member(family_id));

DROP POLICY IF EXISTS "Family members can create events" ON events;
CREATE POLICY "Family members can create events" ON events FOR INSERT
  TO authenticated WITH CHECK (is_family_member(family_id));

DROP POLICY IF EXISTS "Event creators can update events" ON events;
CREATE POLICY "Event creators can update events" ON events FOR UPDATE
  TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Event creators can delete events" ON events;
CREATE POLICY "Event creators can delete events" ON events FOR DELETE
  TO authenticated USING (user_id = auth.uid() OR is_family_admin(family_id));

-- Conversations policies
DROP POLICY IF EXISTS "Conversation participants can view" ON conversations;
CREATE POLICY "Conversation participants can view" ON conversations FOR SELECT
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM conversation_participants 
      WHERE conversation_id = conversations.id AND user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Family members can create conversations" ON conversations;
CREATE POLICY "Family members can create conversations" ON conversations FOR INSERT
  TO authenticated WITH CHECK (family_id IS NULL OR is_family_member(family_id));

DROP POLICY IF EXISTS "Conversation participants can update" ON conversations;
CREATE POLICY "Conversation participants can update" ON conversations FOR UPDATE
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM conversation_participants 
      WHERE conversation_id = conversations.id AND user_id = auth.uid()
    )
  );

-- Conversation participants policies
DROP POLICY IF EXISTS "Participants can view conversation members" ON conversation_participants;
CREATE POLICY "Participants can view conversation members" ON conversation_participants FOR SELECT
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM conversation_participants cp 
      WHERE cp.conversation_id = conversation_participants.conversation_id 
      AND cp.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can join conversations" ON conversation_participants;
CREATE POLICY "Users can join conversations" ON conversation_participants FOR INSERT
  TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can leave conversations" ON conversation_participants;
CREATE POLICY "Users can leave conversations" ON conversation_participants FOR DELETE
  TO authenticated USING (user_id = auth.uid());

-- Messages policies
DROP POLICY IF EXISTS "Conversation participants can view messages" ON messages;
CREATE POLICY "Conversation participants can view messages" ON messages FOR SELECT
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM conversation_participants 
      WHERE conversation_id = messages.conversation_id AND user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Conversation participants can send messages" ON messages;
CREATE POLICY "Conversation participants can send messages" ON messages FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM conversation_participants 
      WHERE conversation_id = messages.conversation_id AND user_id = auth.uid()
    ) AND sender_id = auth.uid()
  );

-- Notifications policies
DROP POLICY IF EXISTS "Users can view own notifications" ON notifications;
CREATE POLICY "Users can view own notifications" ON notifications FOR SELECT
  TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can create own notifications" ON notifications;
CREATE POLICY "Users can create own notifications" ON notifications FOR INSERT
  TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can update own notifications" ON notifications;
CREATE POLICY "Users can update own notifications" ON notifications FOR UPDATE
  TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete own notifications" ON notifications;
CREATE POLICY "Users can delete own notifications" ON notifications FOR DELETE
  TO authenticated USING (user_id = auth.uid());

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_profiles_full_name ON profiles(full_name);
CREATE INDEX IF NOT EXISTS idx_families_invite_code ON families(invite_code);
CREATE INDEX IF NOT EXISTS idx_families_created_by ON families(created_by);
CREATE INDEX IF NOT EXISTS idx_family_members_family_id ON family_members(family_id);
CREATE INDEX IF NOT EXISTS idx_family_members_user_id ON family_members(user_id);
CREATE INDEX IF NOT EXISTS idx_family_members_status ON family_members(status);
CREATE INDEX IF NOT EXISTS idx_family_relationships_family_id ON family_relationships(family_id);
CREATE INDEX IF NOT EXISTS idx_family_relationships_user_id ON family_relationships(user_id);
CREATE INDEX IF NOT EXISTS idx_posts_family_id ON posts(family_id);
CREATE INDEX IF NOT EXISTS idx_posts_user_id ON posts(user_id);
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_post_reactions_post_id ON post_reactions(post_id);
CREATE INDEX IF NOT EXISTS idx_comments_post_id ON comments(post_id);
CREATE INDEX IF NOT EXISTS idx_comments_user_id ON comments(user_id);
CREATE INDEX IF NOT EXISTS idx_albums_family_id ON albums(family_id);
CREATE INDEX IF NOT EXISTS idx_photos_album_id ON photos(album_id);
CREATE INDEX IF NOT EXISTS idx_events_family_id ON events(family_id);
CREATE INDEX IF NOT EXISTS idx_events_event_date ON events(event_date);
CREATE INDEX IF NOT EXISTS idx_conversations_family_id ON conversations(family_id);
CREATE INDEX IF NOT EXISTS idx_conversation_participants_conversation_id ON conversation_participants(conversation_id);
CREATE INDEX IF NOT EXISTS idx_conversation_participants_user_id ON conversation_participants(user_id);
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply triggers to tables with updated_at
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_families_updated_at BEFORE UPDATE ON families
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_family_members_updated_at BEFORE UPDATE ON family_members
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_posts_updated_at BEFORE UPDATE ON posts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_comments_updated_at BEFORE UPDATE ON comments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_albums_updated_at BEFORE UPDATE ON albums
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_events_updated_at BEFORE UPDATE ON events
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_conversations_updated_at BEFORE UPDATE ON conversations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
import mockData from '../data/mockData.json';
import type {
  User,
  Family,
  FamilyMember,
  FamilyRelationship,
  Post,
  PostReaction,
  Comment,
  Album,
  Photo,
  Event,
  Conversation,
  ConversationParticipant,
  Message,
  ReactionType
} from '../types';

const STORAGE_KEY = 'familyconnect_data';

interface LocalData {
  users: User[];
  families: Family[];
  family_members: (FamilyMember & { profile?: User })[];
  family_relationships: FamilyRelationship[];
  posts: Post[];
  post_reactions: PostReaction[];
  comments: Comment[];
  albums: Album[];
  photos: Photo[];
  events: Event[];
  conversations: Conversation[];
  conversation_participants: (ConversationParticipant & { profile?: User })[];
  messages: (Message & { sender?: User })[];
}

function getData(): LocalData {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    return JSON.parse(stored);
  }
  const initialData: LocalData = {
    users: [...mockData.users] as User[],
    families: [...mockData.families] as Family[],
    family_members: [...mockData.family_members] as (FamilyMember & { profile?: User })[],
    family_relationships: [...mockData.family_relationships] as FamilyRelationship[],
    posts: [...mockData.posts] as Post[],
    post_reactions: [...mockData.post_reactions] as PostReaction[],
    comments: [...mockData.comments] as Comment[],
    albums: [...mockData.albums] as Album[],
    photos: [...mockData.photos] as Photo[],
    events: [...mockData.events] as Event[],
    conversations: [...mockData.conversations] as Conversation[],
    conversation_participants: [...mockData.conversation_participants] as (ConversationParticipant & { profile?: User })[],
    messages: [...mockData.messages] as (Message & { sender?: User })[]
  };
  initialData.family_members = initialData.family_members.map(fm => ({
    ...fm,
    profile: initialData.users.find(u => u.id === fm.user_id)
  }));
  saveData(initialData);
  return initialData;
}

function saveData(data: LocalData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

let currentUser: User | null = null;

export const localAuth = {
  getSession: async () => {
    const stored = localStorage.getItem('familyconnect_session');
    if (stored) {
      const session = JSON.parse(stored);
      currentUser = getData().users.find(u => u.id === session.user_id) || null;
      return { data: { session: currentUser ? { user: currentUser } : null }, error: null };
    }
    return { data: { session: null }, error: null };
  },

  getUser: async () => {
    if (currentUser) {
      return { data: { user: { id: currentUser.id } }, error: null };
    }
    const stored = localStorage.getItem('familyconnect_session');
    if (stored) {
      const session = JSON.parse(stored);
      return { data: { user: { id: session.user_id } }, error: null };
    }
    return { data: { user: null }, error: null };
  },

  signUp: async (email: string, password: string, fullName: string) => {
    const data = getData();
    const existingUser = data.users.find(u => u.email === email);
    if (existingUser) {
      return { data: { user: null, session: null }, error: { message: 'User already exists' } };
    }
    const newUser: User = {
      id: `user-${Date.now()}`,
      email,
      full_name: fullName,
      avatar_url: undefined,
      bio: undefined,
      date_of_birth: undefined,
      phone: undefined,
      location: undefined,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    data.users.push(newUser);
    saveData(data);
    currentUser = newUser;
    localStorage.setItem('familyconnect_session', JSON.stringify({ user_id: newUser.id }));
    return {
      data: {
        user: { id: newUser.id },
        session: { user: newUser }
      },
      error: null
    };
  },

  signIn: async (email: string, _password: string) => {
    const data = getData();
    const user = data.users.find(u => u.email === email);
    if (!user) {
      return { data: { user: null, session: null }, error: { message: 'Invalid credentials' } };
    }
    currentUser = user;
    localStorage.setItem('familyconnect_session', JSON.stringify({ user_id: user.id }));
    return {
      data: {
        user: { id: user.id },
        session: { user }
      },
      error: null
    };
  },

  signOut: async () => {
    currentUser = null;
    localStorage.removeItem('familyconnect_session');
    return { error: null };
  },

  onAuthStateChange: (callback: (event: string, session: { user?: User } | null) => void) => {
    const checkSession = () => {
      const stored = localStorage.getItem('familyconnect_session');
      if (stored && currentUser) {
        callback('SIGNED_IN', { user: currentUser });
      } else {
        callback('SIGNED_OUT', null);
      }
    };
    checkSession();
    return { data: { subscription: { unsubscribe: () => {} } } };
  }
};

function getCurrentUserId(): string {
  const stored = localStorage.getItem('familyconnect_session');
  if (stored) {
    const session = JSON.parse(stored);
    return session.user_id;
  }
  return 'user-1';
}

class LocalQueryBuilder<T extends Record<string, unknown>> {
  private data: T[];
  private filters: { field: string; op: string; value: unknown }[] = [];
  private orderField?: string;
  private orderAscending = true;
  private limitCount?: number;
  private rangeStart?: number;
  private rangeEnd?: number;

  constructor(data: T[]) {
    this.data = data;
  }

  select(_columns?: string) {
    return this;
  }

  eq(field: string, value: unknown) {
    this.filters.push({ field, op: 'eq', value });
    return this;
  }

  neq(field: string, value: unknown) {
    this.filters.push({ field, op: 'neq', value });
    return this;
  }

  is(field: string, value: unknown) {
    this.filters.push({ field, op: 'is', value });
    return this;
  }

  in(field: string, values: unknown[]) {
    this.filters.push({ field, op: 'in', value: values });
    return this;
  }

  order(field: string, options?: { ascending?: boolean }) {
    this.orderField = field;
    this.orderAscending = options?.ascending ?? true;
    return this;
  }

  limit(count: number) {
    this.limitCount = count;
    return this;
  }

  range(start: number, end: number) {
    this.rangeStart = start;
    this.rangeEnd = end;
    return this;
  }

  maybeSingle() {
    const result = this.execute();
    return Promise.resolve({ data: result[0] || null, error: null });
  }

  single() {
    const result = this.execute();
    if (result.length === 0) {
      return Promise.resolve({ data: null, error: { message: 'No rows found' } });
    }
    return Promise.resolve({ data: result[0], error: null });
  }

  then(resolve: (value: { data: T[] | null; error: null }) => void) {
    const result = this.execute();
    resolve({ data: result, error: null });
    return Promise.resolve({ data: result, error: null });
  }

  private execute(): T[] {
    let result = [...this.data];

    for (const filter of this.filters) {
      result = result.filter(item => {
        const value = item[filter.field];
        switch (filter.op) {
          case 'eq':
            return value === filter.value;
          case 'neq':
            return value !== filter.value;
          case 'is':
            return (filter.value === null && (value === null || value === undefined)) ||
                   (filter.value !== null && value === filter.value);
          case 'in':
            return Array.isArray(filter.value) && filter.value.includes(value);
          default:
            return true;
        }
      });
    }

    if (this.orderField) {
      result.sort((a, b) => {
        const aVal = a[this.orderField as keyof T];
        const bVal = b[this.orderField as keyof T];
        if (aVal === undefined || aVal === null) return 1;
        if (bVal === undefined || bVal === null) return -1;
        if (typeof aVal === 'string' && typeof bVal === 'string') {
          return this.orderAscending
            ? aVal.localeCompare(bVal)
            : bVal.localeCompare(aVal);
        }
        if (aVal < bVal) return this.orderAscending ? -1 : 1;
        if (aVal > bVal) return this.orderAscending ? 1 : -1;
        return 0;
      });
    }

    if (this.rangeStart !== undefined && this.rangeEnd !== undefined) {
      result = result.slice(this.rangeStart, this.rangeEnd + 1);
    }

    if (this.limitCount !== undefined) {
      result = result.slice(0, this.limitCount);
    }

    return result;
  }
}

class LocalInsertBuilder<T extends Record<string, unknown>> {
  private items: T[];
  private tableName: string;

  constructor(tableName: string, items: T[]) {
    this.tableName = tableName;
    this.items = items;
  }

  select(_columns?: string) {
    return this;
  }

  single() {
    const data = getData();
    const item = this.items[0];
    if (!item.id) {
      (item as Record<string, unknown>).id = `${this.tableName.slice(0, -1)}-${Date.now()}`;
    }
    (item as Record<string, unknown>).created_at = (item as Record<string, unknown>).created_at || new Date().toISOString();
    (item as Record<string, unknown>).updated_at = new Date().toISOString();
    const tableData = data[this.tableName as keyof LocalData] as T[];
    tableData.push(item);
    saveData(data);
    return Promise.resolve({ data: item, error: null });
  }

  then(resolve: (value: { data: T[]; error: null }) => void) {
    const data = getData();
    const tableData = data[this.tableName as keyof LocalData] as T[];
    for (const item of this.items) {
      if (!item.id) {
        (item as Record<string, unknown>).id = `${this.tableName.slice(0, -1)}-${Date.now()}`;
      }
      (item as Record<string, unknown>).created_at = (item as Record<string, unknown>).created_at || new Date().toISOString();
      (item as Record<string, unknown>).updated_at = new Date().toISOString();
      tableData.push(item);
    }
    saveData(data);
    resolve({ data: this.items, error: null });
    return Promise.resolve({ data: this.items, error: null });
  }
}

class LocalUpdateBuilder<T extends Record<string, unknown>> {
  private updates: Partial<T>;
  private tableName: string;
  private filters: { field: string; value: unknown }[] = [];

  constructor(tableName: string, updates: Partial<T>) {
    this.tableName = tableName;
    this.updates = updates;
  }

  eq(field: string, value: unknown) {
    this.filters.push({ field, value });
    return this;
  }

  then(resolve: (value: { error: null }) => void) {
    const data = getData();
    const tableData = data[this.tableName as keyof LocalData] as T[];
    for (const item of tableData) {
      const matches = this.filters.every(f => item[f.field as keyof T] === f.value);
      if (matches) {
        Object.assign(item, this.updates);
        (item as Record<string, unknown>).updated_at = new Date().toISOString();
      }
    }
    saveData(data);
    resolve({ error: null });
    return Promise.resolve({ error: null });
  }
}

class LocalDeleteBuilder {
  private tableName: string;
  private filters: { field: string; value: unknown }[] = [];

  constructor(tableName: string) {
    this.tableName = tableName;
  }

  eq(field: string, value: unknown) {
    this.filters.push({ field, value });
    return this;
  }

  is(field: string, value: unknown) {
    this.filters.push({ field, value });
    return this;
  }

  neq(field: string, value: unknown) {
    this.filters.push({ field, value });
    return this;
  }

  then(resolve: (value: { error: null }) => void) {
    const data = getData();
    const tableData = data[this.tableName as keyof LocalData] as Record<string, unknown>[];
    const newData = tableData.filter(item => {
      return !this.filters.every(f => item[f.field] === f.value);
    });
    (data as Record<string, unknown>)[this.tableName] = newData;
    saveData(data);
    resolve({ error: null });
    return Promise.resolve({ error: null });
  }
}

function getTableData(tableName: string): Record<string, unknown>[] {
  const data = getData();
  return data[tableName as keyof LocalData] as Record<string, unknown>[] || [];
}

export const localDb = {
  from: (tableName: string) => {
    return {
      select: (columns?: string) => {
        const tableData = getTableData(tableName);
        return new LocalQueryBuilder(tableData);
      },
      insert: (items: Record<string, unknown> | Record<string, unknown>[]) => {
        const itemsArray = Array.isArray(items) ? items : [items];
        return new LocalInsertBuilder(tableName, itemsArray);
      },
      update: (updates: Record<string, unknown>) => {
        return new LocalUpdateBuilder(tableName, updates);
      },
      delete: () => {
        return new LocalDeleteBuilder(tableName);
      }
    };
  }
};

export function getProfile(userId: string): User | undefined {
  return getData().users.find(u => u.id === userId);
}

export function getReactionCounts(postId: string): Record<ReactionType, number> {
  const reactions = getData().post_reactions.filter(r => r.post_id === postId);
  const counts: Record<ReactionType, number> = {
    like: 0, love: 0, haha: 0, wow: 0, sad: 0, angry: 0
  };
  reactions.forEach(r => {
    counts[r.reaction_type as ReactionType]++;
  });
  return counts;
}

export function getUserReaction(postId: string, userId: string): ReactionType | undefined {
  const reaction = getData().post_reactions.find(
    r => r.post_id === postId && r.user_id === userId
  );
  return reaction?.reaction_type as ReactionType | undefined;
}

export function addReaction(postId: string, userId: string, reactionType: ReactionType): void {
  const data = getData();
  const existingIndex = data.post_reactions.findIndex(
    r => r.post_id === postId && r.user_id === userId
  );
  if (existingIndex >= 0) {
    data.post_reactions[existingIndex].reaction_type = reactionType;
  } else {
    data.post_reactions.push({
      id: `re-${Date.now()}`,
      post_id: postId,
      user_id: userId,
      reaction_type: reactionType,
      created_at: new Date().toISOString()
    });
  }
  saveData(data);
}

export function removeReaction(postId: string, userId: string): void {
  const data = getData();
  data.post_reactions = data.post_reactions.filter(
    r => !(r.post_id === postId && r.user_id === userId)
  );
  saveData(data);
}

export function addComment(postId: string, userId: string, content: string, parentId?: string): Comment {
  const data = getData();
  const comment: Comment = {
    id: `com-${Date.now()}`,
    post_id: postId,
    user_id: userId,
    parent_id: parentId,
    content,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  data.comments.push(comment);
  saveData(data);
  return comment;
}

export function getPostComments(postId: string): (Comment & { author: User })[] {
  const comments = getData().comments.filter(c => c.post_id === postId);
  return comments.map(c => ({
    ...c,
    author: getData().users.find(u => u.id === c.user_id)!
  }));
}

export function getCommentCount(postId: string): number {
  return getData().comments.filter(c => c.post_id === postId).length;
}

export function createPost(familyId: string, userId: string, content: string, mediaUrls: string[] = [], visibility = 'family', visibilityMembers: string[] = []): Post {
  const data = getData();
  const post: Post = {
    id: `post-${Date.now()}`,
    family_id: familyId,
    user_id: userId,
    content,
    media_urls: mediaUrls,
    visibility: visibility as Post['visibility'],
    visibility_members: visibilityMembers,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  data.posts.unshift(post);
  saveData(data);
  return post;
}

export function deletePost(postId: string): void {
  const data = getData();
  data.posts = data.posts.filter(p => p.id !== postId);
  data.post_reactions = data.post_reactions.filter(r => r.post_id !== postId);
  data.comments = data.comments.filter(c => c.post_id !== postId);
  saveData(data);
}

export function createFamily(name: string, description: string | undefined, userId: string): Family {
  const data = getData();
  const family: Family = {
    id: `family-${Date.now()}`,
    name,
    description,
    avatar_url: undefined,
    invite_code: Array.from({ length: 8 }, () =>
      'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'[Math.floor(Math.random() * 36)]
    ).join(''),
    created_by: userId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  data.families.push(family);
  const membership: FamilyMember & { profile?: User } = {
    id: `fm-${Date.now()}`,
    family_id: family.id,
    user_id: userId,
    status: 'approved',
    role: 'admin',
    joined_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    profile: data.users.find(u => u.id === userId)
  };
  data.family_members.push(membership);
  saveData(data);
  return family;
}

export function joinFamily(familyId: string, userId: string, status: 'pending' | 'approved' = 'pending'): FamilyMember {
  const data = getData();
  const membership: FamilyMember & { profile?: User } = {
    id: `fm-${Date.now()}`,
    family_id: familyId,
    user_id: userId,
    status,
    role: 'member',
    joined_at: status === 'approved' ? new Date().toISOString() : undefined,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    profile: data.users.find(u => u.id === userId)
  };
  data.family_members.push(membership);
  saveData(data);
  return membership;
}

export function updateMemberStatus(familyId: string, userId: string, status: 'approved' | 'rejected'): void {
  const data = getData();
  const member = data.family_members.find(
    m => m.family_id === familyId && m.user_id === userId
  );
  if (member) {
    member.status = status;
    if (status === 'approved') {
      member.joined_at = new Date().toISOString();
    }
    member.updated_at = new Date().toISOString();
    saveData(data);
  }
}

export function leaveFamily(familyId: string, userId: string): void {
  const data = getData();
  data.family_members = data.family_members.filter(
    m => !(m.family_id === familyId && m.user_id === userId)
  );
  saveData(data);
}

export function regenerateInviteCode(familyId: string): string {
  const data = getData();
  const family = data.families.find(f => f.id === familyId);
  if (family) {
    family.invite_code = Array.from({ length: 8 }, () =>
      'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'[Math.floor(Math.random() * 36)]
    ).join('');
    family.updated_at = new Date().toISOString();
    saveData(data);
    return family.invite_code;
  }
  return '';
}

export function createAlbum(familyId: string, userId: string, name: string, description?: string): Album {
  const data = getData();
  const album: Album = {
    id: `album-${Date.now()}`,
    family_id: familyId,
    user_id: userId,
    name,
    description,
    cover_url: undefined,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  data.albums.push(album);
  saveData(data);
  return album;
}

export function addPhoto(albumId: string, userId: string, url: string, caption?: string): Photo {
  const data = getData();
  const photo: Photo = {
    id: `photo-${Date.now()}`,
    album_id: albumId,
    user_id: userId,
    url,
    caption,
    created_at: new Date().toISOString()
  };
  data.photos.push(photo);
  saveData(data);
  return photo;
}

export function deleteAlbum(albumId: string): void {
  const data = getData();
  data.albums = data.albums.filter(a => a.id !== albumId);
  data.photos = data.photos.filter(p => p.album_id !== albumId);
  saveData(data);
}

export function deletePhoto(photoId: string): void {
  const data = getData();
  data.photos = data.photos.filter(p => p.id !== photoId);
  saveData(data);
}

export function createEvent(familyId: string, userId: string, title: string, eventType: string, eventDate: string, description?: string, location?: string): Event {
  const data = getData();
  const event: Event = {
    id: `event-${Date.now()}`,
    family_id: familyId,
    user_id: userId,
    title,
    description,
    event_type: eventType as Event['event_type'],
    event_date: eventDate,
    location,
    photo_urls: [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  data.events.push(event);
  saveData(data);
  return event;
}

export function updateEvent(eventId: string, updates: Partial<Event>): void {
  const data = getData();
  const event = data.events.find(e => e.id === eventId);
  if (event) {
    Object.assign(event, updates);
    event.updated_at = new Date().toISOString();
    saveData(data);
  }
}

export function deleteEvent(eventId: string): void {
  const data = getData();
  data.events = data.events.filter(e => e.id !== eventId);
  saveData(data);
}

export function sendMessage(conversationId: string, senderId: string, content: string, mediaUrl?: string): Message & { sender: User } {
  const data = getData();
  const message: Message & { sender: User } = {
    id: `msg-${Date.now()}`,
    conversation_id: conversationId,
    sender_id: senderId,
    content,
    media_url: mediaUrl,
    created_at: new Date().toISOString(),
    sender: data.users.find(u => u.id === senderId)!
  };
  data.messages.push(message);
  const conversation = data.conversations.find(c => c.id === conversationId);
  if (conversation) {
    conversation.updated_at = new Date().toISOString();
  }
  saveData(data);
  return message;
}

export function markMessagesAsRead(conversationId: string, userId: string): void {
  const data = getData();
  data.messages = data.messages.map(m => {
    if (m.conversation_id === conversationId && m.sender_id !== userId && !m.read_at) {
      return { ...m, read_at: new Date().toISOString() };
    }
    return m;
  });
  saveData(data);
}

export function createConversation(isGroup: boolean, name?: string, familyId?: string): Conversation {
  const data = getData();
  const conversation: Conversation = {
    id: `conv-${Date.now()}`,
    family_id: familyId,
    is_group: isGroup,
    name,
    avatar_url: undefined,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  data.conversations.push(conversation);
  saveData(data);
  return conversation;
}

export function addConversationParticipants(conversationId: string, userIds: string[]): void {
  const data = getData();
  for (const userId of userIds) {
    const participant: ConversationParticipant & { profile?: User } = {
      id: `cp-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      conversation_id: conversationId,
      user_id: userId,
      profile: data.users.find(u => u.id === userId)
    };
    data.conversation_participants.push(participant);
  }
  saveData(data);
}

export function addFamilyRelationship(familyId: string, userId: string, relatedUserId: string, relationshipType: string): FamilyRelationship {
  const data = getData();
  const relationship: FamilyRelationship = {
    id: `fr-${Date.now()}`,
    family_id: familyId,
    user_id: userId,
    related_user_id: relatedUserId,
    relationship_type: relationshipType as FamilyRelationship['relationship_type']
  };
  data.family_relationships.push(relationship);
  saveData(data);
  return relationship;
}

export function deleteFamilyRelationship(relationshipId: string): void {
  const data = getData();
  data.family_relationships = data.family_relationships.filter(r => r.id !== relationshipId);
  saveData(data);
}

export function resetData(): void {
  localStorage.removeItem(STORAGE_KEY);
  getData();
}

export { getCurrentUserId };


export type Category = 'Stress' | 'Money' | 'Relationships' | 'Work' | 'Life';
export type UserRole = 'Young adult' | 'Father' | 'Married' | 'Business owner' | 'Brother';

export interface User {
  id: string;
  username: string;
  password?: string;
  anon_name: string;
  role: UserRole;
  isAdmin?: boolean;
  created_at: string;
  bookmarks: string[]; // Array of post IDs
}

export interface Post {
  id: string;
  user_id: string;
  anon_name: string;
  role: UserRole;
  category: Category;
  content: string;
  created_at: string;
  reply_count: number;
}

export interface Reply {
  id: string;
  post_id: string;
  user_id: string;
  anon_name: string;
  role: UserRole;
  content: string;
  audio_data?: string; // Base64 encoded audio
  helpful_count: number;
  created_at: string;
}

export interface PrivateChat {
  id: string;
  post_id: string;
  reply_id: string;
  initiator_id: string;
  receiver_id: string;
  initiator_name: string;
  receiver_name: string;
  status: 'PENDING' | 'ACTIVE' | 'BLOCKED';
  blocked_by?: string;
  created_at: string;
  last_message?: string;
}

export interface ChatMessage {
  id: string;
  chat_id: string;
  sender_id: string;
  content: string;
  created_at: string;
}

export interface Report {
  id: string;
  type: 'post' | 'reply' | 'chat';
  item_id: string;
  reason: string;
  created_at: string;
}

export interface SystemStatus {
  isLocked: boolean;
  lockedAt?: string;
}

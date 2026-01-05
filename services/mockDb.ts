
import { Post, Reply, User, Category, PrivateChat, ChatMessage, UserRole, SystemStatus } from '../types';

const getStoredUsers = (): User[] => {
  const stored = localStorage.getItem('bro_users');
  return stored ? JSON.parse(stored) : [];
};

const saveUsers = (users: User[]) => {
  localStorage.setItem('bro_users', JSON.stringify(users));
};

const getSystemStatus = (): SystemStatus => {
  const status = localStorage.getItem('bro_system_status');
  return status ? JSON.parse(status) : { isLocked: false };
};

const setSystemStatus = (status: SystemStatus) => {
  localStorage.setItem('bro_system_status', JSON.stringify(status));
};

let posts: Post[] = [
  {
    id: '1',
    user_id: 'u1',
    anon_name: 'Brother_8291',
    role: 'Business owner',
    category: 'Work',
    content: 'Feeling burnt out at the job. 60 hours a week and nobody seems to notice the effort. How do you guys handle the grind without losing your mind?',
    created_at: new Date(Date.now() - 3600000).toISOString(),
    reply_count: 2
  },
  {
    id: '2',
    user_id: 'u2',
    anon_name: 'Brother_4412',
    role: 'Father',
    category: 'Relationships',
    content: 'Struggling to communicate with my partner lately. Every small thing turns into a debate. I just want some peace at home.',
    created_at: new Date(Date.now() - 7200000).toISOString(),
    reply_count: 1
  }
];

let replies: Reply[] = [
  {
    id: 'r1',
    post_id: '1',
    user_id: 'u3',
    anon_name: 'Brother_1102',
    role: 'Young adult',
    content: 'I hear you man. Try setting strict boundaries for your off-hours. Your mental health is worth more than any promotion.',
    helpful_count: 5,
    created_at: new Date(Date.now() - 1800000).toISOString()
  }
];

let privateChats: PrivateChat[] = [];
let chatMessages: ChatMessage[] = [];

export const mockApi = {
  getCurrentUser: (): User | null => {
    const existing = localStorage.getItem('bro_session');
    return existing ? JSON.parse(existing) : null;
  },

  login: async (username: string, password: string): Promise<User> => {
    const users = getStoredUsers();
    const user = users.find(u => u.username === username && u.password === password);
    if (!user) throw new Error("Invalid username or password.");
    localStorage.setItem('bro_session', JSON.stringify(user));
    return user;
  },

  signup: async (username: string, password: string, role: UserRole): Promise<User> => {
    const users = getStoredUsers();
    if (users.some(u => u.username === username)) throw new Error("Username already taken.");
    const newUser: User = {
      id: Math.random().toString(36).substr(2, 9),
      username,
      password,
      anon_name: `Brother_${Math.floor(Math.random() * 8999) + 1000}`,
      role,
      isAdmin: username.toLowerCase() === 'admin',
      created_at: new Date().toISOString(),
      bookmarks: []
    };
    users.push(newUser);
    saveUsers(users);
    localStorage.setItem('bro_session', JSON.stringify(newUser));
    return newUser;
  },

  updateRole: async (userId: string, role: UserRole): Promise<User> => {
    const users = getStoredUsers();
    const index = users.findIndex(u => u.id === userId);
    if (index === -1) throw new Error("User not found");
    users[index].role = role;
    saveUsers(users);
    localStorage.setItem('bro_session', JSON.stringify(users[index]));
    return users[index];
  },

  logout: () => localStorage.removeItem('bro_session'),

  getPosts: async (): Promise<Post[]> => [...posts].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),

  createPost: async (userId: string, anonName: string, role: UserRole, category: Category, content: string): Promise<Post> => {
    if (getSystemStatus().isLocked) throw new Error("The space is currently locked down.");
    const newPost: Post = {
      id: Math.random().toString(36).substr(2, 9),
      user_id: userId,
      anon_name: anonName,
      role,
      category,
      content,
      created_at: new Date().toISOString(),
      reply_count: 0
    };
    posts.unshift(newPost);
    return newPost;
  },

  updatePost: async (postId: string, userId: string, category: Category, content: string): Promise<Post> => {
    const post = posts.find(p => p.id === postId);
    if (!post) throw new Error("Post not found");
    if (post.user_id !== userId) throw new Error("Unauthorized");
    if (getSystemStatus().isLocked) throw new Error("The space is currently locked down.");
    
    post.category = category;
    post.content = content;
    return post;
  },

  deletePost: async (postId: string, userId: string): Promise<void> => {
    const postIndex = posts.findIndex(p => p.id === postId);
    if (postIndex === -1) throw new Error("Post not found");
    if (posts[postIndex].user_id !== userId) throw new Error("Unauthorized");
    if (getSystemStatus().isLocked) throw new Error("The space is currently locked down.");

    posts.splice(postIndex, 1);
    // Also cleanup bookmarks globally for this post
    const users = getStoredUsers();
    users.forEach(u => {
      if (u.bookmarks) {
        u.bookmarks = u.bookmarks.filter(id => id !== postId);
      }
    });
    saveUsers(users);
  },

  getReplies: async (postId: string): Promise<Reply[]> => replies.filter(r => r.post_id === postId).sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()),

  createReply: async (postId: string, userId: string, anonName: string, role: UserRole, content: string, audioData?: string): Promise<Reply> => {
    if (getSystemStatus().isLocked) throw new Error("The space is currently locked down.");
    const newReply: Reply = {
      id: Math.random().toString(36).substr(2, 9),
      post_id: postId,
      user_id: userId,
      anon_name: anonName,
      role,
      content,
      audio_data: audioData,
      helpful_count: 0,
      created_at: new Date().toISOString()
    };
    replies.push(newReply);
    const post = posts.find(p => p.id === postId);
    if (post) post.reply_count++;
    return newReply;
  },

  markHelpful: async (replyId: string): Promise<void> => {
    const reply = replies.find(r => r.id === replyId);
    if (reply) reply.helpful_count++;
  },

  toggleBookmark: async (userId: string, postId: string): Promise<string[]> => {
    const users = getStoredUsers();
    const userIndex = users.findIndex(u => u.id === userId);
    if (userIndex === -1) return [];

    const user = users[userIndex];
    if (!user.bookmarks) user.bookmarks = [];

    const index = user.bookmarks.indexOf(postId);
    if (index === -1) {
      user.bookmarks.push(postId);
    } else {
      user.bookmarks.splice(index, 1);
    }

    users[userIndex] = user;
    saveUsers(users);
    localStorage.setItem('bro_session', JSON.stringify(user));
    return [...user.bookmarks];
  },

  getBookmarkedPosts: async (userId: string): Promise<Post[]> => {
    const users = getStoredUsers();
    const user = users.find(u => u.id === userId);
    if (!user || !user.bookmarks) return [];
    return posts.filter(p => user.bookmarks.includes(p.id)).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },

  getPrivateChats: async (userId: string): Promise<PrivateChat[]> => {
    return privateChats.filter(c => c.initiator_id === userId || c.receiver_id === userId);
  },

  initiatePrivateChat: async (initiator: User, reply: Reply): Promise<PrivateChat> => {
    if (getSystemStatus().isLocked) throw new Error("The space is currently locked down.");
    const existing = privateChats.find(c => 
      c.reply_id === reply.id && 
      ((c.initiator_id === initiator.id && c.receiver_id === reply.user_id) || 
       (c.initiator_id === reply.user_id && c.receiver_id === initiator.id))
    );
    if (existing) return existing;

    const newChat: PrivateChat = {
      id: Math.random().toString(36).substr(2, 9),
      post_id: reply.post_id,
      reply_id: reply.id,
      initiator_id: initiator.id,
      receiver_id: reply.user_id,
      initiator_name: initiator.anon_name,
      receiver_name: reply.anon_name,
      status: 'PENDING',
      created_at: new Date().toISOString(),
    };
    privateChats.push(newChat);
    return newChat;
  },

  acceptChat: async (chatId: string): Promise<void> => {
    const chat = privateChats.find(c => c.id === chatId);
    if (chat) chat.status = 'ACTIVE';
  },

  blockChat: async (chatId: string, userId: string): Promise<void> => {
    const chat = privateChats.find(c => c.id === chatId);
    if (chat) {
      chat.status = 'BLOCKED';
      chat.blocked_by = userId;
    }
  },

  getChatMessages: async (chatId: string): Promise<ChatMessage[]> => {
    return chatMessages.filter(m => m.chat_id === chatId).sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  },

  sendMessage: async (chatId: string, senderId: string, content: string): Promise<ChatMessage> => {
    if (getSystemStatus().isLocked) throw new Error("The space is currently locked down.");
    const chat = privateChats.find(c => c.id === chatId);
    if (!chat || chat.status !== 'ACTIVE') throw new Error("Chat is not active.");
    
    const msg: ChatMessage = {
      id: Math.random().toString(36).substr(2, 9),
      chat_id: chatId,
      sender_id: senderId,
      content,
      created_at: new Date().toISOString()
    };
    chatMessages.push(msg);
    chat.last_message = content;
    return msg;
  },

  // Admin methods
  getSystemStatus: async (): Promise<SystemStatus> => getSystemStatus(),
  toggleSystemLock: async (userId: string): Promise<SystemStatus> => {
    const currentUser = localStorage.getItem('bro_session');
    if (!currentUser) throw new Error("Unauthorized");
    const u: User = JSON.parse(currentUser);
    if (!u.isAdmin) throw new Error("Unauthorized access to lockdown features.");
    
    const currentStatus = getSystemStatus();
    const newStatus = {
      isLocked: !currentStatus.isLocked,
      lockedAt: !currentStatus.isLocked ? new Date().toISOString() : undefined
    };
    setSystemStatus(newStatus);
    return newStatus;
  },

  getAnalytics: async () => {
    const users = getStoredUsers();
    const postsCount = posts.length;
    const repliesCount = replies.length;
    
    // Distribute categories for visual breakdown
    const categories: Record<Category, number> = {
      'Stress': 0,
      'Money': 0,
      'Relationships': 0,
      'Work': 0,
      'Life': 0
    };
    
    posts.forEach(p => categories[p.category]++);

    return {
      totalUsers: users.length,
      totalPosts: postsCount,
      totalReplies: repliesCount,
      // Simulated metrics for a "mobile app" feel
      activeUsers: Math.floor(users.length * 0.4) + 1, // 40% active simulation
      categoryStats: categories
    };
  }
};

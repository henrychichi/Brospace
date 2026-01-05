
import { supabase } from './supabaseClient';
import { Post, Reply, User, Category, UserRole, SystemStatus, PrivateChat, ChatMessage } from '../types';

const checkConnection = () => {
  const client = supabase as any;
  if (!client.supabaseUrl || !client.supabaseKey) {
    throw new Error("Supabase client is not initialized correctly.");
  }
};

export const api = {
  getCurrentUser: async (): Promise<User | null> => {
    try {
      checkConnection();
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session) return null;

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .maybeSingle();

      if (profileError || !profile) return null;
      return profile as User;
    } catch (e) {
      console.error("Error fetching current user profile:", e);
      return null;
    }
  },

  login: async (email: string, password: string): Promise<User> => {
    checkConnection();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw new Error(error.message || "Invalid email or password");

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();

    if (profileError) throw new Error(profileError.message || "User profile not found");
    return profile as User;
  },

  signup: async (email: string, username: string, password: string, role: UserRole): Promise<User> => {
    checkConnection();
    
    // 1. Create Auth User
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) throw new Error(error.message || "Signup failed");
    if (!data.user) throw new Error("Signup successful but no user data returned.");

    // 2. Create Public Profile with Username
    const newUser: Partial<User> = {
      id: data.user.id,
      username: username, // Chosen display name
      anon_name: username, // Legacy field compatibility
      role,
      isAdmin: username.toLowerCase() === 'admin',
      created_at: new Date().toISOString(),
      bookmarks: []
    };

    const { error: profileError } = await supabase
      .from('profiles')
      .insert([newUser]);

    if (profileError) throw new Error(profileError.message || "Failed to create user profile");

    return newUser as User;
  },

  updateRole: async (userId: string, role: UserRole): Promise<User> => {
    checkConnection();
    const { data, error } = await supabase
      .from('profiles')
      .update({ role })
      .eq('id', userId)
      .select()
      .single();

    if (error) throw new Error(error.message || "Failed to update role");
    return data as User;
  },

  logout: async () => {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.error("Logout error:", e);
    }
  },

  getPosts: async (): Promise<Post[]> => {
    try {
      checkConnection();
      const { data, error } = await supabase
        .from('posts')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw new Error(error.message || "Failed to fetch posts");
      return (data || []) as Post[];
    } catch (err) {
      console.error("getPosts failed:", err);
      return [];
    }
  },

  createPost: async (userId: string, username: string, role: UserRole, category: Category, content: string): Promise<Post> => {
    checkConnection();
    const { data, error } = await supabase
      .from('posts')
      .insert([{ user_id: userId, anon_name: username, role, category, content }])
      .select()
      .single();

    if (error) throw new Error(error.message || "Failed to create post");
    return data as Post;
  },

  updatePost: async (postId: string, userId: string, category: Category, content: string): Promise<Post> => {
    checkConnection();
    const { data, error } = await supabase
      .from('posts')
      .update({ category, content })
      .eq('id', postId)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw new Error(error.message || "Failed to update post");
    return data as Post;
  },

  deletePost: async (postId: string, userId: string): Promise<void> => {
    checkConnection();
    const { error } = await supabase
      .from('posts')
      .delete()
      .eq('id', postId)
      .eq('user_id', userId);

    if (error) throw new Error(error.message || "Failed to delete post");
  },

  getReplies: async (postId: string): Promise<Reply[]> => {
    try {
      checkConnection();
      const { data, error } = await supabase
        .from('replies')
        .select('*')
        .eq('post_id', postId)
        .order('created_at', { ascending: true });

      if (error) throw new Error(error.message || "Failed to fetch replies");
      return (data || []) as Reply[];
    } catch (err) {
      console.error("getReplies failed:", err);
      return [];
    }
  },

  createReply: async (postId: string, userId: string, username: string, role: UserRole, content: string, audioData?: string): Promise<Reply> => {
    checkConnection();
    const { data, error } = await supabase
      .from('replies')
      .insert([{ post_id: postId, user_id: userId, anon_name: username, role, content, audio_data: audioData }])
      .select()
      .single();

    if (error) throw new Error(error.message || "Failed to create reply");

    try {
      await supabase.rpc('increment_reply_count', { post_id_val: postId });
    } catch (e) {
      console.warn("RPC increment_reply_count failed.");
    }

    return data as Reply;
  },

  markHelpful: async (replyId: string): Promise<void> => {
    checkConnection();
    try {
      await supabase.rpc('increment_helpful_count', { reply_id_val: replyId });
    } catch (e) {
      console.warn("RPC increment_helpful_count failed.");
    }
  },

  toggleBookmark: async (userId: string, postId: string): Promise<string[]> => {
    checkConnection();
    const { data: existing, error: findError } = await supabase
      .from('bookmarks')
      .select('id')
      .eq('user_id', userId)
      .eq('post_id', postId)
      .maybeSingle();

    if (findError) throw new Error(findError.message || "Failed to check bookmark status");

    if (existing) {
      await supabase.from('bookmarks').delete().eq('id', existing.id);
    } else {
      await supabase.from('bookmarks').insert([{ user_id: userId, post_id: postId }]);
    }

    const { data: all, error: listError } = await supabase
      .from('bookmarks')
      .select('post_id')
      .eq('user_id', userId);

    if (listError) throw new Error(listError.message || "Failed to update bookmarks list");
    return all ? all.map(b => b.post_id) : [];
  },

  getBookmarkedPosts: async (userId: string): Promise<Post[]> => {
    try {
      checkConnection();
      const { data, error } = await supabase
        .from('bookmarks')
        .select(`
          post_id,
          posts (*)
        `)
        .eq('user_id', userId);

      if (error) throw new Error(error.message || "Failed to fetch bookmarked posts");
      return (data || []).filter(item => item.posts).map(item => item.posts) as Post[];
    } catch (err) {
      console.error("getBookmarkedPosts failed:", err);
      return [];
    }
  },

  getSystemStatus: async (): Promise<SystemStatus> => {
    try {
      checkConnection();
      const { data, error } = await supabase
        .from('system_settings')
        .select('*')
        .eq('key', 'lockdown')
        .maybeSingle();
      
      if (error) return { isLocked: false };
      return { isLocked: data?.value === 'true' };
    } catch (e) {
      return { isLocked: false };
    }
  },

  getPrivateChats: async (userId: string): Promise<PrivateChat[]> => {
    try {
      checkConnection();
      const { data, error } = await supabase
        .from('private_chats')
        .select('*')
        .or(`initiator_id.eq.${userId},receiver_id.eq.${userId}`)
        .order('created_at', { ascending: false });

      if (error) throw new Error(error.message);
      return (data || []) as PrivateChat[];
    } catch (err) {
      console.error("getPrivateChats failed:", err);
      return [];
    }
  },

  initiatePrivateChat: async (initiator: User, reply: Reply): Promise<PrivateChat> => {
    checkConnection();
    const { data: existing } = await supabase
      .from('private_chats')
      .select('*')
      .eq('reply_id', reply.id)
      .or(`and(initiator_id.eq.${initiator.id},receiver_id.eq.${reply.user_id}),and(initiator_id.eq.${reply.user_id},receiver_id.eq.${initiator.id})`)
      .maybeSingle();

    if (existing) return existing as PrivateChat;

    const { data, error } = await supabase
      .from('private_chats')
      .insert([{
        post_id: reply.post_id,
        reply_id: reply.id,
        initiator_id: initiator.id,
        receiver_id: reply.user_id,
        initiator_name: initiator.username,
        receiver_name: reply.anon_name, // reply.anon_name is the replier's username
        status: 'PENDING'
      }])
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as PrivateChat;
  },

  acceptChat: async (chatId: string): Promise<void> => {
    checkConnection();
    const { error } = await supabase
      .from('private_chats')
      .update({ status: 'ACTIVE' })
      .eq('id', chatId);
    if (error) throw new Error(error.message);
  },

  blockChat: async (chatId: string, userId: string): Promise<void> => {
    checkConnection();
    const { error } = await supabase
      .from('private_chats')
      .update({ status: 'BLOCKED', blocked_by: userId })
      .eq('id', chatId);
    if (error) throw new Error(error.message);
  },

  getChatMessages: async (chatId: string): Promise<ChatMessage[]> => {
    try {
      checkConnection();
      const { data, error } = await supabase
        .from('chat_messages')
        .select('*')
        .eq('chat_id', chatId)
        .order('created_at', { ascending: true });
      if (error) throw new Error(error.message);
      return (data || []) as ChatMessage[];
    } catch (err) {
      console.error("getChatMessages failed:", err);
      return [];
    }
  },

  sendMessage: async (chatId: string, senderId: string, content: string): Promise<ChatMessage> => {
    checkConnection();
    const { data, error } = await supabase
      .from('chat_messages')
      .insert([{ chat_id: chatId, sender_id: senderId, content }])
      .select()
      .single();

    if (error) throw new Error(error.message);

    await supabase
      .from('private_chats')
      .update({ last_message: content })
      .eq('id', chatId);

    return data as ChatMessage;
  },

  toggleSystemLock: async (userId: string): Promise<SystemStatus> => {
    checkConnection();
    const { data: current } = await supabase.from('system_settings').select('value').eq('key', 'lockdown').single();
    const newValue = current?.value === 'true' ? 'false' : 'true';
    
    const { error } = await supabase
      .from('system_settings')
      .update({ value: newValue })
      .eq('key', 'lockdown');
    
    if (error) throw new Error(error.message);
    return { isLocked: newValue === 'true' };
  },

  getAnalytics: async () => {
    checkConnection();
    try {
      const { count: userCount } = await supabase.from('profiles').select('*', { count: 'exact', head: true });
      const { count: postCount } = await supabase.from('posts').select('*', { count: 'exact', head: true });
      const { count: replyCount } = await supabase.from('replies').select('*', { count: 'exact', head: true });
      
      const { data: catData } = await supabase.from('posts').select('category');
      const categories: Record<Category, number> = { 'Stress': 0, 'Money': 0, 'Relationships': 0, 'Work': 0, 'Life': 0 };
      catData?.forEach(p => { if (p.category in categories) categories[p.category as Category]++; });

      return {
        totalUsers: userCount || 0,
        totalPosts: postCount || 0,
        totalReplies: replyCount || 0,
        activeUsers: Math.floor((userCount || 0) * 0.4) + 1,
        categoryStats: categories
      };
    } catch (err) {
      return null;
    }
  }
};

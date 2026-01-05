
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Post, Reply, User, Category, PrivateChat, ChatMessage, UserRole, SystemStatus } from './types';
import { CATEGORIES, BLOCKED_WORDS, DAILY_PROMPTS } from './constants';
import { api } from './services/api';
import PostCard from './components/PostCard';
import ReplyItem from './components/ReplyItem';
import SafetyBanner from './components/SafetyBanner';
import DailyPrompt from './components/DailyPrompt';
import { motion, AnimatePresence } from 'framer-motion';

type Screen = 'WELCOME' | 'LOGIN' | 'SIGNUP' | 'HOME' | 'CREATE' | 'EDIT' | 'DETAILS' | 'MESSAGES' | 'CONVERSATION' | 'BOOKMARKS' | 'IDENTITY' | 'ADMIN';

interface AnalyticsData {
  totalUsers: number;
  totalPosts: number;
  totalReplies: number;
  activeUsers: number;
  categoryStats: Record<Category, number>;
}

const PAGE_VARIANTS = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
};

const ROLES: UserRole[] = ['Young adult', 'Father', 'Married', 'Business owner', 'Brother'];

const LogoIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <circle cx="35" cy="25" r="8" fill="#3A7AFE" />
    <path d="M42 38C42 38 32 38 28 45C24 52 28 68 45 78V45C45 41 44 38 42 38Z" fill="#3A7AFE" />
    <circle cx="58" cy="18" r="10" fill="#E6E8EB" />
    <path d="M51 32C51 32 63 32 70 40C77 48 72 68 55 78V42C55 36 53 32 51 32Z" fill="#E6E8EB" stroke="#121417" strokeWidth="2" />
  </svg>
);

const App: React.FC = () => {
  const [screen, setScreen] = useState<Screen>('WELCOME');
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [chats, setChats] = useState<PrivateChat[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [newPostContent, setNewPostContent] = useState('');
  const [newPostCategory, setNewPostCategory] = useState<Category>('Stress');
  const [activePrompt, setActivePrompt] = useState<string | null>(null);
  const [bookmarkedPosts, setBookmarkedPosts] = useState<Post[]>([]);
  const [systemStatus, setSystemStatus] = useState<SystemStatus>({ isLocked: false });
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  
  const [authEmail, setAuthEmail] = useState('');
  const [authUsername, setAuthUsername] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authRole, setAuthRole] = useState<UserRole>('Brother');
  const [authError, setAuthError] = useState('');

  const dailyPrompt = useMemo(() => {
    const dayOfYear = Math.floor((new Date().getTime() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
    return DAILY_PROMPTS[dayOfYear % DAILY_PROMPTS.length];
  }, []);

  const refreshPosts = async () => {
    try {
      const allPosts = await api.getPosts();
      setPosts(allPosts);
    } catch (err: any) {
      console.error("Failed to load feed:", err);
    }
  };

  const refreshChats = async (uid: string) => {
    try {
      const userChats = await api.getPrivateChats(uid);
      setChats(userChats);
    } catch (err) {
      console.error("Failed to load chats:", err);
    }
  };

  useEffect(() => {
    const init = async () => {
      try {
        const currentUser = await api.getCurrentUser();
        const status = await api.getSystemStatus();
        setSystemStatus(status);

        if (currentUser) {
          setUser(currentUser);
          setScreen('HOME');
          const saved = await api.getBookmarkedPosts(currentUser.id);
          setBookmarkedPosts(saved);
          refreshChats(currentUser.id);
          if (currentUser.isAdmin) {
             const stats = await api.getAnalytics();
             setAnalytics(stats);
          }
        }
        await refreshPosts();
      } catch (err: any) {
        console.error("Initialization error:", err);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!authEmail || !authPassword) {
      setAuthError("Email and Password are required.");
      return;
    }
    try {
      const u = await api.login(authEmail, authPassword);
      setUser(u);
      setScreen('HOME');
      const saved = await api.getBookmarkedPosts(u.id);
      setBookmarkedPosts(saved);
      refreshChats(u.id);
    } catch (err: any) {
      setAuthError(err.message || "Login error");
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!authEmail || !authUsername || !authPassword) {
      setAuthError("All fields are required.");
      return;
    }
    if (authPassword.length < 6) {
      setAuthError("Password must be at least 6 characters.");
      return;
    }
    try {
      const u = await api.signup(authEmail, authUsername, authPassword, authRole);
      setUser(u);
      setScreen('HOME');
    } catch (err: any) {
      setAuthError(err.message || "Signup error");
    }
  };

  const handleLogout = async () => {
    try {
      await api.logout();
      setUser(null);
      setScreen('WELCOME');
      setAuthEmail('');
      setAuthUsername('');
      setAuthPassword('');
      setBookmarkedPosts([]);
    } catch (err: any) {
      console.error("Logout failed:", err);
    }
  };

  const handleCreatePost = async () => {
    if (systemStatus.isLocked) return;
    if (!user || !newPostContent.trim()) return;
    try {
      const post = await api.createPost(user.id, user.username, user.role, newPostCategory, newPostContent);
      setPosts([post, ...posts]);
      setNewPostContent('');
      setScreen('HOME');
    } catch (err: any) {
      alert(err.message || "Failed to post");
    }
  };

  const handleBookmarkToggle = async (postId: string) => {
    if (!user) return;
    try {
      const updatedBookmarks = await api.toggleBookmark(user.id, postId);
      setUser({ ...user, bookmarks: updatedBookmarks });
      const saved = await api.getBookmarkedPosts(user.id);
      setBookmarkedPosts(saved);
    } catch (err: any) {
      console.error("Bookmark toggle failed:", err);
    }
  };

  const handleTalkPrivately = async (reply: Reply) => {
    if (!user) return;
    if (systemStatus.isLocked) return;
    try {
      const chat = await api.initiatePrivateChat(user, reply);
      refreshChats(user.id);
      setSelectedChatId(chat.id);
      setScreen('CONVERSATION');
    } catch (err: any) {
      alert(err.message || "Failed to start conversation");
    }
  };

  const isPostBookmarked = (id: string) => user?.bookmarks?.includes(id) || false;

  return (
    <div className="flex flex-col min-h-screen max-w-lg mx-auto bg-brand-bg overflow-hidden relative shadow-2xl font-sans text-brand-primary">
      <AnimatePresence mode="wait">
        {loading ? (
          <div className="flex items-center justify-center h-screen">
            <LogoIcon className="w-16 h-16 animate-pulse" />
          </div>
        ) : screen === 'WELCOME' && (
          <motion.div key="welcome" variants={PAGE_VARIANTS} initial="initial" animate="animate" exit="exit" className="flex flex-col items-center justify-center h-screen px-10 text-center">
            <div className="mb-10 flex flex-col items-center">
              <LogoIcon className="w-24 h-24 mb-4" />
              <h1 className="text-3xl font-bold text-brand-primary tracking-tight">BrotherSpace</h1>
              <p className="text-[#3A7AFE] text-[10px] font-bold tracking-[0.3em] uppercase mt-2">Men Supporting Men</p>
            </div>
            <p className="text-brand-secondary text-[16px] leading-relaxed mb-16">Speak freely. You’re not alone.</p>
            <div className="w-full space-y-4">
              <button onClick={() => setScreen('SIGNUP')} className="w-full h-12 bg-brand-accent text-white rounded-brand font-medium text-[15px]">Create Account</button>
              <button onClick={() => setScreen('LOGIN')} className="w-full h-12 bg-transparent text-brand-primary border border-brand-surface rounded-brand font-medium text-[15px]">Sign In</button>
            </div>
          </motion.div>
        )}

        {(screen === 'LOGIN' || screen === 'SIGNUP') && (
          <motion.div key="auth" variants={PAGE_VARIANTS} initial="initial" animate="animate" exit="exit" className="flex flex-col h-screen px-8 pt-12 overflow-y-auto">
            <button onClick={() => setScreen('WELCOME')} className="text-brand-secondary mb-10 flex items-center gap-2 text-sm font-medium">Back</button>
            <h2 className="text-2xl font-semibold mb-8">{screen === 'LOGIN' ? 'Welcome Back' : 'Join the Space'}</h2>
            <form onSubmit={screen === 'LOGIN' ? handleLogin : handleSignup} className="space-y-6 pb-20">
              <div className="space-y-1">
                <label className="text-xs font-bold text-brand-hint uppercase tracking-wider px-1">Email Address</label>
                <input type="email" placeholder="email@example.com" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} className="w-full bg-brand-surface p-4 rounded-brand focus:outline-none border border-transparent focus:border-brand-accent/30" />
              </div>
              
              {screen === 'SIGNUP' && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-brand-hint uppercase tracking-wider px-1">Anonymous Username</label>
                  <input type="text" placeholder="Your display name" value={authUsername} onChange={(e) => setAuthUsername(e.target.value)} className="w-full bg-brand-surface p-4 rounded-brand focus:outline-none border border-transparent focus:border-brand-accent/30" />
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-bold text-brand-hint uppercase tracking-wider px-1">Password</label>
                <input type="password" placeholder="••••••••" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} className="w-full bg-brand-surface p-4 rounded-brand focus:outline-none border border-transparent focus:border-brand-accent/30" />
              </div>

              {screen === 'SIGNUP' && (
                <div>
                  <label className="text-xs font-bold text-brand-hint uppercase tracking-wider px-1 mb-2 block">Tell us about yourself</label>
                  <div className="grid grid-cols-2 gap-2">
                    {ROLES.map(r => (
                      <button key={r} type="button" onClick={() => setAuthRole(r)} className={`h-11 rounded-brand text-[12px] font-semibold border transition-all ${authRole === r ? 'bg-brand-accent text-white border-brand-accent shadow-lg shadow-brand-accent/20' : 'bg-brand-surface text-brand-secondary border-transparent'}`}>{r}</button>
                    ))}
                  </div>
                </div>
              )}
              {authError && <p className="text-red-400 text-xs bg-red-400/10 p-3 rounded-brand border border-red-400/20">{authError}</p>}
              <button type="submit" className="w-full h-12 bg-brand-accent text-white rounded-brand font-medium shadow-xl shadow-brand-accent/20">Confirm</button>
            </form>
          </motion.div>
        )}

        {screen === 'HOME' && (
          <motion.div key="home" variants={PAGE_VARIANTS} initial="initial" animate="animate" exit="exit" className="flex flex-col h-screen w-full">
            <header className="sticky top-0 z-10 bg-brand-bg/95 backdrop-blur-md p-6 flex justify-between items-center border-b border-brand-surface/20">
              <div className="flex items-center gap-3">
                <LogoIcon className="w-8 h-8" />
                <h1 className="text-lg font-bold">BrotherSpace</h1>
              </div>
              <div className="flex items-center gap-3">
                <button onClick={() => setScreen('BOOKMARKS')}><svg className="w-6 h-6 text-brand-hint" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" /></svg></button>
                <button onClick={() => { if(user) refreshChats(user.id); setScreen('MESSAGES'); }}><svg className="w-6 h-6 text-brand-hint" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg></button>
                <button onClick={handleLogout} className="text-brand-hint text-sm">Logout</button>
              </div>
            </header>
            <main className="flex-1 overflow-y-auto px-5 py-6">
              <DailyPrompt prompt={dailyPrompt} onClick={(p) => { setActivePrompt(p); setScreen('CREATE'); }} />
              <SafetyBanner />
              <div className="space-y-4">
                {posts.map((post, i) => (
                  <PostCard 
                    key={post.id} 
                    post={post} 
                    onClick={(id) => { setSelectedPostId(id); setScreen('DETAILS'); }} 
                    isBookmarked={isPostBookmarked(post.id)}
                    onBookmark={handleBookmarkToggle}
                    isOwnPost={user?.id === post.user_id}
                  />
                ))}
              </div>
            </main>
            {!systemStatus.isLocked && (
              <button onClick={() => setScreen('CREATE')} className="fixed bottom-8 right-8 w-14 h-14 bg-brand-accent text-white rounded-full shadow-xl flex items-center justify-center z-20">+</button>
            )}
          </motion.div>
        )}

        {screen === 'MESSAGES' && (
          <motion.div key="messages" variants={PAGE_VARIANTS} initial="initial" animate="animate" exit="exit" className="flex flex-col h-screen w-full">
            <header className="p-6 border-b border-brand-surface/20 flex items-center gap-4">
              <button onClick={() => setScreen('HOME')}>Back</button>
              <h1 className="text-lg font-bold">Conversations</h1>
            </header>
            <main className="flex-1 overflow-y-auto p-5">
              {chats.map(chat => (
                <button key={chat.id} onClick={() => { setSelectedChatId(chat.id); setScreen('CONVERSATION'); }} className="w-full p-4 bg-brand-surface rounded-brand mb-2 text-left">
                  <span className="font-bold block">{chat.initiator_id === user?.id ? chat.receiver_name : chat.initiator_name}</span>
                  <span className="text-brand-secondary text-xs">{chat.last_message || 'New request...'}</span>
                </button>
              ))}
            </main>
          </motion.div>
        )}

        {screen === 'CONVERSATION' && (
          <motion.div key="conversation" variants={PAGE_VARIANTS} initial="initial" animate="animate" exit="exit" className="w-full h-full">
            <PrivateConversationView 
               chat={chats.find(c => c.id === selectedChatId)!} 
               user={user!} 
               onBack={() => setScreen('MESSAGES')} 
               isSystemLocked={systemStatus.isLocked} 
            />
          </motion.div>
        )}

        {screen === 'CREATE' && (
          <motion.div key="create" variants={PAGE_VARIANTS} initial="initial" animate="animate" exit="exit" className="flex flex-col h-screen w-full p-6">
            <button onClick={() => setScreen('HOME')} className="mb-8">Cancel</button>
            <h2 className="text-2xl font-bold mb-6">What's on your mind?</h2>
            <div className="grid grid-cols-3 gap-2 mb-4">
              {CATEGORIES.map(cat => (
                <button key={cat} onClick={() => setNewPostCategory(cat)} className={`h-9 rounded-brand text-[11px] font-bold border ${newPostCategory === cat ? 'bg-brand-accent text-white' : 'bg-brand-surface text-brand-secondary'}`}>{cat}</button>
              ))}
            </div>
            <textarea value={newPostContent} onChange={(e) => setNewPostContent(e.target.value)} className="flex-1 bg-brand-surface p-5 rounded-brand resize-none focus:outline-none mb-6" placeholder="Type here..." />
            <button onClick={handleCreatePost} className="w-full h-12 bg-brand-accent text-white rounded-brand font-medium">Post Anonymously</button>
          </motion.div>
        )}

        {screen === 'DETAILS' && (
          <motion.div key="details" variants={PAGE_VARIANTS} initial="initial" animate="animate" exit="exit" className="w-full h-full">
            <PostDetailsView 
              post={posts.find(p => p.id === selectedPostId)!} 
              onBack={() => setScreen('HOME')} 
              user={user!} 
              isSystemLocked={systemStatus.isLocked}
              onTalkPrivately={handleTalkPrivately}
            />
          </motion.div>
        )}

        {screen === 'BOOKMARKS' && (
          <motion.div key="bookmarks" variants={PAGE_VARIANTS} initial="initial" animate="animate" exit="exit" className="flex flex-col h-screen w-full">
            <header className="p-6 border-b border-brand-surface/20 flex items-center gap-4">
              <button onClick={() => setScreen('HOME')}>Back</button>
              <h1 className="text-lg font-bold">Bookmarks</h1>
            </header>
            <main className="flex-1 p-5 overflow-y-auto">
               {bookmarkedPosts.map((post, i) => (
                  <PostCard key={post.id} post={post} index={i} onClick={(id) => { setSelectedPostId(id); setScreen('DETAILS'); }} isBookmarked={true} onBookmark={handleBookmarkToggle} isOwnPost={user?.id === post.user_id} />
               ))}
            </main>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const PostDetailsView: React.FC<{ post: Post, onBack: () => void, user: User, isSystemLocked: boolean, onTalkPrivately: (r: Reply) => void }> = ({ post, onBack, user, isSystemLocked, onTalkPrivately }) => {
  const [replies, setReplies] = useState<Reply[]>([]);
  const [newReply, setNewReply] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (post) {
      api.getReplies(post.id).then(setReplies).finally(() => setLoading(false));
    }
  }, [post?.id]);

  const handleSendReply = async () => {
    if (!newReply.trim()) return;
    try {
      const r = await api.createReply(post.id, user.id, user.username, user.role, newReply);
      setReplies([...replies, r]);
      setNewReply('');
    } catch (err: any) { alert(err.message); }
  };

  if (!post) return <div className="p-20 text-center">Post not found</div>;

  return (
    <div className="flex flex-col h-screen w-full bg-brand-bg">
      <header className="p-6 border-b border-brand-surface/20 flex items-center gap-4">
        <button onClick={onBack}>Back</button>
        <h1 className="text-lg font-bold">Support</h1>
      </header>
      <main className="flex-1 p-5 overflow-y-auto">
        <div className="mb-8 p-6 bg-brand-surface rounded-brand">
          <p className="text-brand-secondary text-sm mb-2">{post.anon_name} • {post.category}</p>
          <p className="text-xl">{post.content}</p>
        </div>
        <div className="space-y-4">
          {replies.map((reply, i) => (
            <ReplyItem key={reply.id} reply={reply} index={i} onHelpful={(id) => { api.markHelpful(id); setReplies(prev => prev.map(r => r.id === id ? {...r, helpful_count: r.helpful_count+1} : r)); }} onTalkPrivately={onTalkPrivately} onReport={() => {}} currentUserId={user.id} />
          ))}
        </div>
      </main>
      {!isSystemLocked && (
        <div className="p-4 bg-brand-surface border-t border-brand-bg flex gap-2">
          <input value={newReply} onChange={(e) => setNewReply(e.target.value)} className="flex-1 bg-brand-bg p-3 rounded-brand focus:outline-none" placeholder="Add support..." />
          <button onClick={handleSendReply} className="px-4 bg-brand-accent rounded-brand text-white font-bold">Send</button>
        </div>
      )}
    </div>
  );
};

const PrivateConversationView: React.FC<{ chat: PrivateChat, user: User, onBack: () => void, isSystemLocked: boolean }> = ({ chat: initialChat, user, onBack, isSystemLocked }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chat, setChat] = useState<PrivateChat>(initialChat);
  const [newMessage, setNewMessage] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const msgs = await api.getChatMessages(chat.id);
        setMessages(msgs);
      } catch (e) {}
    };
    load();
    const interval = setInterval(load, 4000);
    return () => clearInterval(interval);
  }, [chat.id]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  const handleSendMessage = async () => {
    if (isSystemLocked || !newMessage.trim() || chat.status !== 'ACTIVE') return;
    try {
      const msg = await api.sendMessage(chat.id, user.id, newMessage);
      setMessages([...messages, msg]);
      setNewMessage('');
    } catch (err: any) { alert(err.message); }
  };

  const otherName = chat.initiator_id === user.id ? chat.receiver_name : chat.initiator_name;

  return (
    <div className="flex flex-col h-screen bg-brand-bg">
      <header className="p-4 border-b border-brand-surface/20 flex justify-between items-center bg-brand-bg">
        <button onClick={onBack}>Back</button>
        <span className="font-bold">{otherName}</span>
        <button onClick={() => { if(confirm("Block?")) { api.blockChat(chat.id, user.id); onBack(); }}} className="text-brand-hint text-xs">Block</button>
      </header>
      <main ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-4">
        {chat.status === 'PENDING' ? (
          <div className="text-center py-20">
            {chat.receiver_id === user.id ? (
              <button onClick={async () => { await api.acceptChat(chat.id); setChat({...chat, status: 'ACTIVE'}); }} className="p-4 bg-brand-accent text-white rounded-brand">Accept Conversation</button>
            ) : <p className="text-brand-hint italic">Waiting for connection...</p>}
          </div>
        ) : messages.map(m => (
          <div key={m.id} className={`flex ${m.sender_id === user.id ? 'justify-end' : 'justify-start'}`}>
            <div className={`p-3 rounded-brand max-w-[80%] ${m.sender_id === user.id ? 'bg-brand-accent text-white' : 'bg-brand-surface'}`}>{m.content}</div>
          </div>
        ))}
      </main>
      {chat.status === 'ACTIVE' && (
        <div className="p-4 bg-brand-surface flex gap-2">
          <input value={newMessage} onChange={(e) => setNewMessage(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSendMessage()} className="flex-1 bg-brand-bg p-3 rounded-brand focus:outline-none" placeholder="Message..." />
          <button onClick={handleSendMessage} className="p-3 bg-brand-accent text-white rounded-brand">Send</button>
        </div>
      )}
    </div>
  );
};

export default App;


import React from 'react';
import { Post } from '../types';
import { motion } from 'framer-motion';

interface PostCardProps {
  post: Post;
  onClick: (id: string) => void;
  index?: number;
  isBookmarked?: boolean;
  onBookmark?: (id: string) => void;
  isOwnPost?: boolean;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
}

const PostCard: React.FC<PostCardProps> = ({ 
  post, 
  onClick, 
  index = 0, 
  isBookmarked = false, 
  onBookmark,
  isOwnPost = false,
  onEdit,
  onDelete
}) => {
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const shareData = {
      title: 'BrotherSpace Support',
      text: `"${post.content}" - Shared from BrotherSpace`,
      url: window.location.href,
    };
    try {
      if (navigator.share && navigator.canShare(shareData)) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareData.text);
      }
    } catch (err) {
      console.error('Error sharing:', err);
    }
  };

  const handleBookmark = (e: React.MouseEvent) => {
    e.stopPropagation();
    onBookmark?.(post.id);
  };

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    onEdit?.(post.id);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete?.(post.id);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03, duration: 0.4 }}
      whileTap={{ scale: 0.99 }}
      onClick={() => onClick(post.id)}
      className="bg-brand-surface p-5 rounded-brand mb-4 cursor-pointer relative group transition-colors hover:bg-[#252a30]"
    >
      <div className="flex justify-between items-start mb-3">
        <span className="text-brand-accent text-xs font-semibold tracking-wide px-2 py-0.5 bg-brand-accent/5 rounded-md border border-brand-accent/10">
          {post.category}
        </span>
        <div className="flex items-center gap-3">
          {isOwnPost && (
            <div className="flex items-center gap-1">
              <button 
                onClick={handleEdit}
                className="p-1.5 text-brand-hint hover:text-brand-accent transition-colors"
                title="Edit Post"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
              </button>
              <button 
                onClick={handleDelete}
                className="p-1.5 text-brand-hint hover:text-red-400 transition-colors"
                title="Delete Post"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
          )}
          <span className="text-brand-secondary text-xs font-normal">
            {formatDate(post.created_at)}
          </span>
        </div>
      </div>
      
      <p className="text-brand-primary text-base leading-relaxed mb-4 font-normal line-clamp-4">
        {post.content}
      </p>
      
      <div className="flex items-center justify-between border-t border-brand-bg/50 pt-4">
        <div className="flex flex-col gap-0.5">
          <span className="text-brand-secondary text-sm font-medium">
            {post.anon_name}
          </span>
          <span className="text-[11px] text-brand-hint uppercase tracking-wider font-medium">
            {post.role}
          </span>
        </div>
        
        <div className="flex items-center gap-1.5">
          <button 
            onClick={handleBookmark}
            className={`p-2 rounded-full transition-colors ${isBookmarked ? 'text-brand-accent bg-brand-accent/10' : 'text-brand-hint hover:text-brand-accent'}`}
          >
            <svg className="w-5 h-5" fill={isBookmarked ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
            </svg>
          </button>

          <button 
            onClick={handleShare}
            className="p-2 text-brand-hint hover:text-brand-accent transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
            </svg>
          </button>
          
          <div className="flex items-center text-brand-secondary text-sm ml-2">
            <svg className="w-5 h-5 mr-1 text-brand-hint" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            <span className="font-medium">{post.reply_count}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default PostCard;

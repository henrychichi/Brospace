
import React from 'react';
import { Reply } from '../types';
import AudioPlayer from './AudioPlayer';
import { motion } from 'framer-motion';

interface ReplyItemProps {
  reply: Reply;
  onHelpful: (id: string) => void;
  onTalkPrivately: (reply: Reply) => void;
  onReport: (id: string) => void;
  index?: number;
  currentUserId?: string;
}

const ReplyItem: React.FC<ReplyItemProps> = ({ reply, onHelpful, onTalkPrivately, onReport, index = 0, currentUserId }) => {
  const isOwnReply = currentUserId === reply.user_id;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.05, 0.4) }}
      className="mb-4"
    >
      <div className="bg-brand-surface p-5 rounded-brand border border-transparent hover:border-brand-bg/20 transition-all">
        <div className="flex justify-between items-start mb-3">
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-brand-primary text-sm font-semibold">
                {reply.anon_name}
              </span>
              {isOwnReply && (
                <span className="text-[10px] text-brand-accent bg-brand-accent/10 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">
                  You
                </span>
              )}
            </div>
            <span className="text-[11px] text-brand-secondary font-medium uppercase tracking-wide">
              {reply.role}
            </span>
          </div>
          <span className="text-brand-hint text-[11px] font-normal">
            {new Date(reply.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
        
        {reply.audio_data && (
          <div className="mb-4">
            <AudioPlayer audioData={reply.audio_data} />
          </div>
        )}
        
        {reply.content && (
          <p className="text-brand-primary text-sm leading-relaxed mb-4 font-normal whitespace-pre-wrap">
            {reply.content}
          </p>
        )}
        
        <div className="flex items-center justify-between gap-4 pt-3 border-t border-brand-bg/50">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => onHelpful(reply.id)}
              className="flex items-center gap-1.5 text-brand-secondary hover:text-brand-accent transition-colors group"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M14 10h4.708C19.746 10 20.5 10.888 20.5 11.97v.266c0 .414-.143.812-.404 1.132l-2.4 2.93a2.5 2.5 0 01-1.928.902h-4.268a.5.5 0 01-.5-.5V10.5h1V10zM10.5 10.5H6a2 2 0 00-2 2v6a2 2 0 002 2h4.5v-9.5z" />
              </svg>
              <span className="text-xs font-medium">Helpful {reply.helpful_count > 0 && `(${reply.helpful_count})`}</span>
            </button>
            
            {!isOwnReply && (
              <button 
                onClick={() => onTalkPrivately(reply)}
                className="flex items-center gap-1.5 text-brand-secondary hover:text-brand-accent transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                <span className="text-xs font-medium">Connect</span>
              </button>
            )}
          </div>

          <button 
            onClick={() => onReport(reply.id)}
            className="text-brand-hint text-[11px] font-medium hover:text-red-400 transition-colors uppercase tracking-wider"
          >
            Report
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default ReplyItem;

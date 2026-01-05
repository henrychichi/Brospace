
import React from 'react';
import { motion } from 'framer-motion';

interface DailyPromptProps {
  prompt: string;
  onClick: (prompt: string) => void;
}

const DailyPrompt: React.FC<DailyPromptProps> = ({ prompt, onClick }) => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileTap={{ scale: 0.98 }}
      onClick={() => onClick(prompt)}
      className="bg-gradient-to-br from-[#1e2541] to-brand-surface p-6 rounded-brand mb-8 cursor-pointer relative overflow-hidden group border border-[#3A7AFE]/20 hover:border-brand-accent/50 transition-all shadow-lg"
    >
      {/* Decorative accent element */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-brand-accent/5 rounded-full -mr-16 -mt-16 blur-3xl" />
      
      <div className="relative z-10">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-1.5 h-4 bg-brand-accent rounded-full shadow-sm shadow-brand-accent/40" />
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-accent">Brotherhood Prompt</span>
        </div>
        <h3 className="text-[19px] font-bold text-brand-primary leading-tight tracking-tight">
          "{prompt}"
        </h3>
        <div className="mt-5 flex items-center text-brand-secondary text-[13px] font-semibold group-hover:text-brand-accent transition-colors">
          Share your strength anonymously
          <svg className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </div>
      </div>
    </motion.div>
  );
};

export default DailyPrompt;

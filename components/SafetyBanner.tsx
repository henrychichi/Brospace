
import React from 'react';
import { SAFETY_MESSAGE } from '../constants';
import { motion } from 'framer-motion';

const SafetyBanner: React.FC = () => {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="bg-brand-surface/50 border-l-4 border-brand-accent p-4 mb-8 rounded-r-brand mx-1"
    >
      <div className="flex items-start gap-3">
        <svg className="w-5 h-5 text-brand-accent mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <div>
          <h4 className="text-[12px] font-semibold text-brand-primary mb-1">Support Guide</h4>
          <p className="text-brand-secondary text-sm leading-relaxed italic">
            "{SAFETY_MESSAGE}"
          </p>
        </div>
      </div>
    </motion.div>
  );
};

export default SafetyBanner;

import React from 'react';
import { Tv, Play, Info } from 'lucide-react';
import { motion } from 'motion/react';
import { Channel } from '../types';

interface ChannelCardProps {
  channel: Channel;
  isSelected: boolean;
  onSelect: (channel: Channel) => void;
  onShowDetails: (channel: Channel) => void;
}

const ChannelCard: React.FC<ChannelCardProps> = ({ 
  channel, 
  isSelected, 
  onSelect, 
  onShowDetails 
}) => {
  const [imgError, setImgError] = React.useState(false);

  return (
    <motion.div
      layout
      transition={{ type: 'spring', stiffness: 350, damping: 30 }}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ scale: 1.02 }}
      className={`group relative overflow-hidden bg-zinc-900/40 border transition-all duration-300 ${
        isSelected 
          ? 'border-indigo-500 ring-1 ring-indigo-500/50' 
          : 'border-white/5 hover:border-white/20'
      }`}
    >
      <div className="aspect-video relative overflow-hidden bg-black/40">
        {/* Live Badge for broadcasting channels */}
        <div className="absolute top-2 left-2 z-20 flex items-center gap-1.5 bg-red-600/90 text-white text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full shadow-lg backdrop-blur-md border border-red-400/40">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
          </span>
          <span>LIVE</span>
        </div>

        {isSelected && (
          <div className="absolute top-2 right-2 z-20 bg-indigo-600/90 text-white text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-full shadow-lg border border-indigo-400/40 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-300 animate-pulse" />
            <span>PLAYING</span>
          </div>
        )}

        {!channel.logo || imgError ? (
          <div className="absolute inset-0 flex items-center justify-center text-zinc-700">
            <Tv className="w-12 h-12" />
          </div>
        ) : (
          <img
            src={channel.logo}
            alt={channel.name}
            className="w-full h-full object-contain p-4 group-hover:scale-110 transition-transform duration-500"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
          />
        )}
        
        {/* Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
          <div className="flex gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onSelect(channel);
              }}
              className="flex-1 bg-white text-black py-2 text-[10px] font-bold uppercase flex items-center justify-center gap-2 hover:bg-indigo-500 hover:text-white transition-colors"
            >
              <Play className="w-3 h-3 fill-current" />
              Watch
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onShowDetails(channel);
              }}
              className="p-2 bg-zinc-800 text-white hover:bg-zinc-700 transition-colors"
            >
              <Info className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="p-3 flex items-center justify-between">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-medium text-white truncate group-hover:text-indigo-400 transition-colors">
            {channel.name}
          </h3>
          <p className="text-[10px] text-zinc-500 uppercase tracking-wider mt-1 truncate">
            {channel.group || 'General'}
          </p>
        </div>
        <div className="flex items-center gap-1.5 ml-2 flex-shrink-0" title="Active Broadcasting Signal">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
          </span>
        </div>
      </div>
    </motion.div>
  );
};

export default ChannelCard;

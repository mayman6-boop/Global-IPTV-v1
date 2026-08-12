import React from 'react';
import { X, Tv, Play, Info, Copy, ExternalLink, Calendar, MapPin, Languages, Hash, Target, Sliders, Shield, AlertTriangle, Globe } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Channel } from '../types';

interface ChannelDetailsModalProps {
  channel: Channel | null;
  onClose: () => void;
  onPlay: (channel: Channel) => void;
  hasCopyPermission: boolean;
  myApplicationStatus: string | null;
  onRequestAccess: () => void;
}

const ChannelDetailsModal: React.FC<ChannelDetailsModalProps> = ({
  channel,
  onClose,
  onPlay,
  hasCopyPermission,
  myApplicationStatus,
  onRequestAccess
}) => {
  if (!channel) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          className="bg-[#0c0c0e] border border-white/10 w-full max-w-2xl overflow-hidden shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header Image/Logo */}
          <div className="h-48 relative bg-zinc-900 overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-t from-[#0c0c0e] to-transparent z-10" />
            {channel.logo ? (
              <img 
                src={channel.logo} 
                alt="" 
                className="w-full h-full object-contain p-8 relative z-0 opacity-50 blur-sm scale-110" 
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center opacity-10">
                <Tv className="w-32 h-32" />
              </div>
            )}
            
            <button 
              onClick={onClose}
              className="absolute top-4 right-4 z-20 p-2 bg-black/40 hover:bg-black/60 rounded-full text-white transition-all"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="absolute bottom-6 left-8 z-20 flex items-center gap-6">
              <div className="w-20 h-20 bg-black/60 border border-white/10 rounded-2xl flex items-center justify-center p-3 shadow-2xl">
                {channel.logo ? (
                  <img src={channel.logo} alt="" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                ) : (
                  <Tv className="w-8 h-8 text-zinc-500" />
                )}
              </div>
              <div>
                <h2 className="text-2xl font-black text-white tracking-tight">{channel.name}</h2>
                <div className="flex items-center gap-3 mt-1">
                  <span className="px-2 py-0.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[10px] font-black uppercase tracking-widest">Live Signal</span>
                  <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">{channel.group || 'General'}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Metadata */}
            <div className="space-y-6">
              <div className="space-y-4">
                <p className="text-[10px] font-black text-zinc-600 uppercase tracking-widest border-b border-white/5 pb-2">Transmission Data</p>
                <div className="grid grid-cols-1 gap-3">
                  <div className="flex items-center gap-3 text-sm text-zinc-400 bg-white/5 p-3 rounded-xl border border-white/5">
                    <Hash className="w-4 h-4 text-indigo-400" />
                    <span className="font-mono text-xs">{channel.url.substring(0, 30)}...</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-zinc-400 bg-white/5 p-3 rounded-xl border border-white/5">
                    <Globe className="w-4 h-4 text-indigo-400" />
                    <span>Region: {channel.group?.split('-')[0] || 'Global'}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-zinc-400 bg-white/5 p-3 rounded-xl border border-white/5">
                    <Target className="w-4 h-4 text-indigo-400" />
                    <span>Category: {channel.group || 'Unknown'}</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-3 pt-4">
                <button
                  onClick={() => onPlay(channel)}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-4 rounded-2xl flex items-center justify-center gap-3 font-bold transition-all shadow-lg shadow-indigo-500/20"
                >
                  <Play className="w-5 h-5 fill-current" />
                  INITIATE STREAM
                </button>
                
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      if (hasCopyPermission) {
                        navigator.clipboard.writeText(channel.url);
                        alert('Stream link synchronized to clipboard.');
                      } else {
                        onRequestAccess();
                      }
                    }}
                    className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold uppercase transition-all ${
                      hasCopyPermission 
                        ? 'bg-white/5 text-white hover:bg-white/10' 
                        : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                    }`}
                  >
                    <Copy className="w-4 h-4" />
                    Copy Stream
                  </button>
                  <button
                    onClick={() => window.open(channel.url, '_blank')}
                    className="flex-1 flex items-center justify-center gap-2 py-3 bg-white/5 text-white hover:bg-white/10 rounded-xl text-xs font-bold uppercase transition-all"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Direct Link
                  </button>
                </div>
              </div>
            </div>

            {/* AI Summary / Placeholder */}
            <div className="bg-white/5 rounded-3xl p-6 border border-white/10 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Shield className="w-4 h-4 text-indigo-400" />
                  <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Protocol Intel</span>
                </div>
                <p className="text-sm text-zinc-400 leading-relaxed italic">
                  "Real-time metadata acquisition in progress. This signal originates from a {channel.group || 'verified'} transmission hub. Signal integrity: 98.4%. Standard decryption protocols active."
                </p>
              </div>
              
              {!hasCopyPermission && (
                <div className="mt-8 p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl">
                  <div className="flex items-center gap-3 text-amber-500 mb-2">
                    <AlertTriangle className="w-4 h-4" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Access Restricted</span>
                  </div>
                  <p className="text-[10px] text-amber-500/80 leading-relaxed uppercase font-medium">
                    Stream link encryption is active. Request authorization to synchronize data locally.
                  </p>
                  <button 
                    onClick={onRequestAccess}
                    className="mt-3 w-full py-2 bg-amber-500 text-black text-[10px] font-black uppercase tracking-widest rounded-lg hover:bg-amber-400 transition-colors"
                  >
                    Request Protocol Sync
                  </button>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default ChannelDetailsModal;

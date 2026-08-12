import React from 'react';
import { 
  User as UserIcon, Star, History, Tv, Activity, 
  Settings, Shield, ChevronRight, Play, ExternalLink
} from 'lucide-react';
import { motion } from 'motion/react';
import { User } from 'firebase/auth';
import { UserProfile, WatchEvent, Channel, Recommendation } from '../types';

interface ProfileViewProps {
  user: User;
  profile: UserProfile | null;
  watchHistory: WatchEvent[];
  favorites: Channel[];
  channels: Channel[];
  recommendations: Recommendation[];
}

const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  profile,
  watchHistory,
  favorites,
  channels,
  recommendations
}) => {
  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Profile Hero */}
      <div className="relative overflow-hidden p-8 bg-zinc-900/40 border border-white/5 rounded-3xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-600/10 blur-[100px] pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row items-center gap-8">
          <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 p-1 shadow-2xl">
            <div className="w-full h-full rounded-full bg-[#0a0a0c] flex items-center justify-center overflow-hidden">
              {user.photoURL ? (
                <img src={user.photoURL} alt="" className="w-full h-full object-cover" />
              ) : (
                <UserIcon className="w-10 h-10 text-indigo-400" />
              )}
            </div>
          </div>
          <div className="text-center md:text-left flex-1">
            <h2 className="text-3xl font-black text-white tracking-tighter mb-2">
              Welcome back, {user.displayName || user.email?.split('@')[0]}
            </h2>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4">
              <div className="flex items-center gap-2 px-3 py-1 bg-white/5 border border-white/5 rounded-full">
                <Shield className="w-3.5 h-3.5 text-indigo-400" />
                <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">{profile?.role || 'Viewer'}</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-1 bg-indigo-950/40 border border-indigo-500/20 rounded-full" title="Combined Secure iUID (UID + UUID)">
                <Activity className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
                <span className="text-[10px] font-mono font-black text-indigo-300 uppercase tracking-wider">
                  iUID: {profile?.iuid || `iuid_${user.uid.substring(0, 8)}`}
                </span>
              </div>
              <p className="text-xs text-zinc-500 font-medium">Member since {user.metadata.creationTime ? new Date(user.metadata.creationTime).toLocaleDateString() : 'N/A'}</p>
            </div>
          </div>
          <div className="flex gap-3">
             <button className="p-4 bg-white/5 border border-white/10 rounded-2xl text-zinc-400 hover:text-white hover:border-white/20 transition-all">
                <Settings className="w-5 h-5" />
             </button>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 bg-white/5 border border-white/5 rounded-3xl hover:border-indigo-500/20 transition-all group">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-indigo-500/10 rounded-2xl">
              <Star className="w-6 h-6 text-indigo-400" />
            </div>
            <ChevronRight className="w-5 h-5 text-zinc-700 group-hover:text-indigo-400 transition-colors" />
          </div>
          <p className="text-sm font-bold text-zinc-500 uppercase tracking-widest">Favorites</p>
          <p className="text-4xl font-black text-white mt-1">{favorites.length}</p>
        </div>

        <div className="p-6 bg-white/5 border border-white/5 rounded-3xl hover:border-emerald-500/20 transition-all group">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-emerald-500/10 rounded-2xl">
              <History className="w-6 h-6 text-emerald-400" />
            </div>
            <ChevronRight className="w-5 h-5 text-zinc-700 group-hover:text-emerald-400 transition-colors" />
          </div>
          <p className="text-sm font-bold text-zinc-500 uppercase tracking-widest">Watch Time</p>
          <p className="text-4xl font-black text-white mt-1">
            {Math.round(watchHistory.reduce((acc, h) => acc + (h.duration || 0), 0) / 60)}m
          </p>
        </div>

        <div className="p-6 bg-white/5 border border-white/5 rounded-3xl hover:border-amber-500/20 transition-all group">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-amber-500/10 rounded-2xl">
              <Tv className="w-6 h-6 text-amber-400" />
            </div>
            <ChevronRight className="w-5 h-5 text-zinc-700 group-hover:text-amber-400 transition-colors" />
          </div>
          <p className="text-sm font-bold text-zinc-500 uppercase tracking-widest">Sessions</p>
          <p className="text-4xl font-black text-white mt-1">{watchHistory.length}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recommendations */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-black text-white uppercase tracking-tighter">AI Discovery</h3>
            <span className="text-[10px] font-bold text-indigo-400 uppercase bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">Omni Engine Active</span>
          </div>
          <div className="space-y-3">
            {recommendations.length > 0 ? (
              recommendations.map((rec, idx) => (
                <div key={idx} className="p-4 bg-white/5 border border-white/5 rounded-2xl hover:bg-white/10 transition-all flex items-center gap-4">
                  <div className="w-12 h-12 bg-black/40 rounded-xl flex items-center justify-center shrink-0">
                    <Tv className="w-6 h-6 text-indigo-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-white truncate">{rec.name || 'Unknown Channel'}</p>
                    <p className="text-[10px] text-zinc-500 truncate uppercase">{rec.reason}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-black text-indigo-400">{Math.round(rec.score * 100)}%</p>
                    <p className="text-[8px] text-zinc-600 uppercase font-bold">Match</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center bg-white/5 border border-dashed border-white/10 rounded-2xl">
                <p className="text-sm text-zinc-500">Watching history required for neural indexing.</p>
              </div>
            )}
          </div>
        </div>

        {/* Watch History */}
        <div className="space-y-4">
           <h3 className="text-lg font-black text-white uppercase tracking-tighter">Watch History</h3>
           <div className="space-y-3">
             {watchHistory.slice(0, 5).map((event) => (
               <div key={event.id} className="p-4 bg-white/5 border border-white/5 rounded-2xl flex items-center gap-4 group">
                 <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-white group-hover:text-indigo-400 transition-colors truncate">{event.channelName}</p>
                    <p className="text-[10px] text-zinc-500 uppercase font-medium">{new Date(event.timestamp).toLocaleString()}</p>
                 </div>
                 <div className="text-right">
                    <p className="text-xs font-mono text-zinc-400">{event.duration}s</p>
                 </div>
               </div>
             ))}
             {watchHistory.length === 0 && (
               <div className="p-8 text-center bg-white/5 border border-dashed border-white/10 rounded-2xl text-zinc-500">
                 No history recorded yet.
               </div>
             )}
           </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileView;

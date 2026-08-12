import React, { useState } from 'react';
import { 
  Tv, ListVideo, Globe, Search, Settings, Plus, Sliders,
  User, Database, Shield, LayoutGrid, List as ListIcon,
  Folders, History, Star, Activity, LogOut, LogIn, ChevronDown, ChevronRight, Trash2, ShieldAlert, Wifi
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { User as FirebaseUser } from 'firebase/auth';
import { UserProfile, Role } from '../types';

interface NavigationProps {
  activeTab: string; // current active mode ID in App
  setActiveTab: (tab: string) => void;
  user: FirebaseUser | null;
  profile: UserProfile | null;
  userRole: Role | null;
  onSignOut: () => void;
  onSignIn: () => void;
  customPlaylists: { id: string; name: string; url: string }[];
  onAddPlaylist: (name: string, url: string) => void;
  onRemovePlaylist: (id: string) => void;
  favoritesCount: number;
  recentCount: number;
}

const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  setActiveTab,
  user,
  profile,
  userRole,
  onSignOut,
  onSignIn,
  customPlaylists,
  onAddPlaylist,
  onRemovePlaylist,
  favoritesCount,
  recentCount
}) => {
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);
  const [isCountriesOpen, setIsCountriesOpen] = useState(false);
  const [isServersOpen, setIsServersOpen] = useState(true);
  const [showAddServer, setShowAddServer] = useState(false);
  const [newServerName, setNewServerName] = useState('');
  const [newServerUrl, setNewServerUrl] = useState('');

  const mainNavItems = [
    { id: 'all', name: 'All Channels', icon: Tv },
    { id: 'modes', name: 'Modes & Filters', icon: Sliders },
    { id: 'favorites', name: 'Favorites', icon: Star, badge: favoritesCount > 0 ? favoritesCount : undefined, badgeColor: 'bg-indigo-500 text-white' },
    { id: 'recent', name: 'Watch History', icon: History, badge: recentCount > 0 ? recentCount : undefined, badgeColor: 'bg-zinc-700 text-zinc-300' },
    { id: 'servers_manage', name: 'Manage Servers', icon: Database },
    { id: 'profile', name: 'Account & Discovery', icon: User },
  ];

  const categories = [
    { id: 'sports', name: 'Sports', count: '185+' },
    { id: 'news', name: 'News', count: '500+' },
    { id: 'movies', name: 'Movies', count: '265+' },
    { id: 'entertainment', name: 'Entertainment', count: '280+' },
    { id: 'kids', name: 'Kids', count: '170+' },
    { id: 'music', name: 'Music', count: '390+' },
    { id: 'documentary', name: 'Documentaries', count: '55+' },
    { id: 'lifestyle', name: 'Lifestyle', count: '70+' },
  ];

  const countries = [
    { id: 'us', name: 'United States 🇺🇸', count: '1,500+' },
    { id: 'uk', name: 'United Kingdom 🇬🇧', count: '300+' },
    { id: 'ca', name: 'Canada 🇨🇦', count: '150+' },
    { id: 'au', name: 'Australia 🇦🇺', count: '100+' },
    { id: 'de', name: 'Germany 🇩🇪', count: '260+' },
    { id: 'fr', name: 'France 🇫🇷', count: '240+' },
    { id: 'in', name: 'India 🇮🇳', count: '200+' },
  ];

  const handleAddServerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newServerName.trim() && newServerUrl.trim()) {
      onAddPlaylist(newServerName.trim(), newServerUrl.trim());
      setNewServerName('');
      setNewServerUrl('');
      setShowAddServer(false);
    }
  };

  const isAdmin = userRole?.permissions.canManageUsers || profile?.role === 'admin';

  return (
    <div className="flex flex-col h-full bg-[#09090b] border-r border-white/5 w-64 overflow-hidden select-none shrink-0 relative z-20">
      {/* Brand Header */}
      <div className="p-5 flex items-center justify-between border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-black/60 p-1.5 rounded-xl border border-white/10 shadow-lg flex items-center justify-center shrink-0">
            <img 
              src="https://upload.wikimedia.org/wikipedia/commons/6/6f/IPTV.png" 
              alt="IPTV Logo" 
              className="w-full h-full object-contain" 
              referrerPolicy="no-referrer"
            />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-white tracking-tight flex items-center gap-1">
              IPTV<span className="text-indigo-400 font-medium text-xs">STREAM</span>
            </h1>
            <div className="flex items-center gap-1.5 mt-0.5">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[9px] font-mono text-zinc-400 uppercase tracking-widest">Signal Ready</span>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Links Scroll Area */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6 custom-scrollbar no-scrollbar">
        
        {/* Main Section */}
        <div className="space-y-1">
          <p className="px-3 text-[10px] font-bold text-zinc-600 uppercase tracking-widest mb-2">Main Menu</p>
          {mainNavItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative ${
                  isActive 
                    ? 'bg-indigo-600/15 text-indigo-400 border border-indigo-500/10' 
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/5 border border-transparent'
                }`}
              >
                <item.icon className={`w-4 h-4 transition-colors ${isActive ? 'text-indigo-400' : 'text-zinc-500 group-hover:text-indigo-400'}`} />
                <span className="text-xs font-semibold">{item.name}</span>
                {item.badge !== undefined && (
                  <span className={`ml-auto text-[9px] font-bold px-1.5 py-0.5 rounded-full ${item.badgeColor}`}>
                    {item.badge}
                  </span>
                )}
                {isActive && (
                  <motion.div 
                    layoutId="active-bar" 
                    className="absolute left-0 w-1 top-2 bottom-2 rounded-r-full bg-indigo-500" 
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Servers Section */}
        <div className="space-y-1">
          <div className="flex items-center justify-between px-3 mb-2">
            <button 
              onClick={() => setIsServersOpen(!isServersOpen)}
              className="flex items-center gap-1 text-[10px] font-bold text-zinc-600 hover:text-zinc-400 uppercase tracking-widest"
            >
              {isServersOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
              Signal Sources
            </button>
            <button 
              onClick={() => setShowAddServer(!showAddServer)}
              className="p-1 rounded-md text-zinc-500 hover:text-indigo-400 hover:bg-white/5 transition-colors"
              title="Add Signal Server"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <AnimatePresence>
            {showAddServer && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={handleAddServerSubmit}
                className="bg-white/5 border border-white/10 rounded-xl p-3 mb-3 space-y-2 overflow-hidden"
              >
                <input
                  type="text"
                  placeholder="Server Name"
                  required
                  value={newServerName}
                  onChange={(e) => setNewServerName(e.target.value)}
                  className="w-full bg-zinc-900 border border-white/5 rounded-lg px-3 py-1.5 text-[11px] text-white focus:outline-none focus:border-indigo-500/50"
                />
                <input
                  type="url"
                  placeholder="M3U Source URL"
                  required
                  value={newServerUrl}
                  onChange={(e) => setNewServerUrl(e.target.value)}
                  className="w-full bg-zinc-900 border border-white/5 rounded-lg px-3 py-1.5 text-[11px] text-white focus:outline-none focus:border-indigo-500/50"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-bold transition-colors"
                  >
                    Sync
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddServer(false)}
                    className="px-2 py-1 bg-white/5 hover:bg-white/10 text-zinc-400 rounded-lg text-[10px] transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          {isServersOpen && (
            <div className="space-y-0.5">
              {customPlaylists.length === 0 ? (
                <div className="text-[10px] text-zinc-600 italic px-3 py-1">
                  No custom servers active
                </div>
              ) : (
                customPlaylists.map((playlist) => {
                  const isActive = activeTab === playlist.id;
                  return (
                    <div key={playlist.id} className="group/item flex items-center justify-between rounded-xl hover:bg-white/5 transition-all pr-2">
                      <button
                        onClick={() => setActiveTab(playlist.id)}
                        className={`flex-1 flex items-center gap-2.5 px-3 py-2 text-left rounded-xl transition-all ${
                          isActive ? 'text-indigo-400 font-semibold' : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        <Wifi className={`w-3.5 h-3.5 ${isActive ? 'text-indigo-400' : 'text-zinc-500 group-hover/item:text-indigo-400'}`} />
                        <span className="text-xs truncate max-w-[140px]">{playlist.name}</span>
                      </button>
                      <button
                        onClick={() => onRemovePlaylist(playlist.id)}
                        className="p-1 rounded-md text-zinc-600 hover:text-red-400 hover:bg-red-500/10 transition-all opacity-0 group-hover/item:opacity-100"
                        title="Delete server"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Collapsible Categories */}
        <div className="space-y-1">
          <button 
            onClick={() => setIsCategoriesOpen(!isCategoriesOpen)}
            className="w-full flex items-center gap-1.5 px-3 py-1 text-[10px] font-bold text-zinc-600 hover:text-zinc-400 uppercase tracking-widest text-left"
          >
            {isCategoriesOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            Categories
          </button>
          {isCategoriesOpen && (
            <div className="space-y-0.5 mt-1 pl-1">
              {categories.map((cat, idx) => {
                const isActive = activeTab === cat.id;
                return (
                  <button
                    key={`${cat.id}_${idx}`}
                    onClick={() => setActiveTab(cat.id)}
                    className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl transition-all ${
                      isActive 
                        ? 'bg-indigo-600/10 text-indigo-400' 
                        : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/5'
                    }`}
                  >
                    <span className="text-xs">{cat.name}</span>
                    <span className="text-[10px] font-mono text-zinc-600">{cat.count}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Collapsible Countries */}
        <div className="space-y-1">
          <button 
            onClick={() => setIsCountriesOpen(!isCountriesOpen)}
            className="w-full flex items-center gap-1.5 px-3 py-1 text-[10px] font-bold text-zinc-600 hover:text-zinc-400 uppercase tracking-widest text-left"
          >
            {isCountriesOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            Nations
          </button>
          {isCountriesOpen && (
            <div className="space-y-0.5 mt-1 pl-1">
              {countries.map((cnt, idx) => {
                const isActive = activeTab === cnt.id;
                return (
                  <button
                    key={`${cnt.id}_${idx}`}
                    onClick={() => setActiveTab(cnt.id)}
                    className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl transition-all ${
                      isActive 
                        ? 'bg-indigo-600/10 text-indigo-400' 
                        : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/5'
                    }`}
                  >
                    <span className="text-xs">{cnt.name}</span>
                    <span className="text-[10px] font-mono text-zinc-600">{cnt.count}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Admin Section */}
        {isAdmin && (
          <div className="space-y-1 pt-4 border-t border-white/5">
            <p className="px-3 text-[10px] font-bold text-amber-500 uppercase tracking-widest mb-2 flex items-center gap-1.5">
              <ShieldAlert className="w-3 h-3 text-amber-500" />
              Terminal Admin
            </p>
            <button
              onClick={() => setActiveTab('admin')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 ${
                activeTab === 'admin' 
                  ? 'bg-amber-500/15 text-amber-400 border border-amber-500/15' 
                  : 'text-zinc-400 hover:text-amber-300 hover:bg-amber-500/5'
              }`}
            >
              <Shield className="w-4 h-4 text-amber-500" />
              <span className="text-xs font-semibold">Admin Center</span>
            </button>
          </div>
        )}

      </div>

      {/* User Section / Footer */}
      <div className="p-4 border-t border-white/5 bg-black/40">
        {user ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3 px-1">
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 p-[1.5px] shrink-0">
                <div className="w-full h-full rounded-full bg-[#09090b] flex items-center justify-center overflow-hidden">
                  {user.photoURL ? (
                    <img src={user.photoURL} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-4 h-4 text-indigo-400" />
                  )}
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-white truncate">{user.displayName || user.email?.split('@')[0]}</p>
                <p className="text-[9px] font-mono text-zinc-500 truncate uppercase tracking-tight">
                  {profile?.role === 'admin' ? 'Admin Operator' : userRole?.name || 'Standard User'}
                </p>
              </div>
            </div>
            <button 
              onClick={onSignOut}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/5 hover:bg-red-500/10 text-zinc-500 hover:text-red-400 border border-white/5 hover:border-red-500/20 transition-all text-[10px] font-bold uppercase tracking-wider"
            >
              <LogOut className="w-3.5 h-3.5" />
              Disconnect
            </button>
          </div>
        ) : (
          <button 
            onClick={onSignIn}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20 transition-all text-[11px] font-bold uppercase tracking-wider"
          >
            <LogIn className="w-4 h-4" />
            Connect Profile
          </button>
        )}
      </div>
    </div>
  );
};

export default Navigation;

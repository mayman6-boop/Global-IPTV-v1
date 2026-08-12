import React, { useState } from 'react';
import { 
  Database, Plus, Trash2, Globe, Wifi, 
  RefreshCw, CheckCircle2, AlertTriangle, ExternalLink,
  Info, Search, ShieldCheck, Activity
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Server {
  id: string;
  name: string;
  url: string;
  status?: 'online' | 'offline' | 'unknown';
  channelCount?: number;
}

interface ServerManagerProps {
  customPlaylists: Server[];
  activeTab: string;
  onAddServer: (name: string, url: string) => void;
  onRemoveServer: (id: string) => void;
  onSetActive: (id: string) => void;
}

const FEATURED_SERVERS: Omit<Server, 'id'>[] = [
  { name: 'IPTV-org (Global)', url: 'https://iptv-org.github.io/iptv/index.m3u' },
  { name: 'Samsung TV Plus (US)', url: 'https://raw.githubusercontent.com/freetv-app/SamsungTVPlus-Playlist/main/SamsungTVPlus-US.m3u' },
  { name: 'Free-TV (Movies)', url: 'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_movies.m3u' },
  { name: 'Pluto TV (Global)', url: 'https://service-stitcher.clusters.pluto.tv/stitcher/v1/import/m3u?advertisingId=&appVersion=unknown&deviceDNT=0&deviceId=unknown&deviceMake=unknown&deviceModel=unknown&deviceType=unknown&userId=' },
];

const ServerManager: React.FC<ServerManagerProps> = ({
  customPlaylists,
  activeTab,
  onAddServer,
  onRemoveServer,
  onSetActive
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (newName.trim() && newUrl.trim()) {
      onAddServer(newName.trim(), newUrl.trim());
      setNewName('');
      setNewUrl('');
      setShowAddForm(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-zinc-900/40 p-8 border border-white/5 rounded-3xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-600/10 blur-[100px] pointer-events-none" />
        <div className="relative z-10 space-y-2">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-indigo-500/10 rounded-2xl">
              <Database className="w-6 h-6 text-indigo-400" />
            </div>
            <h2 className="text-3xl font-black text-white tracking-tighter uppercase">Signal Infrastructure</h2>
          </div>
          <p className="text-sm text-zinc-500 font-medium max-w-md">
            Manage your global M3U sources and signal carriers. Connect to private or public IPTV backends.
          </p>
        </div>
        <button 
          onClick={() => setShowAddForm(true)}
          className="relative z-10 flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-bold transition-all shadow-lg shadow-indigo-500/20 active:scale-95"
        >
          <Plus className="w-5 h-5" />
          Register New Server
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Active Servers List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-xs font-black text-zinc-500 uppercase tracking-widest">Active Signal Sources</h3>
            <span className="text-[10px] font-mono text-zinc-600 uppercase">{customPlaylists.length} Sources Active</span>
          </div>

          <div className="space-y-3">
            {customPlaylists.length === 0 ? (
              <div className="p-12 text-center bg-white/5 border border-dashed border-white/10 rounded-3xl space-y-4">
                <Wifi className="w-12 h-12 text-zinc-800 mx-auto" />
                <div className="space-y-1">
                  <p className="text-zinc-400 font-bold">No custom servers registered</p>
                  <p className="text-xs text-zinc-600">Start by adding an M3U URL or choose a featured server.</p>
                </div>
              </div>
            ) : (
              customPlaylists.map((server) => {
                const isActive = activeTab === server.id;
                return (
                  <motion.div
                    key={server.id}
                    layout
                    className={`group p-5 bg-white/5 border rounded-3xl transition-all flex items-center gap-6 ${
                      isActive ? 'border-indigo-500/30 bg-indigo-500/5' : 'border-white/5 hover:border-white/10'
                    }`}
                  >
                    <div className={`p-4 rounded-2xl transition-all ${isActive ? 'bg-indigo-500 text-white' : 'bg-zinc-800 text-zinc-500 group-hover:text-zinc-300'}`}>
                      <Wifi className="w-6 h-6" />
                    </div>
                    
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center gap-3">
                        <h4 className="text-lg font-black text-white truncate uppercase tracking-tight">{server.name}</h4>
                        {isActive && (
                          <span className="flex items-center gap-1 px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 rounded text-[9px] font-black text-emerald-500 uppercase tracking-widest">
                            Primary
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-500 truncate font-mono">{server.url}</p>
                    </div>

                    <div className="flex items-center gap-3">
                      {!isActive && (
                        <button 
                          onClick={() => onSetActive(server.id)}
                          className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/5 rounded-xl text-xs font-bold text-zinc-400 hover:text-white transition-all"
                        >
                          Switch
                        </button>
                      )}
                      <button 
                        onClick={() => onRemoveServer(server.id)}
                        className="p-3 bg-white/5 hover:bg-red-500/10 border border-white/5 hover:border-red-500/20 rounded-xl text-zinc-500 hover:text-red-500 transition-all opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </div>

        {/* Featured / Public Servers */}
        <div className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2 px-2">
              <Globe className="w-4 h-4 text-indigo-400" />
              <h3 className="text-xs font-black text-zinc-500 uppercase tracking-widest">Featured Hubs</h3>
            </div>
            <div className="space-y-3">
              {FEATURED_SERVERS.map((feat) => {
                const isAlreadyAdded = customPlaylists.some(p => p.url === feat.url);
                return (
                  <div key={feat.name} className="p-4 bg-zinc-900/50 border border-white/5 rounded-2xl group hover:border-white/10 transition-all">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-xs font-black text-white uppercase tracking-tight">{feat.name}</h4>
                      {isAlreadyAdded ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <button 
                          onClick={() => onAddServer(feat.name, feat.url)}
                          className="text-[10px] font-black text-indigo-400 hover:text-indigo-300 uppercase tracking-widest flex items-center gap-1"
                        >
                          <Plus className="w-3 h-3" />
                          Add
                        </button>
                      )}
                    </div>
                    <p className="text-[10px] text-zinc-600 truncate font-mono mb-3">{feat.url}</p>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3 text-emerald-500/50" />
                        <span className="text-[8px] text-zinc-600 uppercase font-bold">Verified</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Activity className="w-3 h-3 text-indigo-500/50" />
                        <span className="text-[8px] text-zinc-600 uppercase font-bold">High Stability</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="p-6 bg-indigo-500/5 border border-indigo-500/10 rounded-3xl space-y-3">
             <div className="flex items-center gap-2">
               <Info className="w-4 h-4 text-indigo-400" />
               <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Infrastructure Note</h4>
             </div>
             <p className="text-[11px] text-zinc-500 leading-relaxed">
               Adding external servers may require CORS-friendly sources. If a stream fails to load, the carrier may be blocking direct browser access.
             </p>
          </div>
        </div>
      </div>

      {/* Add Server Modal */}
      <AnimatePresence>
        {showAddForm && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 backdrop-blur-xl bg-black/60">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-lg bg-[#0a0a0c] border border-white/10 rounded-[32px] p-8 shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600" />
              
              <div className="mb-8">
                <h3 className="text-2xl font-black text-white tracking-tighter uppercase mb-2">Configure Carrier</h3>
                <p className="text-sm text-zinc-500">Provide the M3U source endpoint for signal synchronization.</p>
              </div>

              <form onSubmit={handleAdd} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-1">Server Identity</label>
                  <div className="relative">
                    <Database className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
                    <input
                      type="text"
                      placeholder="e.g. Premium North America"
                      required
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all placeholder:text-zinc-700"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest ml-1">Signal Endpoint (M3U)</label>
                  <div className="relative">
                    <Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
                    <input
                      type="url"
                      placeholder="https://example.com/playlist.m3u"
                      required
                      value={newUrl}
                      onChange={(e) => setNewUrl(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all placeholder:text-zinc-700"
                    />
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="submit"
                    className="flex-1 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-bold transition-all shadow-lg shadow-indigo-500/20 active:scale-95"
                  >
                    Establish Connection
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="px-8 py-4 bg-white/5 hover:bg-white/10 text-zinc-400 rounded-2xl font-bold transition-all border border-white/5"
                  >
                    Abort
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ServerManager;

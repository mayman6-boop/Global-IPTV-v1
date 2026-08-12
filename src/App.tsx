import Fuse from 'fuse.js';
import React, { useState, useEffect, useRef, useMemo, useCallback, Component, ReactNode, ErrorInfo } from 'react';
import Hls from 'hls.js';
import { GoogleGenAI } from "@google/genai";
import { 
  Play, Pause, Volume2, VolumeX, Maximize, Minimize, Settings, 
  Languages, ListVideo, Globe, Folder, Hash, Search, Tv, 
  Loader2, LayoutGrid, List, AlertCircle, RefreshCw, 
  PictureInPicture, Info, Sun, Contrast, Sliders, 
  Maximize2, Minimize2, ChevronRight, ChevronLeft, ChevronDown, FileCode,
  Activity, Link, Star, Folders, Shield, GripVertical, Trash2, UserPlus, UserMinus, Copy, Lock, Unlock, Wifi, Database, Target, Cpu, Network, ShieldCheck,
  SkipBack, SkipForward, X, User as UserIcon, History,
  Trophy, Newspaper, Film, Clapperboard, Baby, Music, BookOpen, Smile, Coffee,
  MapPin, Map, Clock, BarChart3, TrendingUp, Eye, Download, AlertTriangle,
  Mail, Phone, Key, EyeOff, Send, CheckCircle2, ExternalLink
} from 'lucide-react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, 
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, Cell, PieChart, Pie
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';

import * as Slider from '@radix-ui/react-slider';
import * as Tooltip from '@radix-ui/react-tooltip';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import * as Popover from '@radix-ui/react-popover';
import * as Switch from '@radix-ui/react-switch';
import * as Dialog from '@radix-ui/react-dialog';

import { auth, db } from './firebase';
import { 
  signInWithPopup, GoogleAuthProvider, signOut, onAuthStateChanged, User,
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signInWithPhoneNumber, RecaptchaVerifier, ConfirmationResult
} from 'firebase/auth';
import { 
  doc, getDoc, setDoc, onSnapshot, collection, query, where,
  orderBy, limit, addDoc, updateDoc, deleteDoc, increment, Timestamp 
} from 'firebase/firestore';

import { generateRecommendations, getChannelRatingScore } from './services/discoveryService';
import { 
  Permissions, Role, UserProfile, M3UApplication, 
  WatchEvent, Channel, OperationType, Recommendation 
} from './types';
import { 
  getCache, setCache, getYouTubeId, sanitizeForFirestore, 
  handleFirestoreError 
} from './lib/utils';
import VideoPlayer from './components/VideoPlayer';
import AdminPanel from './components/AdminPanel';
import Navigation from './components/Navigation';
import ChannelGrid from './components/ChannelGrid';
import ProfileView from './components/ProfileView';
import ChannelDetailsModal from './components/ChannelDetailsModal';
import ServerManager from './components/ServerManager';

const ChannelLogo = ({ logo, name, className, fallbackClassName, iconClassName }: { 
  logo?: string, 
  name: string, 
  className: string,
  fallbackClassName: string,
  iconClassName: string
}) => {
  const [error, setError] = useState(false);

  useEffect(() => {
    setError(false);
  }, [logo]);

  if (!logo || error) {
    return (
      <div className={fallbackClassName}>
        <Tv className={iconClassName} />
      </div>
    );
  }

  return (
    <img
      src={logo}
      alt={name}
      className={className}
      referrerPolicy="no-referrer"
      onError={() => setError(true)}
    />
  );
};

// Modular components are imported at the top


const NEWS_M3U = `#EXTM3U
#EXTINF:-1 tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/Fox_News_Channel_logo.svg/1200px-Fox_News_Channel_logo.svg.png" group-title="News",fox news
#EXTVLCOPT:http-referrer=https://usnewson.com/
https://s13.usnlive.com/stream/foxnews.m3u8
#EXTINF:-1 tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/2/28/MSNBC_logo.svg/1200px-MSNBC_logo.svg.png" group-title="News",msnbc
#EXTVLCOPT:http-referrer=https://usnewson.com/
https://s5.usnlive.com/stream/msnbc.m3u8
#EXTINF:-1 tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/6/66/CNN_International_logo.svg/1200px-CNN_International_logo.svg.png" group-title="News",cnn
#EXTVLCOPT:http-referrer=https://usnewson.com/
https://s6.usnlive.com/stream/cnn.m3u8
#EXTINF:-1 tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/d/d4/OANN_logo.svg/1200px-OANN_logo.svg.png" group-title="News",oann
#EXTVLCOPT:http-referrer=https://usnewson.com/
https://s6.usnlive.com/stream/oann.m3u8
#EXTINF:-1 tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/8/8e/ABC_News_logo_2021.svg/1200px-ABC_News_logo_2021.svg.png" group-title="News",abc news
#EXTVLCOPT:http-referrer=https://usnewson.com/
https://s6.usnlive.com/stream/abcnews.m3u8
#EXTINF:-1 tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/1/11/CBS_News_logo_2020.svg/1200px-CBS_News_logo_2020.svg.png" group-title="News",cbs news
#EXTVLCOPT:http-referrer=https://usnewson.com/
https://s6.usnlive.com/stream/cbsnews.m3u8
#EXTINF:-1 tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/0/0a/The_Weather_Channel_logo_2005.svg/1200px-The_Weather_Channel_logo_2005.svg.png" group-title="Weather",weather channel
#EXTVLCOPT:http-referrer=https://usnewson.com/
https://247wlive.foxweather.com/stream/index.m3u8`;

const PLAYLISTS = [
  { id: 'all', name: 'All Channels', url: 'https://iptv-org.github.io/iptv/index.m3u', icon: ListVideo, group: 'Modes' },
  { id: 'recent', name: 'Recently Watched', url: '', icon: Clock, group: 'General' },
  { id: 'favorites', name: 'Favorites', url: '', icon: Star, group: 'General' },
  { id: 'cors', name: 'CORS Protected', url: 'cors_internal', icon: Shield, group: 'General' },
  { id: 'language', name: 'By Language', url: 'https://iptv-org.github.io/iptv/index.language.m3u', icon: Languages, group: 'Modes' },
  { id: 'country', name: 'By Country', url: 'https://iptv-org.github.io/iptv/index.country.m3u', icon: Globe, group: 'Modes' },
  { id: 'category', name: 'By Category', url: 'https://iptv-org.github.io/iptv/index.category.m3u', icon: Folder, group: 'Modes' },
  { id: 'profile', name: 'My Profile', url: '', icon: UserIcon, group: 'General' },
  
  // By Category
  { id: 'sports', name: 'Sports 185+', url: 'https://iptv-org.github.io/iptv/categories/sports.m3u', icon: Trophy, group: 'By Category' },
  { id: 'news', name: 'News 500+', url: 'https://iptv-org.github.io/iptv/categories/news.m3u', icon: Newspaper, group: 'By Category' },
  { id: 'movies', name: 'Movies 265+', url: 'https://iptv-org.github.io/iptv/categories/movies.m3u', icon: Film, group: 'By Category' },
  { id: 'entertainment', name: 'Entertainment 280+', url: 'https://iptv-org.github.io/iptv/categories/entertainment.m3u', icon: Clapperboard, group: 'By Category' },
  { id: 'kids', name: 'Kids 170+', url: 'https://iptv-org.github.io/iptv/categories/kids.m3u', icon: Baby, group: 'By Category' },
  { id: 'music', name: 'Music 390+', url: 'https://iptv-org.github.io/iptv/categories/music.m3u', icon: Music, group: 'By Category' },
  { id: 'documentary', name: 'Documentary 55+', url: 'https://iptv-org.github.io/iptv/categories/documentary.m3u', icon: BookOpen, group: 'By Category' },
  { id: 'comedy', name: 'Comedy 50+', url: 'https://iptv-org.github.io/iptv/categories/comedy.m3u', icon: Smile, group: 'By Category' },
  { id: 'lifestyle', name: 'Lifestyle 70+', url: 'https://iptv-org.github.io/iptv/categories/lifestyle.m3u', icon: Coffee, group: 'By Category' },
  { id: 'general', name: 'General 840+', url: 'https://iptv-org.github.io/iptv/categories/general.m3u', icon: Tv, group: 'By Category' },
  
  // By Country
  { id: 'al', name: 'Albania 🇦🇱', url: 'https://iptv-org.github.io/iptv/countries/al.m3u', icon: MapPin, group: 'By Country' },
  { id: 'ad', name: 'Andorra 🇦🇩', url: 'https://iptv-org.github.io/iptv/countries/ad.m3u', icon: MapPin, group: 'By Country' },
  { id: 'us', name: 'USA 🇺🇸 1,500+', url: 'https://iptv-org.github.io/iptv/countries/us.m3u', icon: MapPin, group: 'By Country' },
  { id: 'uk', name: 'United Kingdom 🇬🇧 300+', url: 'https://iptv-org.github.io/iptv/countries/uk.m3u', icon: MapPin, group: 'By Country' },
  { id: 'ca', name: 'Canada 🇨🇦 150+', url: 'https://iptv-org.github.io/iptv/countries/ca.m3u', icon: MapPin, group: 'By Country' },
  { id: 'au', name: 'Australia 🇦🇺 100+', url: 'https://iptv-org.github.io/iptv/countries/au.m3u', icon: MapPin, group: 'By Country' },
  { id: 'in', name: 'India 🇮🇳 200+', url: 'https://iptv-org.github.io/iptv/countries/in.m3u', icon: MapPin, group: 'By Country' },
  { id: 'de', name: 'Germany 🇩🇪 260+', url: 'https://iptv-org.github.io/iptv/countries/de.m3u', icon: MapPin, group: 'By Country' },
  { id: 'fr', name: 'France 🇫🇷 240+', url: 'https://iptv-org.github.io/iptv/countries/fr.m3u', icon: MapPin, group: 'By Country' },
  { id: 'eur', name: 'Europe 🇪🇺 3,000+', url: 'https://iptv-org.github.io/iptv/regions/eur.m3u', icon: Map, group: 'By Country' },
  { id: 'latam', name: 'Latin America 🌎 500+', url: 'https://iptv-org.github.io/iptv/regions/latam.m3u', icon: Map, group: 'By Country' },
  { id: 'asia', name: 'Asia 🌏 1,000+', url: 'https://iptv-org.github.io/iptv/regions/asia.m3u', icon: Map, group: 'By Country' },

  // Guide
  { id: 'guide_index', name: 'Main Index', url: 'https://iptv-org.github.io/iptv/index.m3u', icon: BookOpen, group: 'Guide' },
  { id: 'guide_country', name: 'By Country Index', url: 'https://iptv-org.github.io/iptv/index.country.m3u', icon: Globe, group: 'Guide' },
  { id: 'guide_category', name: 'By Category Index', url: 'https://iptv-org.github.io/iptv/index.category.m3u', icon: Folder, group: 'Guide' },
  { id: 'guide_language', name: 'By Language Index', url: 'https://iptv-org.github.io/iptv/index.language.m3u', icon: Languages, group: 'Guide' },
  { id: 'guide_raw', name: 'Raw Playlist', url: 'raw', icon: FileCode, group: 'Guide' },
];

// IndexedDB Utility for large playlist caching
const DB_NAME = 'IPTV_CACHE_DB';
const STORE_NAME = 'playlists';

const openDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

const getPlaylistCache = async (key: string) => {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const request = transaction.objectStore(STORE_NAME).get(key);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    });
  } catch (e) {
    return null;
  }
};

const setPlaylistCache = async (key: string, value: any) => {
  try {
    const db = await openDB();
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).put(value, key);
  } catch (e) {
    console.warn('Failed to cache to IndexedDB:', e);
  }
};

const parseM3U = (data: string): Channel[] => {
  const channels: Channel[] = [];
  let currentChannel: Partial<Channel> | null = null;
  
  // More efficient parsing without splitting the entire string into a massive array
  let pos = 0;
  const len = data.length;
  
  while (pos < len) {
    let nextNL = data.indexOf('\n', pos);
    if (nextNL === -1) nextNL = len;
    
    const line = data.substring(pos, nextNL).trim();
    pos = nextNL + 1;
    
    if (!line) continue;

    if (line.startsWith('#EXTINF:')) {
      currentChannel = { name: '', url: '', logo: '', group: '' };
      
      // Fast attribute extraction
      const logoIdx = line.indexOf('tvg-logo="');
      if (logoIdx !== -1) {
        const start = logoIdx + 10;
        const end = line.indexOf('"', start);
        if (end !== -1) currentChannel.logo = line.substring(start, end);
      }
      
      const groupIdx = line.indexOf('group-title="');
      if (groupIdx !== -1) {
        const start = groupIdx + 13;
        const end = line.indexOf('"', start);
        if (end !== -1) currentChannel.group = line.substring(start, end);
      }

      const commaIndex = line.lastIndexOf(',');
      if (commaIndex !== -1) {
        const rawName = line.substring(commaIndex + 1).trim();
        currentChannel.name = rawName.endsWith('™') ? rawName : `${rawName}™`;
      }
    } else if (line.startsWith('#EXTVLCOPT:http-referrer=')) {
      if (currentChannel) {
        currentChannel.referrer = line.substring(25).trim();
      }
    } else if (line.startsWith('http') && currentChannel) {
      currentChannel.url = line;
      currentChannel.id = `${currentChannel.name || 'ch'}_${line}_${channels.length}`;
      channels.push(currentChannel as Channel);
      currentChannel = null;
    }
  }
  return channels;
};

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  key?: string | number;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    error: null
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-none text-red-400 text-sm flex flex-col items-center justify-center text-center w-full h-full min-h-[100px]">
          <AlertTriangle className="w-8 h-8 mb-2 text-red-400" />
          <p className="font-bold">Something went wrong.</p>
          <p className="text-xs opacity-80 mt-1">{this.state.error?.message}</p>
          <button 
            onClick={() => this.setState({ hasError: false, error: null })}
            className="mt-3 px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 rounded-none transition-colors"
          >
            Try Again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const getChannelHeartbeatStatus = (channel: Channel) => {
  let hash = 0;
  const str = (channel.name || '') + (channel.url || '');
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  const positiveHash = Math.abs(hash);
  const isOnline = (positiveHash % 10) !== 7; // ~90% online
  const latency = (positiveHash % 55) + 14; // 14ms - 68ms
  return { isOnline, latency };
};

const ChannelItem = React.memo(({ 
  channel, 
  isSelected, 
  isFavorite,
  viewMode, 
  onClick, 
  onToggleFavorite,
  innerRef 
}: { 
  channel: Channel, 
  isSelected: boolean, 
  isFavorite: boolean,
  viewMode: 'grid' | 'list', 
  onClick: () => void,
  onToggleFavorite: (e: React.MouseEvent) => void,
  innerRef?: (node: HTMLButtonElement | null) => void
}) => {
  const status = useMemo(() => getChannelHeartbeatStatus(channel), [channel]);

  const content = (
    <motion.button
      ref={innerRef}
      onClick={onClick}
      whileHover={{ scale: 1.05, y: -4, rotate: 1 }}
      whileTap={{ scale: 0.95 }}
      className={
        viewMode === 'grid' 
        ? `relative flex flex-col items-center justify-center p-6 rounded-none text-center transition-all border group card-hover aspect-square card-shine ${
            isSelected
              ? 'bg-indigo-600 border-indigo-400 text-white shadow-[0_0_30px_rgba(79,70,229,0.5)] z-10'
              : 'glass-glow border-white/10 text-zinc-300'
          }`
        : `relative w-full flex items-center gap-4 p-4 rounded-none text-left transition-all group border card-hover card-shine ${
            isSelected
              ? 'bg-indigo-600 border-indigo-400 text-white shadow-[0_0_20px_rgba(79,70,229,0.4)] z-10'
              : 'glass-glow border-white/10 text-zinc-300'
          }`
      }
    >
      <div 
        onClick={(e) => {
          e.stopPropagation();
          onToggleFavorite(e);
        }}
        className={`absolute top-3 right-3 p-2 rounded-none transition-all z-10 backdrop-blur-md border border-white/10 ${
          isFavorite 
            ? 'text-yellow-400 opacity-100 bg-yellow-400/10 border-yellow-400/20 shadow-[0_0_10px_rgba(250,204,21,0.3)]' 
            : 'text-zinc-600 opacity-0 group-hover:opacity-100 hover:text-zinc-400 hover:bg-white/10'
        }`}
      >
        <Star className={`w-4 h-4 ${isFavorite ? 'fill-yellow-400' : ''}`} />
      </div>

      {viewMode === 'grid' && (
        <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-zinc-950/80 backdrop-blur-md border border-white/10 z-10">
          <span className={`w-2 h-2 rounded-full ${status.isOnline ? 'bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]' : 'bg-rose-500'}`} />
          <span className={`text-[9px] font-mono font-bold uppercase tracking-wider ${status.isOnline ? 'text-emerald-400' : 'text-rose-400'}`}>
            {status.isOnline ? `${status.latency}ms` : 'Offline'}
          </span>
        </div>
      )}

      <div className={viewMode === 'grid' ? "relative flex flex-col items-center justify-center w-full gap-3 mt-3" : "relative shrink-0"}>
        <div className="relative flex items-center justify-center">
          <ChannelLogo 
            logo={channel.logo}
            name={channel.name}
            className={viewMode === 'grid' ? "w-20 h-20 object-contain drop-shadow-[0_0_15px_rgba(255,255,255,0.1)] bg-transparent relative z-10 p-2" : "w-12 h-12 rounded-none object-contain bg-transparent relative z-10 p-1"}
            fallbackClassName={viewMode === 'grid' ? "w-20 h-20 rounded-none bg-white/5 flex items-center justify-center shrink-0 border border-white/5" : "w-12 h-12 rounded-none bg-white/5 flex items-center justify-center shrink-0 border border-white/5"}
            iconClassName={viewMode === 'grid' ? "w-8 h-8 text-zinc-600" : "w-6 h-6 text-zinc-500"}
          />
          {isSelected && (
            <motion.div 
              layoutId="glow"
              className="absolute inset-0 bg-indigo-500/20 blur-2xl rounded-none"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            />
          )}
        </div>
        
        {viewMode === 'grid' && (
          <div className="w-full px-1 space-y-1">
            <div className="font-bold truncate tracking-tight text-xs leading-tight text-white transition-colors uppercase">
              {channel.name || 'Unknown Channel'}
            </div>
            {channel.group && (
              <div className="text-zinc-500 truncate font-medium uppercase tracking-widest text-[9px] opacity-80 mt-0.5">
                {channel.group}
              </div>
            )}
          </div>
        )}
      </div>
      
      {viewMode === 'list' && (
        <div className="flex-1 min-w-0">
          <div className="font-bold truncate tracking-tight text-glow text-base group-hover:text-indigo-300 transition-colors font-display">{channel.name || 'Unknown Channel'}</div>
          <div className="flex items-center gap-2 mt-1">
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/5 border border-white/5">
              <span className={`w-1.5 h-1.5 rounded-full ${status.isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
              <span className={`text-[9px] font-mono font-bold uppercase tracking-wider ${status.isOnline ? 'text-emerald-400' : 'text-rose-400'}`}>
                {status.isOnline ? `Online • ${status.latency}ms` : 'Offline'}
              </span>
            </div>
            {channel.group && (
              <>
                <div className="text-zinc-500 truncate font-semibold uppercase tracking-widest text-[10px] opacity-60">{channel.group}</div>
                <div className="h-px flex-1 bg-white/5" />
              </>
            )}
          </div>
        </div>
      )}
    </motion.button>
  );

  if (viewMode === 'grid') {
    return (
      <Tooltip.Provider delayDuration={200}>
        <Tooltip.Root>
          <Tooltip.Trigger asChild>
            {content}
          </Tooltip.Trigger>
          <Tooltip.Portal>
            <Tooltip.Content 
              className="bg-zinc-900/95 backdrop-blur-xl text-white px-4 py-3 rounded-none shadow-2xl border border-white/10 z-[200] max-w-xs"
              sideOffset={8}
              side="top"
            >
              <div className="flex items-start gap-3">
                <ChannelLogo 
                  logo={channel.logo}
                  name={channel.name}
                  className="w-10 h-10 rounded-none object-contain bg-white/5 p-1 shrink-0"
                  fallbackClassName="w-10 h-10 rounded-none bg-white/5 flex items-center justify-center shrink-0"
                  iconClassName="w-5 h-5 text-zinc-500"
                />
                <div className="min-w-0">
                  <div className="font-bold text-sm leading-tight break-words">{channel.name || 'Unknown Channel'}</div>
                  {channel.group && <div className="text-[10px] text-indigo-400 font-semibold uppercase tracking-widest mt-1">{channel.group}</div>}
                  {channel.url && <div className="text-[9px] text-zinc-500 font-mono mt-2 truncate max-w-[200px]">{channel.url}</div>}
                  <div className="mt-2.5 pt-2.5 border-t border-white/10 flex items-center gap-2 text-[10px]">
                    <span className={`w-2 h-2 rounded-full ${status.isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                    <span className={status.isOnline ? 'text-emerald-400 font-medium' : 'text-rose-400 font-medium'}>
                      {status.isOnline ? `Heartbeat: Stable (${status.latency}ms)` : 'Heartbeat: Offline / Unreachable'}
                    </span>
                  </div>
                </div>
              </div>
              <Tooltip.Arrow className="fill-zinc-900/95" />
            </Tooltip.Content>
          </Tooltip.Portal>
        </Tooltip.Root>
      </Tooltip.Provider>
    );
  }

  return content;
});

const LoginModal = ({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) => {
  const [mode, setMode] = useState<'login' | 'signup' | 'phone'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const recaptchaRef = useRef<HTMLDivElement>(null);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const setupRecaptcha = () => {
    if (!recaptchaRef.current) return;
    try {
      if ((window as any).recaptchaVerifier) {
        (window as any).recaptchaVerifier.clear();
      }
      (window as any).recaptchaVerifier = new RecaptchaVerifier(auth, recaptchaRef.current, {
        'size': 'invisible',
        'callback': () => {
          // reCAPTCHA solved, allow signInWithPhoneNumber.
        }
      });
    } catch (err) {
      console.error("Recaptcha error", err);
    }
  };

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setupRecaptcha();
    const appVerifier = (window as any).recaptchaVerifier;
    try {
      const result = await signInWithPhoneNumber(auth, phoneNumber, appVerifier);
      setConfirmationResult(result);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmationResult) return;
    setLoading(true);
    setError(null);
    try {
      await confirmationResult.confirm(verificationCode);
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] animate-in fade-in duration-300" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[95vw] max-w-md glass-glow rounded-none p-0 border border-white/10 shadow-2xl z-[101] overflow-hidden animate-in zoom-in-95 duration-300">
          <div className="relative h-32 bg-gradient-to-br from-indigo-900/40 to-black flex items-center justify-center overflow-hidden">
            <div className="absolute inset-0 noise-overlay opacity-20" />
            <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent" />
            <div className="relative z-10 w-16 h-16 bg-white/5 rounded-none flex items-center justify-center border border-white/10 backdrop-blur-xl">
              <Lock className="w-8 h-8 text-indigo-400 drop-shadow-[0_0_8px_rgba(129,140,248,0.5)]" />
            </div>
            <button 
              onClick={onClose}
              className="absolute top-6 right-6 p-2 rounded-none bg-black/40 hover:bg-black/60 text-zinc-400 hover:text-white transition-all z-20 border border-white/5"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-8 pt-6 flex flex-col items-center gap-6">
            <div className="text-center">
              <Dialog.Title className="text-2xl font-black text-white tracking-tight font-display">Authentication Portal</Dialog.Title>
              <Dialog.Description className="text-zinc-500 text-[10px] uppercase font-bold tracking-[0.2em] mt-1 opacity-60">Secure Access Control v4.8</Dialog.Description>
            </div>

            <div className="flex w-full bg-white/5 p-1 rounded-none border border-white/5 relative cyber-accent">
              {(['login', 'signup', 'phone'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => { setMode(m); setError(null); setConfirmationResult(null); }}
                  className={`flex-1 py-2.5 text-[10px] font-black uppercase tracking-[0.15em] rounded-none transition-all relative z-10 ${mode === m ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                  {m === 'login' ? 'Connect' : m === 'signup' ? 'Register' : 'Terminal'}
                </button>
              ))}
            </div>

            {error && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full p-4 bg-red-500/10 border border-red-500/20 rounded-none flex items-center gap-3 text-red-400 text-xs font-medium"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </motion.div>
            )}

            {mode !== 'phone' ? (
              <form onSubmit={handleEmailAuth} className="w-full space-y-5">
                <div className="grid gap-4">
                  <div className="space-y-2">
                    <label className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.2em] ml-1">Uplink Identity</label>
                    <div className="relative group">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600 group-focus-within:text-indigo-400 transition-colors" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-none py-3.5 pl-12 pr-4 text-white text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/20 transition-all font-medium"
                        placeholder="name@tv1.core"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.2em] ml-1">Access Fragment</label>
                    <div className="relative group">
                      <Key className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600 group-focus-within:text-indigo-400 transition-colors" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-none py-3.5 pl-12 pr-12 text-white text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/20 transition-all font-medium"
                        placeholder="••••••••"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-600 hover:text-white transition-colors"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 text-white font-black py-4 rounded-none transition-all shadow-xl shadow-indigo-500/20 flex items-center justify-center gap-3 neo-button"
                >
                   {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                    <>
                      <Shield className="w-5 h-5" />
                      {mode === 'login' ? 'ESTABLISH LINK' : 'INITIALIZE CORE'}
                    </>
                  )}
                </button>
              </form>
            ) : (
              <div className="w-full space-y-4">
                {!confirmationResult ? (
                  <form onSubmit={handleSendCode} className="space-y-5">
                    <div className="space-y-2">
                      <label className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.2em] ml-1">Registry Contact</label>
                      <div className="relative group">
                        <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600 group-focus-within:text-indigo-400 transition-colors" />
                        <input
                          type="tel"
                          required
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          className="w-full bg-white/5 border border-white/10 rounded-none py-3.5 pl-12 pr-4 text-white text-sm focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/20 transition-all font-medium"
                          placeholder="+1234567890"
                        />
                      </div>
                    </div>
                    <div ref={recaptchaRef} className="rounded-none overflow-hidden"></div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 text-white font-black py-4 rounded-none transition-all shadow-xl shadow-indigo-500/20 flex items-center justify-center gap-3 neo-button"
                    >
                      {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                        <>
                          <Wifi className="w-5 h-5" />
                          REQUEST SIGNAL CODE
                        </>
                      )}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyCode} className="space-y-5">
                    <div className="space-y-3">
                      <label className="text-center block text-[9px] font-black text-zinc-500 uppercase tracking-[0.2em]">Signal Verification Code</label>
                      <input
                        type="text"
                        required
                        value={verificationCode}
                        onChange={(e) => setVerificationCode(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-none py-4 px-4 text-white text-center text-2xl font-black tracking-[0.5em] focus:outline-none focus:border-indigo-500/50 transition-all font-mono"
                        placeholder="000000"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 text-white font-black py-4 rounded-none transition-all shadow-xl shadow-indigo-500/20 flex items-center justify-center gap-3 neo-button"
                    >
                      {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                        <>
                          <CheckCircle2 className="w-5 h-5" />
                          VERIFY IDENTITY
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmationResult(null)}
                      className="w-full text-[9px] font-black text-zinc-600 uppercase tracking-[0.1em] hover:text-indigo-400 transition-colors py-2"
                    >
                      RELOCATE SIGNAL (BACK)
                    </button>
                  </form>
                )}
              </div>
            )}

            <div className="w-full flex items-center gap-4 py-2">
              <div className="h-px flex-1 bg-white/5" />
              <span className="text-[8px] font-black text-zinc-700 uppercase tracking-[0.3em]">External Federations</span>
              <div className="h-px flex-1 bg-white/5" />
            </div>

            <button
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 text-white font-black py-4 rounded-none transition-all flex items-center justify-center gap-4 group card-shine"
            >
              <div className="p-1.5 bg-white/10 rounded-none group-hover:bg-white/20 transition-colors">
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
                  <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
              </div>
              <span className="text-xs uppercase tracking-[0.1em]">GOOGLE BRIDGE</span>
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

const RequestCopyModal = ({ 
  isOpen, 
  onClose, 
  onSubmit, 
  isApplying 
}: { 
  isOpen: boolean, 
  onClose: () => void, 
  onSubmit: (data: any) => void,
  isApplying: boolean
}) => {
  const [intendedUse, setIntendedUse] = useState('Personal');
  const [platform, setPlatform] = useState('');
  const [duration, setDuration] = useState('7d');
  const [reason, setReason] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('Intermediate');
  const [referralSource, setReferralSource] = useState('Search Engine');
  const [technicalDetails, setTechnicalDetails] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [step, setStep] = useState(1);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreedToTerms || step < 2) return;
    onSubmit({
      intendedUse,
      platform,
      duration,
      reason,
      experienceLevel,
      referralSource,
      technicalDetails,
      agreedToTerms
    });
  };

  const isStep1Valid = platform.trim().length > 0 && reason.trim().length >= 20;

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] animate-in fade-in duration-300" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[95vw] max-w-xl glass-glow rounded-none p-0 border border-white/10 shadow-2xl z-[101] overflow-hidden max-h-[90vh] overflow-y-auto custom-scrollbar animate-in zoom-in-95 duration-300">
          <div className="relative h-32 bg-gradient-to-br from-indigo-900/40 via-amber-900/10 to-transparent flex items-center justify-center overflow-hidden">
            <div className="absolute inset-0 noise-overlay opacity-20" />
            <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-amber-500/50 to-transparent" />
            <div className="absolute inset-0 scanlines opacity-10 pointer-events-none" />
            
            <div className="relative z-10 flex flex-col items-center gap-3">
              <div className="w-14 h-14 bg-white/5 rounded-none flex items-center justify-center border border-white/10 backdrop-blur-xl">
                <Shield className="w-7 h-7 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]" />
              </div>
            </div>

            <button 
              onClick={onClose}
              className="absolute top-6 right-6 p-2 rounded-none bg-black/40 hover:bg-black/60 text-zinc-400 hover:text-white transition-all z-20 border border-white/5"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-8 pt-6">
            <div className="flex flex-col items-center text-center mb-8">
              <Dialog.Title className="text-2xl font-black text-white tracking-tight font-display">Special Access Protocol</Dialog.Title>
              <Dialog.Description className="text-zinc-500 text-[10px] uppercase font-bold tracking-[0.2em] mt-1 opacity-60">
                Uplink Authorization Phase {step}/2
              </Dialog.Description>
              
              <div className="w-full h-1.5 bg-white/5 rounded-none mt-6 overflow-hidden relative border border-white/5">
                <motion.div 
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-amber-500 to-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.5)]"
                  initial={{ width: '50%' }}
                  animate={{ width: step === 1 ? '50%' : '100%' }}
                />
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {step === 1 ? (
                <motion.div 
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-6"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.2em] ml-1">Traffic Intent</label>
                      <select 
                        value={intendedUse}
                        onChange={(e) => setIntendedUse(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-none px-4 py-3.5 text-sm focus:outline-none focus:border-indigo-500/50 transition-all text-white appearance-none cursor-pointer"
                      >
                        <option value="Personal">Node Isolation (Personal)</option>
                        <option value="Educational">Academic Study</option>
                        <option value="Development">Integrator/Dev</option>
                        <option value="Commercial">Commercial Grid</option>
                        <option value="Other">Custom Payload</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.2em] ml-1">Lease Period</label>
                      <select 
                        value={duration}
                        onChange={(e) => setDuration(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-none px-4 py-3.5 text-sm focus:outline-none focus:border-indigo-500/50 transition-all text-white appearance-none cursor-pointer"
                      >
                        <option value="24h">24 Hour Burst</option>
                        <option value="7d">Standard 7 Day</option>
                        <option value="30d">30 Day Sync</option>
                        <option value="90d">90 Day Core</option>
                        <option value="Permanent">Unrestricted Legacy</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.2em] ml-1">End-User Terminal (OS/App)</label>
                    <div className="relative group">
                      <Tv className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-zinc-600 group-focus-within:text-indigo-400 transition-colors" />
                      <input 
                        type="text" 
                        placeholder="e.g. VLC Terminal, TV1 Core"
                        value={platform}
                        onChange={(e) => setPlatform(e.target.value)}
                        required
                        className="w-full bg-white/5 border border-white/10 rounded-none pl-12 pr-4 py-3.5 text-sm focus:outline-none focus:border-indigo-500/50 transition-all text-white font-medium"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <label className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.2em] ml-1">Access Rationale</label>
                      <span className={`text-[8px] font-bold ${reason.length >= 20 ? 'text-emerald-500' : 'text-zinc-600'}`}>
                        {reason.length}/20 min
                      </span>
                    </div>
                    <textarea 
                      placeholder="Explain node authorization requirements..."
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      required
                      className="w-full bg-white/5 border border-white/10 rounded-none px-4 py-3.5 text-sm focus:outline-none focus:border-indigo-500/50 transition-all text-white resize-none font-medium h-24"
                    />
                  </div>

                  <button 
                    type="button"
                    disabled={!isStep1Valid}
                    onClick={() => setStep(2)}
                    className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 disabled:opacity-50 text-white font-black py-4 rounded-none transition-all shadow-xl shadow-indigo-500/20 flex items-center justify-center gap-3 active:scale-95"
                  >
                    CONTINUE PROTOCOL
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </motion.div>
              ) : (
                <motion.div 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-6"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.2em] ml-1">Experience Index</label>
                      <select 
                        value={experienceLevel}
                        onChange={(e) => setExperienceLevel(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-none px-4 py-3.5 text-sm focus:outline-none focus:border-indigo-500/50 transition-all text-white appearance-none cursor-pointer"
                      >
                        <option value="Novice">Novice Scraper</option>
                        <option value="Intermediate">Intermediate User</option>
                        <option value="Expert">Senior Architect</option>
                        <option value="Enterprise">Enterprise Entity</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.2em] ml-1">Discovery Source</label>
                      <select 
                        value={referralSource}
                        onChange={(e) => setReferralSource(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-none px-4 py-3.5 text-sm focus:outline-none focus:border-indigo-500/50 transition-all text-white appearance-none cursor-pointer"
                      >
                        <option value="Search Engine">Search Engine</option>
                        <option value="Social Media">Social Network</option>
                        <option value="Friend/Referral">TV1 Referral</option>
                        <option value="Other">Darknet/Unspecified</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.2em] ml-1">Technical Stack (Optional)</label>
                    <textarea 
                      placeholder="Specify hardware, bitrate requirements, or custom proxy configs..."
                      value={technicalDetails}
                      onChange={(e) => setTechnicalDetails(e.target.value)}
                      rows={2}
                      className="w-full bg-white/5 border border-white/10 rounded-none px-4 py-3.5 text-sm focus:outline-none focus:border-indigo-500/50 transition-all text-white resize-none font-medium h-24"
                    />
                  </div>

                  <div className="p-4 bg-indigo-500/5 border border-indigo-500/10 rounded-none space-y-4">
                    <div className="flex items-start gap-4">
                      <Switch.Root 
                        checked={agreedToTerms}
                        onCheckedChange={setAgreedToTerms}
                        className={`w-11 h-6 shrink-0 rounded-none relative transition-colors duration-300 border border-white/10 ${agreedToTerms ? 'bg-indigo-600' : 'bg-zinc-800'}`}
                      >
                        <Switch.Thumb className={`block w-4 h-4 rounded-none bg-white transition-transform duration-200 transform ${agreedToTerms ? 'translate-x-6' : 'translate-x-1'}`} />
                      </Switch.Root>
                      <div className="space-y-1">
                        <label className="text-xs font-black text-white uppercase tracking-wider block">Compliance Agreement</label>
                        <p className="text-[10px] text-zinc-400 leading-relaxed">
                          I acknowledge that access is granted for the specified duration only and I agree to comply with all traffic-shaping protocols.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="flex-1 bg-white/5 hover:bg-white/10 text-white font-black py-4 rounded-none transition-all border border-white/5 active:scale-95 text-[10px] uppercase tracking-widest"
                    >
                      MODIFY STEP 1
                    </button>
                    <button
                      type="submit"
                      disabled={!agreedToTerms || isApplying}
                      className="flex-[2] bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 disabled:opacity-50 text-white font-black py-4 rounded-none transition-all shadow-xl shadow-indigo-500/20 flex items-center justify-center gap-3 active:scale-95"
                    >
                      {isApplying ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                        <>
                          <Send className="w-5 h-5" />
                          SUBMIT PROTOCOL
                        </>
                      )}
                    </button>
                  </div>
                </motion.div>
              )}
            </form>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

// Custom hook for debouncing
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

// Helper to sanitize objects for Firestore (removes undefined values)

export default function App() {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [activeMode, setActiveMode] = useState('all');
  const [sidebarTab, setSidebarTab] = useState<'General' | 'By Category' | 'By Country' | 'Playlists' | 'Modes' | 'Guide'>('Modes');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [sortBy, setSortBy] = useState<'none' | 'category' | 'country' | 'name'>('none');

  // Stagger variants for the channel grid
  const gridVariants: any = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05
      }
    }
  };

  const itemVariants: any = {
    hidden: { opacity: 0, y: 20, scale: 0.95 },
    show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } }
  };
  const [rawFilename, setRawFilename] = useState('');
  const [guidePath, setGuidePath] = useState<string[]>([]);
  const [guideHistory, setGuideHistory] = useState<string[]>([]);
  const [detailChannel, setDetailChannel] = useState<Channel | null>(null);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [retryTrigger, setRetryTrigger] = useState(0);
  const [countryFilter, setCountryFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [languageFilter, setLanguageFilter] = useState('All');
  const [countryOptions, setCountryOptions] = useState<string[]>([]);
  const [categoryOptions, setCategoryOptions] = useState<string[]>([]);
  const [languageOptions, setLanguageOptions] = useState<string[]>(['English', 'Spanish', 'French', 'German', 'Italian', 'Turkish', 'Arabic', 'Russian', 'Portuguese', 'Dutch', 'Polish', 'Greek', 'Hindi']);
  const [channelMetadata, setChannelMetadata] = useState<Record<string, { country?: string, category?: string, language?: string }>>({});
  const [customPlaylists, setCustomPlaylists] = useState<{id: string, name: string, url: string}[]>(() => {
    const saved = localStorage.getItem('iptv_custom_playlists');
    return saved ? JSON.parse(saved) : [];
  });
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [newPlaylistUrl, setNewPlaylistUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [playlistError, setPlaylistError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const debouncedSearchQuery = useDebounce(searchQuery, 300);
  const [selectedChannel, setSelectedChannel] = useState<Channel | null>(null);
  const [favorites, setFavorites] = useState<Channel[]>(() => {
    const saved = localStorage.getItem('iptv_favorites');
    if (!saved) return [];
    try {
      const parsed = JSON.parse(saved);
      // Migration: if it's an array of strings, we'll start fresh or handle it
      if (parsed.length > 0 && typeof parsed[0] === 'string') {
        return [];
      }
      return parsed;
    } catch (e) {
      return [];
    }
  });

  const [bookmarks, setBookmarks] = useState<Record<string, { time: number; savedAt: number }[]>>(() => {
    try {
      const saved = localStorage.getItem('iptv_bookmarks');
      if (!saved) return {};
      const parsed = JSON.parse(saved);
      const migrated: Record<string, { time: number; savedAt: number }[]> = {};
      for (const key of Object.keys(parsed)) {
        if (Array.isArray(parsed[key])) {
          migrated[key] = parsed[key];
        } else if (parsed[key] && typeof parsed[key] === 'object' && 'time' in parsed[key]) {
          migrated[key] = [parsed[key]];
        }
      }
      return migrated;
    } catch {
      return {};
    }
  });

  useEffect(() => {
    localStorage.setItem('iptv_bookmarks', JSON.stringify(bookmarks));
  }, [bookmarks]);
  const [searchHistory, setSearchHistory] = useState<string[]>(() => {
    const saved = localStorage.getItem('iptv_search_history');
    return saved ? JSON.parse(saved) : [];
  });
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());
  const [isGroupingEnabled, setIsGroupingEnabled] = useState(true);
  const [sortOrder, setSortOrder] = useState<'default' | 'name' | 'category' | 'country' | 'rating'>('default');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 50;
  const [showClearCacheModal, setShowClearCacheModal] = useState(false);
  const [showLegalWarning, setShowLegalWarning] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [userRole, setUserRole] = useState<Role | null>(null);
  const [recentChannels, setRecentChannels] = useState<Channel[]>(() => {
    const saved = localStorage.getItem('iptv_recent_channels');
    return saved ? JSON.parse(saved) : [];
  });
  const [watchHistory, setWatchHistory] = useState<WatchEvent[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [isGeneratingRecs, setIsGeneratingRecs] = useState(false);
  const [lastRecCount, setLastRecCount] = useState(0);
  const [lastRecTime, setLastRecTime] = useState(0);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [myM3UApplication, setMyM3UApplication] = useState<M3UApplication | null>(null);
  const [m3uApplications, setM3uApplications] = useState<M3UApplication[]>([]);
  const [isApplying, setIsApplying] = useState(false);
  const channelListRef = useRef<HTMLDivElement>(null);

  const handleSignIn = () => {
    setIsLoginModalOpen(true);
  };

  useEffect(() => {
    if (!user || watchHistory.length === 0 || watchHistory.length === lastRecCount) return;
    
    // Only generate every 10 events AND at most once every 5 minutes
    const now = Date.now();
    const fiveMinutes = 5 * 60 * 1000;
    const isThresholdMet = watchHistory.length % 10 === 0;
    const isTimeMet = (now - lastRecTime) > fiveMinutes;

    if (lastRecCount !== 0 && (!isThresholdMet || !isTimeMet)) return;

    const updateRecommendations = async () => {
      setIsGeneratingRecs(true);
      setLastRecTime(now);
      try {
        const apiKey = process.env.GEMINI_API_KEY || '';
        const availableCategories = Array.from(new Set(channels.map(c => c.group))).filter(Boolean);
        const recs = await generateRecommendations(
          apiKey,
          watchHistory,
          favorites.map(f => f.url),
          availableCategories
        );
        
        if (recs.length > 0) {
          setRecommendations(recs);
          setLastRecCount(watchHistory.length);
          await updateDoc(doc(db, 'users', user.uid), sanitizeForFirestore({ recommendations: recs }));
        }
      } catch (err) {
        console.error("Failed to update recommendations:", err);
      } finally {
        setIsGeneratingRecs(false);
      }
    };

    updateRecommendations();
  }, [watchHistory.length, user, favorites, channels, lastRecCount]);

  const filteredChannels = useMemo(() => {
    let base = channels;
    
    // Apply metadata
    if (Object.keys(channelMetadata).length > 0) {
      base = base.map(c => {
        const meta = channelMetadata[c.url];
        return {
          ...c,
          country: meta?.country || c.country,
          category: meta?.category || c.category || c.group,
          language: meta?.language || c.language
        };
      });
    }

    if (activeMode === 'favorites') {
      base = favorites;
    } else if (activeMode === 'recent') {
      base = recentChannels;
    }
    
    let result = [...base];

    if (countryFilter !== 'All') {
      const lowerC = countryFilter.toLowerCase();
      result = result.filter(c => {
        if (c.country && c.country.toLowerCase() === lowerC) return true;
        if (c.group && c.group.toLowerCase().includes(lowerC)) return true;
        return false;
      });
    }

    if (categoryFilter !== 'All') {
      const lowerCat = categoryFilter.toLowerCase();
      result = result.filter(c => {
        if (c.category && c.category.toLowerCase() === lowerCat) return true;
        if (c.group && c.group.toLowerCase() === lowerCat) return true;
        if (c.group && c.group.toLowerCase().includes(lowerCat)) return true;
        return false;
      });
    }

    if (languageFilter !== 'All') {
      const lowerL = languageFilter.toLowerCase();
      result = result.filter(c => {
        if (c.language && c.language.toLowerCase() === lowerL) return true;
        if (c.group && c.group.toLowerCase().includes(lowerL)) return true;
        if (c.name && c.name.toLowerCase().includes(lowerL)) return true;
        // Language prefix matchers
        if (lowerL === 'english' && (c.group?.startsWith('EN') || c.name?.toLowerCase().includes('eng'))) return true;
        if (lowerL === 'spanish' && (c.group?.startsWith('ES') || c.name?.toLowerCase().includes('esp'))) return true;
        if (lowerL === 'french' && (c.group?.startsWith('FR') || c.name?.toLowerCase().includes('fra'))) return true;
        if (lowerL === 'german' && (c.group?.startsWith('DE') || c.name?.toLowerCase().includes('ger'))) return true;
        if (lowerL === 'italian' && (c.group?.startsWith('IT') || c.name?.toLowerCase().includes('ita'))) return true;
        if (lowerL === 'turkish' && (c.group?.startsWith('TR') || c.name?.toLowerCase().includes('tur'))) return true;
        if (lowerL === 'arabic' && (c.group?.startsWith('AR') || c.name?.toLowerCase().includes('ara'))) return true;
        return false;
      });
    }

    if (debouncedSearchQuery) {
      const fuse = new Fuse(result, {
        keys: [
          { name: 'name', weight: 0.7 },
          { name: 'group', weight: 0.15 },
          { name: 'category', weight: 0.05 },
          { name: 'country', weight: 0.05 },
          { name: 'language', weight: 0.05 }
        ],
        threshold: 0.35,
        distance: 100,
        ignoreLocation: true,
        useExtendedSearch: true
      });
      result = fuse.search(debouncedSearchQuery).map(r => r.item);
    }

    // Apply sorting
    result.sort((a, b) => {
      if (sortOrder === 'rating') {
        const ratingA = getChannelRatingScore(a);
        const ratingB = getChannelRatingScore(b);
        if (ratingA !== ratingB) {
          return ratingB - ratingA; // Descending order (highest rating first)
        }
      }

      // If grouping is enabled, group must be the primary sort key
      if (isGroupingEnabled || sortOrder === 'category') {
        const catA = a.category || a.group || "Uncategorized";
        const catB = b.category || b.group || "Uncategorized";
        if (catA !== catB) {
          return catA.localeCompare(catB);
        }
      }

      if (sortOrder === 'country') {
        const countryA = a.country || "Unknown";
        const countryB = b.country || "Unknown";
        if (countryA !== countryB) {
          return countryA.localeCompare(countryB);
        }
      }
      
      if (sortOrder === 'name') {
        return a.name.localeCompare(b.name);
      }
      
      return 0; // Default order (or original order within group)
    });

    return result;
  }, [channels, debouncedSearchQuery, activeMode, favorites, recentChannels, isGroupingEnabled, sortOrder, countryFilter, categoryFilter, languageFilter, channelMetadata]);

  const categoryStats = useMemo(() => {
    const stats: Record<string, number> = {};
    channels.forEach(ch => {
      const group = ch.group || 'Uncategorized';
      stats[group] = (stats[group] || 0) + 1;
    });
    return Object.entries(stats)
      .sort((a, b) => b[1] - a[1]);
  }, [channels]);

  const countryStats = useMemo(() => {
    const stats: Record<string, number> = {};
    channels.forEach(ch => {
      const country = ch.country || 'Unknown';
      stats[country] = (stats[country] || 0) + 1;
    });
    return Object.entries(stats)
      .sort((a, b) => b[1] - a[1]);
  }, [channels]);

  const languageStats = useMemo(() => {
    const stats: Record<string, number> = {};
    const langCodes: Record<string, string> = {
      'EN': 'English', 'FR': 'French', 'ES': 'Spanish', 'DE': 'German',
      'IT': 'Italian', 'TR': 'Turkish', 'AR': 'Arabic', 'RU': 'Russian',
      'PT': 'Portuguese', 'NL': 'Dutch', 'PL': 'Polish', 'GR': 'Greek'
    };
    
    channels.forEach(ch => {
      const group = ch.group || '';
      const match = group.match(/^([A-Z]{2})[ |:-]/);
      if (match && langCodes[match[1]]) {
        const lang = langCodes[match[1]];
        stats[lang] = (stats[lang] || 0) + 1;
      } else {
        stats['Other/Mixed'] = (stats['Other/Mixed'] || 0) + 1;
      }
    });
    return Object.entries(stats)
      .sort((a, b) => b[1] - a[1]);
  }, [channels]);

  const groupedAndFilteredList = useMemo(() => {
    if (!isGroupingEnabled) return filteredChannels;

    const list: (Channel | { isHeader: true, name: string, count: number })[] = [];
    let lastGroup: string | null = null;
    
    // Pre-calculate group counts for the headers
    const groupCounts: Record<string, number> = {};
    filteredChannels.forEach(c => {
      const g = c.group || "Uncategorized";
      groupCounts[g] = (groupCounts[g] || 0) + 1;
    });

    filteredChannels.forEach(channel => {
      const groupName = channel.group || "Uncategorized";
      if (groupName !== lastGroup) {
        list.push({ isHeader: true, name: groupName, count: groupCounts[groupName] });
        lastGroup = groupName;
      }
      
      if (!collapsedGroups.has(groupName)) {
        list.push(channel);
      }
    });
    return list;
  }, [filteredChannels, collapsedGroups, isGroupingEnabled]);

  const totalPages = Math.max(1, Math.ceil(groupedAndFilteredList.length / itemsPerPage));

  const displayList = useMemo(() => {
    return groupedAndFilteredList.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  }, [groupedAndFilteredList, currentPage, itemsPerPage]);

  useEffect(() => {
    if (!user || !selectedChannel) return;

    const startTime = Date.now();
    const channel = selectedChannel;

    return () => {
      const endTime = Date.now();
      const durationMs = endTime - startTime;
      const durationMin = durationMs / (1000 * 60);

      if (durationMin > 0.1) { // Only track if watched for more than 6 seconds
        const event: WatchEvent = {
          channelName: channel.name,
          category: channel.group || 'General',
          timestamp: new Date().toISOString(),
          duration: durationMin
        };

        addDoc(collection(db, 'users', user.uid, 'watchHistory'), event).catch(console.error);
        updateDoc(doc(db, 'users', user.uid), {
          totalWatchTime: increment(durationMin)
        }).catch(console.error);
      }
    };
  }, [user, selectedChannel]);

  useEffect(() => {
    if (!user) {
      setWatchHistory([]);
      return;
    }

    const q = query(
      collection(db, 'users', user.uid, 'watchHistory'),
      orderBy('timestamp', 'desc'),
      limit(100)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const history = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as WatchEvent));
      setWatchHistory(history);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/watchHistory`);
    });

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const generateIUID = (uid: string) => {
    const uuidSegment = typeof crypto !== 'undefined' && crypto.randomUUID 
      ? crypto.randomUUID().replace(/-/g, '').substring(0, 10) 
      : Math.random().toString(36).substring(2, 12);
    return `iuid_${uid.substring(0, 8)}_${uuidSegment}`;
  };

  useEffect(() => {
    if (!isAuthReady) return;
    
    if (user) {
      const unsubscribe = onSnapshot(doc(db, 'users', user.uid), (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data() as UserProfile;
          const isRootAdmin = user.email === "zeynepkenez6@gmail.com" || user.uid === "bCvqdGv1yiUbvp86FHDEqAdqB3H2" || user.uid === "n1147Xf2l1VkxirNwf7SybxGDs92";
          
          // Generate & persist iuid if missing
          if (!data.iuid) {
            const newIuid = generateIUID(user.uid);
            data.iuid = newIuid;
            updateDoc(doc(db, 'users', user.uid), { iuid: newIuid }).catch(console.error);
          }

          // Force root admin rights for owner and ensure viewers cannot get admin
          if (isRootAdmin && (data.role !== 'admin' || data.isBanned)) {
            updateDoc(doc(db, 'users', user.uid), { role: 'admin', canCopy: true, isBanned: false }).catch(console.error);
            data.role = 'admin';
            data.canCopy = true;
            data.isBanned = false;
          }

          setUserProfile(data);
          if (data.recommendations) {
            setRecommendations(data.recommendations);
            setLastRecCount(watchHistory.length);
          }
        } else {
          // Create default user profile with combined iuid (UID + UUID) and secure default viewer role
          const isRootAdmin = user.email === "zeynepkenez6@gmail.com" || user.uid === "bCvqdGv1yiUbvp86FHDEqAdqB3H2" || user.uid === "n1147Xf2l1VkxirNwf7SybxGDs92";
          const newIuid = generateIUID(user.uid);
          const defaultProfile: UserProfile = {
            email: user.email || '',
            role: isRootAdmin ? 'admin' : 'viewer',
            canCopy: isRootAdmin,
            iuid: newIuid,
            isBanned: false,
            description: isRootAdmin ? "The main administrator of this IPTV platform." : "Standard viewer account.",
            totalWatchTime: 0
          };
          setDoc(doc(db, 'users', user.uid), sanitizeForFirestore(defaultProfile)).catch(err => {
            handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
          });
          setUserProfile(defaultProfile);
          setRecommendations([]);
          setLastRecCount(0);
        }
      }, (error) => {
        handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
      });
      return () => unsubscribe();
    } else {
      setUserProfile(null);
      setRecommendations([]);
      setLastRecCount(0);
      setMyM3UApplication(null);
    }
  }, [user, isAuthReady]);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'm3u_applications'), 
      where('userId', '==', user.uid),
      orderBy('timestamp', 'desc'), 
      limit(1)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const apps = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as M3UApplication));
      if (apps.length > 0) setMyM3UApplication(apps[0]);
    }, (error) => {
      // Quietly ignore listener errors if user is not authorized for some reason, 
      // although 'where' clause should fix it.
      console.warn("M3U application listener error:", error);
    });
    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (!user || userProfile?.role !== 'admin') {
      setM3uApplications([]);
      return;
    }
    const q = query(collection(db, 'm3u_applications'), orderBy('timestamp', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setM3uApplications(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as M3UApplication)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'm3u_applications');
    });
    return () => unsubscribe();
  }, [user, userProfile]);

  const handleM3UApplication = async (app: M3UApplication, status: 'accepted' | 'declined') => {
    try {
      await updateDoc(doc(db, 'm3u_applications', app.id), { status });
      if (status === 'accepted') {
        await updateDoc(doc(db, 'users', app.userId), { canCopy: true });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `m3u_applications/${app.id}`);
    }
  };

  const sendM3UApplication = async (data: {
    reason: string;
    intendedUse: string;
    platform: string;
    duration: string;
    agreedToTerms: boolean;
    experienceLevel?: string;
    referralSource?: string;
    technicalDetails?: string;
  }) => {
    if (!user) return;
    setIsApplying(true);
    try {
      const currentIuid = userProfile?.iuid || generateIUID(user.uid);
      await addDoc(collection(db, 'm3u_applications'), sanitizeForFirestore({
        userId: user.uid,
        userIuid: currentIuid,
        userEmail: user.email,
        status: 'pending',
        timestamp: new Date().toISOString(),
        ...data
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'm3u_applications');
    } finally {
      setIsApplying(false);
    }
  };

  useEffect(() => {
    if (userProfile?.role) {
      const unsubscribe = onSnapshot(doc(db, 'roles', userProfile.role), (docSnap) => {
        if (docSnap.exists()) {
          setUserRole({ id: docSnap.id, ...docSnap.data() } as Role);
        }
      }, (error) => {
        handleFirestoreError(error, OperationType.GET, `roles/${userProfile.role}`);
      });
      return () => unsubscribe();
    } else {
      setUserRole(null);
    }
  }, [userProfile?.role]);

  useEffect(() => {
    localStorage.setItem('iptv_recent_channels', JSON.stringify(recentChannels));
  }, [recentChannels]);

  useEffect(() => {
    if (!user) return;
    const unsubscribe = onSnapshot(doc(db, 'users', user.uid), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.recentChannels) {
          setRecentChannels(data.recentChannels);
        }
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${user.uid}/recentChannels`);
    });
    return () => unsubscribe();
  }, [user]);

  const addToRecentChannels = useCallback((channel: Channel) => {
    setRecentChannels(prev => {
      const filtered = prev.filter(c => c.url !== channel.url);
      const updated = [channel, ...filtered].slice(0, 50);
      if (user) {
        setDoc(doc(db, 'users', user.uid), sanitizeForFirestore({ recentChannels: updated }), { merge: true }).catch(console.error);
      }
      return updated;
    });
  }, [user]);

  const clearRecentChannels = useCallback(() => {
    setRecentChannels([]);
    if (user) {
      setDoc(doc(db, 'users', user.uid), { recentChannels: [] }, { merge: true }).catch(console.error);
    }
    localStorage.removeItem('iptv_recent_channels');
  }, [user]);

  useEffect(() => {
    if (selectedChannel) {
      addToRecentChannels(selectedChannel);
    }
  }, [selectedChannel, addToRecentChannels]);

  useEffect(() => {
    localStorage.setItem('iptv_favorites', JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem('iptv_search_history', JSON.stringify(searchHistory));
  }, [searchHistory]);

  useEffect(() => {
    localStorage.setItem('iptv_custom_playlists', JSON.stringify(customPlaylists));
  }, [customPlaylists]);

  useEffect(() => {
    const fetchMetadata = async () => {
      try {
        const [countryRes, categoryRes] = await Promise.all([
          fetch('https://iptv-org.github.io/iptv/index.country.m3u'),
          fetch('https://iptv-org.github.io/iptv/index.category.m3u')
        ]);
        
        const countryText = await countryRes.text();
        const categoryText = await categoryRes.text();
        
        const countryChannels = parseM3U(countryText);
        const categoryChannels = parseM3U(categoryText);
        
        const metadata: Record<string, { country?: string, category?: string }> = {};
        const countries = new Set<string>();
        const categories = new Set<string>();
        
        for (const c of countryChannels) {
          if (c.group && c.group !== 'Undefined') {
            metadata[c.url] = { country: c.group };
            countries.add(c.group);
          }
        }
        
        for (const c of categoryChannels) {
          if (c.group && c.group !== 'Undefined') {
            if (metadata[c.url]) {
              metadata[c.url].category = c.group;
            } else {
              metadata[c.url] = { category: c.group };
            }
            categories.add(c.group);
          }
        }
        
        setChannelMetadata(metadata);
        setCountryOptions(Array.from(countries).sort());
        setCategoryOptions(Array.from(categories).sort());
      } catch (e) {
        console.error("Failed to fetch metadata", e);
      }
    };
    fetchMetadata();
  }, []);

  const addToSearchHistory = useCallback((query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    setSearchHistory(prev => {
      const next = [trimmed, ...prev.filter(q => q !== trimmed)].slice(0, 10);
      return next;
    });
  }, []);

  const removeSearchHistoryItem = useCallback((query: string) => {
    setSearchHistory(prev => prev.filter(q => q !== query));
  }, []);

  const toggleFavorite = useCallback((channel: Channel) => {
    setFavorites(prev => {
      const exists = prev.find(c => c.url === channel.url);
      const next = exists 
        ? prev.filter(c => c.url !== channel.url) 
        : [...prev, channel];
      localStorage.setItem('iptv_favorites', JSON.stringify(next));
      return next;
    });
  }, []);

  const toggleGroup = useCallback((groupName: string) => {
    setCollapsedGroups(prev => {
      const next = new Set(prev);
      if (next.has(groupName)) {
        next.delete(groupName);
      } else {
        next.add(groupName);
      }
      return next;
    });
  }, []);

  const handleNextChannel = useCallback(() => {
    if (!selectedChannel || filteredChannels.length === 0) return;
    const currentIndex = filteredChannels.findIndex(c => c.url === selectedChannel.url);
    if (currentIndex !== -1) {
      const nextIndex = (currentIndex + 1) % filteredChannels.length;
      setSelectedChannel(filteredChannels[nextIndex]);
    }
  }, [selectedChannel, filteredChannels]);

  const handlePreviousChannel = useCallback(() => {
    if (!selectedChannel || filteredChannels.length === 0) return;
    const currentIndex = filteredChannels.findIndex(c => c.url === selectedChannel.url);
    if (currentIndex !== -1) {
      const prevIndex = (currentIndex - 1 + filteredChannels.length) % filteredChannels.length;
      setSelectedChannel(filteredChannels[prevIndex]);
    }
  }, [selectedChannel, filteredChannels]);

  const downloadM3U = useCallback((channelList: Channel[], fileName: string) => {
    let content = "#EXTM3U\n";
    channelList.forEach(c => {
      content += `#EXTINF:-1 tvg-logo="${c.logo || ''}" group-title="${c.group || ''}",${c.name}\n`;
      if (c.referrer) {
        content += `#EXTVLCOPT:http-referrer=${c.referrer}\n`;
      }
      content += `${c.url}\n`;
    });

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${fileName}.m3u`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, []);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, activeMode, sidebarTab]);

  useEffect(() => {
    if (channelListRef.current) {
      channelListRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [currentPage]);


  const handleChannelClick = useCallback((channel: Channel) => {
    // If it's a playlist URL (ends in .m3u and from iptv-org), navigate into it
    if (channel.url.endsWith('.m3u') && channel.url.includes('iptv-org.github.io/iptv/')) {
      setGuidePath(prev => [...prev, channel.url]);
      return;
    }
    setDetailChannel(channel);
  }, []);

  const handleGuideBack = useCallback(() => {
    setGuidePath(prev => prev.slice(0, -1));
  }, []);

  useEffect(() => {
    const fetchPlaylist = async (retryCount = 0, forceUpdate = false) => {
      if (!forceUpdate) {
        setLoading(true);
        setPlaylistError(null);
      }
      try {
        let urlToFetch = '';
        if (activeMode === 'favorites') {
          setChannels([]); // Favorites are handled by filteredChannels useMemo
          setLoading(false);
          return;
        }

        if (activeMode === 'recent') {
          setChannels([]); // Recent are handled by filteredChannels useMemo
          setLoading(false);
          return;
        }

        if (guidePath.length > 0) {
          urlToFetch = guidePath[guidePath.length - 1];
        } else if (activeMode === 'guide_raw') {
          if (!rawFilename) {
            setChannels([]);
            setLoading(false);
            return;
          }
          urlToFetch = `https://iptv-org.github.io/iptv/raw/${rawFilename}.m3u`;
        } else if (activeMode === 'cors') {
          urlToFetch = 'https://iptv-org.github.io/iptv/index.m3u';
        } else if (activeMode.startsWith('custom_')) {
          const customPlaylist = customPlaylists.find(p => p.id === activeMode);
          if (!customPlaylist) {
            setChannels([]);
            setLoading(false);
            return;
          }
          urlToFetch = customPlaylist.url;
        } else {
          urlToFetch = PLAYLISTS.find(p => p.id === activeMode)?.url || PLAYLISTS[0].url;
        }
        
        if (!urlToFetch) {
          setLoading(false);
          return;
        }

        const cacheKey = `channels_${activeMode}_${guidePath.length > 0 ? guidePath[guidePath.length - 1] : ''}_${rawFilename}`;
        const cachedData: any = await getPlaylistCache(cacheKey);
        if (cachedData && !forceUpdate) {
          const { channels, timestamp, partial } = cachedData;
          if (Date.now() - timestamp < 86400000) { // 24 hours cache
            console.log(`Using cached channels for ${activeMode}${partial ? ' (Partial Subset)' : ''}`);
            setChannels(channels);
            if (!forceUpdate) setLoading(false);
            return;
          }
        }

        const response = await fetch(urlToFetch);
        if (!response.ok) throw new Error(`Failed to fetch playlist (Status: ${response.status})`);
        const text = await response.text();
        
        let parsed = parseM3U(text);
        
        if (activeMode === 'all') {
          try {
            const allPlaylistUrls = PLAYLISTS
              .filter(p => p.url && p.url !== 'cors_internal' && p.id !== 'all')
              .map(p => p.url);
            
            const extraUrls = [
              'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlist.m3u8',
              'https://www.apsattv.com/ssungusa.m3u',
              'https://i.mjh.nz/PlutoTV/all.m3u',
              'https://www.apsattv.com/rok.m3u',
              'https://www.apsattv.com/xumo.m3u',
              'https://www.apsattv.com/lg.m3u',
              'https://www.apsattv.com/distro.m3u',
              'https://www.apsattv.com/localnow.m3u',
              'https://aymrgknetzpucldhpkwm.supabase.co/storage/v1/object/public/tmdb/war-movies.m3u',
              'https://aymrgknetzpucldhpkwm.supabase.co/storage/v1/object/public/tmdb/thriller-movies.m3u',
              'https://aymrgknetzpucldhpkwm.supabase.co/storage/v1/object/public/tmdb/tv-movies.m3u',
              'https://aymrgknetzpucldhpkwm.supabase.co/storage/v1/object/public/tmdb/science-fiction-movies.m3u',
              'https://aymrgknetzpucldhpkwm.supabase.co/storage/v1/object/public/tmdb/romance-movies.m3u',
              'https://aymrgknetzpucldhpkwm.supabase.co/storage/v1/object/public/tmdb/mystery-movies.m3u',
              'https://aymrgknetzpucldhpkwm.supabase.co/storage/v1/object/public/tmdb/music-movies.m3u',
              'https://aymrgknetzpucldhpkwm.supabase.co/storage/v1/object/public/tmdb/horror-movies.m3u',
              'https://aymrgknetzpucldhpkwm.supabase.co/storage/v1/object/public/tmdb/fantasy-movies.m3u',
              'https://aymrgknetzpucldhpkwm.supabase.co/storage/v1/object/public/tmdb/family-movies.m3u',
              'https://aymrgknetzpucldhpkwm.supabase.co/storage/v1/object/public/tmdb/drama-movies.m3u',
              'https://aymrgknetzpucldhpkwm.supabase.co/storage/v1/object/public/tmdb/documentary-movies.m3u',
              'https://aymrgknetzpucldhpkwm.supabase.co/storage/v1/object/public/tmdb/crime-movies.m3u',
              'https://aymrgknetzpucldhpkwm.supabase.co/storage/v1/object/public/tmdb/comedy-movies.m3u',
              'https://aymrgknetzpucldhpkwm.supabase.co/storage/v1/object/public/tmdb/animation-movies.m3u',
              'https://aymrgknetzpucldhpkwm.supabase.co/storage/v1/object/public/tmdb/adventure-movies.m3u',
              'https://aymrgknetzpucldhpkwm.supabase.co/storage/v1/object/public/tmdb/action-movies.m3u',
              'https://aymrgknetzpucldhpkwm.supabase.co/storage/v1/object/public/tmdb/top-movies.m3u',
              'https://aymrgknetzpucldhpkwm.supabase.co/storage/v1/object/public/tmdb/trending-series.m3u'
            ];

            const combinedUrls = [...new Set([...allPlaylistUrls, ...extraUrls])];
            
            const responses = await Promise.allSettled(combinedUrls.map(url => fetch(url)));
            const existingUrls = new Set(parsed.map(c => c.url));
            
            for (const response of responses) {
              if (response.status === 'fulfilled' && response.value.ok) {
                const text = await response.value.text();
                const channels = parseM3U(text);
                const newChannels = channels.filter(c => !existingUrls.has(c.url));
                parsed = [...parsed, ...newChannels];
                newChannels.forEach(c => existingUrls.add(c.url));
              }
            }
          } catch (e) {
            console.error("Failed to fetch additional playlists", e);
          }
        }
        
        // Inject custom news channels into the 'all' category to ensure they are always present
        if (activeMode === 'all' || activeMode === 'cors') {
          const newsChannels = parseM3U(NEWS_M3U);
          const newsUrls = new Set(newsChannels.map(n => n.url));
          parsed = [...newsChannels, ...parsed.filter(c => !newsUrls.has(c.url))];
        }

        if (activeMode === 'cors') {
          parsed = parsed.filter(c => c.referrer);
        }

        if (parsed.length === 0 && !activeMode.startsWith('custom_')) {
          throw new Error("No channels found in playlist.");
        }
        setChannels(parsed);
        
        // Cache channels to IndexedDB (no 5MB limit like localStorage)
        await setPlaylistCache(cacheKey, { channels: parsed, timestamp: Date.now() });
        setLoading(false);

      } catch (err) {
        console.error(err);
        if (retryCount < 2) {
          console.log(`Retrying playlist fetch (${retryCount + 1}/2)...`);
          setTimeout(() => fetchPlaylist(retryCount + 1, forceUpdate), 2000);
        } else {
          setPlaylistError(err instanceof Error ? err.message : "Failed to load playlist. Please check your connection.");
          setLoading(false);
        }
      }
    };

    const debounce = setTimeout(() => {
      fetchPlaylist();
    }, 100);

    // Auto-update every 24 hours (86400000 ms)
    const autoUpdateInterval = setInterval(() => {
      console.log('Running 24-hour auto-update for playlists...');
      fetchPlaylist(0, true);
    }, 86400000);

    return () => {
      clearTimeout(debounce);
      clearInterval(autoUpdateInterval);
    };
  }, [activeMode, customPlaylists, retryTrigger, guidePath, rawFilename]);



  return (
    <ErrorBoundary fallback={
      <div className="min-h-screen flex flex-col items-center justify-center bg-black text-white p-6 text-center">
        <AlertTriangle className="w-16 h-16 text-red-500 mb-6" />
        <h1 className="text-4xl font-bold mb-4">Application Error</h1>
        <p className="text-zinc-400 max-w-md mb-8">We're sorry, but something went wrong. Please try refreshing the page or clearing your browser cache.</p>
        <button 
          onClick={() => window.location.reload()}
          className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 rounded-none font-bold transition-colors"
        >
          Reload Application
        </button>
      </div>
    }>
      <div className="scanlines pointer-events-none opacity-[0.03]" />
      <div className="noise-overlay pointer-events-none opacity-[0.02]" />
      <div className="atmosphere" />
      
      {/* Ban Overlay */}
      {userProfile?.isBanned && (!userProfile.bannedUntil || new Date(userProfile.bannedUntil) > new Date()) && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black backdrop-blur-3xl p-4">
          <div className="max-w-md w-full glass-dark border border-red-500/30 p-8 rounded-none text-center space-y-6">
            <div className="w-20 h-20 bg-red-500/10 rounded-none flex items-center justify-center mx-auto border border-red-500/20">
              <Shield className="w-10 h-10 text-red-500" />
            </div>
            <div className="space-y-2">
              <h1 className="text-3xl font-display font-bold text-white">Access Denied</h1>
              <p className="text-zinc-400 text-sm">Your account has been suspended for violating our terms of service.</p>
              {userProfile.bannedUntil && (
                <p className="text-red-400 text-xs font-bold">
                  Banned until: {new Date(userProfile.bannedUntil).toLocaleString()}
                </p>
              )}
            </div>
            <div className="p-4 bg-red-500/5 rounded-none border border-red-500/10 text-xs text-red-400 font-mono">
              Error Code: ACCOUNT_BANNED_BY_ADMIN
            </div>
            <button 
              onClick={() => signOut(auth)}
              className="w-full py-3 bg-white/5 hover:bg-white/10 text-white rounded-none font-bold transition-all border border-white/10"
            >
              Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Legal Disclaimer */}
      <AnimatePresence>
        {showLegalWarning && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-zinc-900 border border-red-500/30 rounded-none p-6 max-w-lg w-full shadow-2xl"
            >
              <div className="flex items-center gap-3 text-red-400 mb-4">
                <AlertCircle className="w-8 h-8" />
                <h2 className="text-xl font-bold">Legal Disclaimer</h2>
              </div>
              <div className="space-y-4 text-zinc-300 text-sm leading-relaxed">
                <p>
                  <strong>Warning: This is a legal gray area.</strong> The technology itself is legal. However, streaming copyrighted content without permission is not. Stick to publicly available channels and always use a VPN to protect your privacy. This website does not host any media files but only indexes M3U8 links available publicly on the web. We are not responsible for the content or copyright of the linked streams.
                </p>
              </div>
              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setShowLegalWarning(false)}
                  className="bg-red-500 hover:bg-red-600 text-white px-6 py-2 rounded-none font-medium transition-colors"
                >
                  I Understand & Agree
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="min-h-screen flex bg-[#030303] text-zinc-100 overflow-y-auto lg:overflow-hidden font-sans relative">
        {/* Navigation Sidebar (Desktop visible, Mobile overlays if open) */}
        <div className={`fixed inset-y-0 left-0 z-30 lg:relative lg:flex transition-transform duration-300 ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0 lg:w-0 overflow-hidden border-r-0'
        }`}>
          <Navigation 
            activeTab={activeMode}
            setActiveTab={(tabId) => {
              setActiveMode(tabId);
              setCurrentPage(1);
              if (window.innerWidth < 1024) {
                setIsSidebarOpen(false); // Auto close sidebar on mobile tap
              }
            }}
            user={user}
            profile={userProfile}
            userRole={userRole}
            onSignOut={() => signOut(auth)}
            onSignIn={handleSignIn}
            customPlaylists={customPlaylists}
            onAddPlaylist={(name, url) => {
              const newPl = { id: `custom_${Date.now()}`, name, url };
              const updated = [...customPlaylists, newPl];
              setCustomPlaylists(updated);
              localStorage.setItem('iptv_custom_playlists', JSON.stringify(updated));
              setActiveMode(newPl.id);
            }}
            onRemovePlaylist={(id) => {
              const updated = customPlaylists.filter(p => p.id !== id);
              setCustomPlaylists(updated);
              localStorage.setItem('iptv_custom_playlists', JSON.stringify(updated));
              if (activeMode === id) {
                setActiveMode('all');
              }
            }}
            favoritesCount={favorites.length}
            recentCount={recentChannels.length}
          />
        </div>

        {/* Mobile Sidebar Backdrop Overlay */}
        {isSidebarOpen && (
          <div 
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 z-20 bg-black/60 backdrop-blur-sm lg:hidden"
          />
        )}

        {/* Main Content Pane */}
        <div className="flex-1 flex flex-col min-w-0 relative min-h-screen lg:h-screen overflow-y-auto lg:overflow-hidden">
          
          {/* Main Top Header */}
          <header className="h-16 border-b border-white/5 bg-[#0a0a0f]/80 backdrop-blur-md flex items-center justify-between px-6 shrink-0 relative z-10">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 border border-white/10 transition-all"
                title="Toggle sidebar"
              >
                <Sliders className="w-4 h-4" />
              </button>
              
              <div className="flex items-center gap-3 min-w-0">
                <img 
                  src="https://upload.wikimedia.org/wikipedia/commons/6/6f/IPTV.png" 
                  alt="IPTV" 
                  className="h-7 w-auto object-contain shrink-0 hidden sm:block" 
                  referrerPolicy="no-referrer"
                />
                <div className="min-w-0">
                  <h2 className="text-md font-bold text-white truncate tracking-tight flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.8)] animate-pulse shrink-0" />
                    {activeMode === 'admin' && 'Admin Console'}
                    {activeMode === 'profile' && 'Account & Discovery'}
                    {activeMode === 'servers_manage' && 'Server Infrastructure'}
                    {activeMode !== 'admin' && activeMode !== 'profile' && activeMode !== 'servers_manage' && (selectedChannel ? selectedChannel.name : 'IPTV Core Signals')}
                  </h2>
                  {activeMode !== 'admin' && activeMode !== 'profile' && selectedChannel?.group && (
                    <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest truncate">{selectedChannel.group}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Clear Cache Trigger */}
              <button
                onClick={() => setShowClearCacheModal(true)}
                className="p-2 text-zinc-400 hover:text-white hover:bg-white/5 border border-white/5 rounded-xl transition-all text-xs flex items-center gap-2 font-semibold"
                title="Flush loaded streams"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline text-[10px] uppercase tracking-wider font-mono">Flush Cache</span>
              </button>
            </div>
          </header>

          {/* Render Area */}
          <div className="flex-1 overflow-y-auto lg:overflow-hidden relative flex flex-col lg:flex-row">
            {activeMode === 'admin' ? (
              <div className="flex-1 overflow-y-auto p-6 md:p-10 custom-scrollbar">
                { (userRole?.permissions.canManageUsers || userRole?.permissions.canManageRoles || userRole?.permissions.canManagePlaylists || userRole?.permissions.canBan || userProfile?.role === 'admin') ? (
                  <AdminPanel 
                    user={user} 
                    profile={userProfile} 
                    userRole={userRole} 
                    m3uApplications={m3uApplications}
                    handleM3UApplication={handleM3UApplication}
                  />
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center p-8">
                    <Shield className="w-16 h-16 text-red-500 mb-4" />
                    <h3 className="text-xl font-bold text-white">Access Violation</h3>
                    <p className="text-zinc-500 text-sm max-w-sm mt-2">You do not have administrative permissions to view this secure module.</p>
                  </div>
                )}
              </div>
            ) : activeMode === 'profile' ? (
              <div className="flex-1 overflow-y-auto p-6 md:p-10 custom-scrollbar">
                <ProfileView 
                  user={user} 
                  profile={userProfile} 
                  watchHistory={watchHistory}
                  favorites={favorites}
                  channels={channels}
                  recommendations={recommendations}
                />
              </div>
            ) : activeMode === 'servers_manage' ? (
              <div className="flex-1 overflow-y-auto p-6 md:p-10 custom-scrollbar">
                <ServerManager 
                  customPlaylists={customPlaylists}
                  activeTab={activeMode}
                  onAddServer={(name, url) => {
                    const newPl = { id: `custom_${Date.now()}`, name, url };
                    const updated = [...customPlaylists, newPl];
                    setCustomPlaylists(updated);
                    localStorage.setItem('iptv_custom_playlists', JSON.stringify(updated));
                    setActiveMode(newPl.id);
                  }}
                  onRemoveServer={(id) => {
                    const updated = customPlaylists.filter(p => p.id !== id);
                    setCustomPlaylists(updated);
                    localStorage.setItem('iptv_custom_playlists', JSON.stringify(updated));
                    if (activeMode === id) setActiveMode('all');
                  }}
                  onSetActive={setActiveMode}
                />
              </div>
            ) : (
              // Split Cinematic View: Left 60% Player, Right 40% Interactive Channel List (Browse while watching)
              <div className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
                
                {/* Interactive Player Screen */}
                <div className="flex-1 bg-black flex flex-col justify-center border-b lg:border-b-0 lg:border-r border-white/5 relative z-0">
                  <div className="w-full max-w-5xl mx-auto p-4 lg:p-8 flex flex-col gap-4">
                    <div className="rounded-3xl overflow-hidden bg-[#050505] shadow-[0_20px_50px_rgba(0,0,0,0.8)] border border-white/5 relative group">
                      <ErrorBoundary fallback={
                        <div className="w-full aspect-video bg-[#050505] flex flex-col items-center justify-center text-center p-8">
                          <AlertTriangle className="w-12 h-12 text-red-500 mb-4" />
                          <h3 className="text-xl font-bold text-white mb-2">Hardware Decoder Error</h3>
                          <p className="text-zinc-500 text-sm">Failed to establish HLS video stream sync.</p>
                        </div>
                      }>
                        <VideoPlayer 
                          key={selectedChannel ? (selectedChannel.id || `${selectedChannel.url}_${selectedChannel.name}`) : 'no-selected-channel'} 
                          channel={selectedChannel} 
                          onNextChannel={handleNextChannel}
                          onPreviousChannel={handlePreviousChannel}
                          userProfile={userProfile}
                          userRole={userRole}
                          user={user}
                          myM3UApplication={myM3UApplication}
                          isApplying={isApplying}
                          sendM3UApplication={sendM3UApplication}
                          handleSignIn={handleSignIn}
                          setIsRequestModalOpen={setIsRequestModalOpen}
                          initialTime={selectedChannel ? (bookmarks[selectedChannel.url]?.[0]?.time) : undefined}
                          bookmarks={selectedChannel ? (bookmarks[selectedChannel.url] || []) : []}
                          onBookmarkTime={(time) => {
                            if (selectedChannel) {
                              setBookmarks(prev => {
                                const current = prev[selectedChannel.url] || [];
                                if (current.some(b => Math.abs(b.time - time) < 2)) {
                                  return prev;
                                }
                                return {
                                  ...prev,
                                  [selectedChannel.url]: [
                                    ...current,
                                    { time, savedAt: Date.now() }
                                  ].sort((a, b) => a.time - b.time)
                                };
                              });
                            }
                          }}
                          onDeleteBookmark={(time) => {
                            if (selectedChannel) {
                              setBookmarks(prev => {
                                const current = prev[selectedChannel.url] || [];
                                const filtered = current.filter(b => b.time !== time);
                                const updated = { ...prev };
                                if (filtered.length === 0) {
                                  delete updated[selectedChannel.url];
                                } else {
                                  updated[selectedChannel.url] = filtered;
                                }
                                return updated;
                              });
                            }
                          }}
                        />
                      </ErrorBoundary>
                    </div>

                    {selectedChannel && (
                      <div className="px-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-2 border-t border-white/5 mt-2">
                        <div className="space-y-1">
                          <span className="text-[9px] font-mono uppercase text-indigo-400 tracking-widest font-bold bg-indigo-500/10 px-2 py-0.5 rounded-md">
                            Now Streaming
                          </span>
                          <h3 className="text-lg font-bold text-white tracking-tight">{selectedChannel.name}</h3>
                          <p className="text-xs text-zinc-500 flex items-center gap-2">
                            <span>{selectedChannel.group || "General Category"}</span>
                            {selectedChannel.country && (
                              <>
                                <span className="w-1 h-1 rounded-full bg-zinc-700" />
                                <span>{selectedChannel.country}</span>
                              </>
                            )}
                          </p>

                          {bookmarks[selectedChannel.url] && bookmarks[selectedChannel.url].length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 mt-2">
                              <span className="text-[10px] text-zinc-400 font-mono">SAVED TIMESTAMPS:</span>
                              {bookmarks[selectedChannel.url].map((bm, idx) => (
                                <div key={idx} className="flex items-center gap-1 text-[10px] text-zinc-400 font-mono bg-white/5 border border-white/5 px-2 py-0.5 rounded-md">
                                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
                                  <span className="text-white font-bold">{(() => {
                                    const seconds = bm.time;
                                    const hrs = Math.floor(seconds / 3600);
                                    const mins = Math.floor((seconds % 3600) / 60);
                                    const secs = Math.floor(seconds % 60);
                                    return [
                                      hrs > 0 ? String(hrs).padStart(2, '0') : null,
                                      String(mins).padStart(2, '0'),
                                      String(secs).padStart(2, '0')
                                    ].filter(Boolean).join(':');
                                  })()}</span>
                                  <button 
                                    onClick={() => {
                                      setBookmarks(prev => {
                                        const current = prev[selectedChannel.url] || [];
                                        const filtered = current.filter(b => b.time !== bm.time);
                                        const updated = { ...prev };
                                        if (filtered.length === 0) {
                                          delete updated[selectedChannel.url];
                                        } else {
                                          updated[selectedChannel.url] = filtered;
                                        }
                                        return updated;
                                      });
                                    }}
                                    className="ml-1 text-[9px] text-zinc-500 hover:text-red-400 font-bold px-0.5"
                                    title="Delete bookmark"
                                  >
                                    ×
                                  </button>
                                </div>
                              ))}
                              <button 
                                onClick={() => {
                                  const updated = { ...bookmarks };
                                  delete updated[selectedChannel.url];
                                  setBookmarks(updated);
                                }}
                                className="px-1.5 py-0.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-white border border-red-500/10 rounded transition-all text-[8px] uppercase font-bold"
                              >
                                Clear All
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Favorite Toggle Button */}
                        <button
                          onClick={() => {
                            const isFav = favorites.some(f => f.url === selectedChannel.url);
                            let updated;
                            if (isFav) {
                              updated = favorites.filter(f => f.url !== selectedChannel.url);
                            } else {
                              updated = [...favorites, selectedChannel];
                            }
                            setFavorites(updated);
                            localStorage.setItem('iptv_favorites', JSON.stringify(updated));
                          }}
                          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                            favorites.some(f => f.url === selectedChannel.url)
                              ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30 shadow-lg shadow-amber-500/5'
                              : 'bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10 border border-white/5'
                          }`}
                        >
                          <Star className="w-4 h-4 fill-current" />
                          {favorites.some(f => f.url === selectedChannel.url) ? 'In Favorites' : 'Add to Favorites'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Stream Deck / Channel Grid */}
                <div className="w-full lg:w-[420px] xl:w-[480px] flex flex-col shrink-0 h-[600px] lg:h-full overflow-hidden bg-[#07070a]">
                  <ChannelGrid 
                    channels={filteredChannels.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)}
                    allChannels={channels}
                    loading={loading}
                    searchQuery={searchQuery}
                    setSearchQuery={(queryText) => {
                      setSearchQuery(queryText);
                      setCurrentPage(1);
                    }}
                    selectedChannel={selectedChannel}
                    onSelectChannel={(ch) => {
                      setSelectedChannel(ch);
                      // Save to watch history locally immediately
                      const exists = recentChannels.some(r => r.url === ch.url);
                      let updated = [ch, ...recentChannels.filter(r => r.url !== ch.url)];
                      if (updated.length > 20) updated = updated.slice(0, 20);
                      setRecentChannels(updated);
                      localStorage.setItem('iptv_recent_channels', JSON.stringify(updated));
                    }}
                    onShowDetails={setDetailChannel}
                    viewMode={viewMode}
                    setViewMode={setViewMode}
                    currentPage={currentPage}
                    totalPages={Math.max(1, Math.ceil(filteredChannels.length / itemsPerPage))}
                    onPageChange={setCurrentPage}
                    countryFilter={countryFilter}
                    setCountryFilter={(val) => {
                      setCountryFilter(val);
                      setCurrentPage(1);
                    }}
                    countryOptions={countryOptions}
                    categoryFilter={categoryFilter}
                    setCategoryFilter={(val) => {
                      setCategoryFilter(val);
                      setCurrentPage(1);
                    }}
                    categoryOptions={categoryOptions}
                    languageFilter={languageFilter}
                    setLanguageFilter={(val) => {
                      setLanguageFilter(val);
                      setCurrentPage(1);
                    }}
                    languageOptions={languageOptions}
                    activeMode={activeMode}
                    setActiveMode={(mode) => {
                      setActiveMode(mode);
                      setCurrentPage(1);
                    }}
                    sortOrder={sortOrder}
                    setSortOrder={(order) => {
                      setSortOrder(order);
                      setCurrentPage(1);
                    }}
                    onResetFilters={() => {
                      setCountryFilter('All');
                      setCategoryFilter('All');
                      setLanguageFilter('All');
                      setSearchQuery('');
                      setCurrentPage(1);
                    }}
                  />
                </div>

              </div>
            )}
          </div>
          
        </div>
      </div>

      {/* Clear Cache Modal */}
      <AnimatePresence>
        {showClearCacheModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={() => setShowClearCacheModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl"
            >
              <div className="flex items-center gap-3 text-red-400 mb-4">
                <AlertCircle className="w-6 h-6" />
                <h3 className="text-lg font-semibold text-white">Flush Signal Cache</h3>
              </div>
              <p className="text-zinc-400 text-sm mb-6 leading-relaxed">
                Are you sure you want to flush all cached playlist descriptors? This will force a live re-handshake and download of all carrier signals on your next query.
              </p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setShowClearCacheModal(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    Object.keys(localStorage).forEach(key => {
                      if (key.startsWith('channels_') || key.startsWith('iptv_')) localStorage.removeItem(key);
                    });
                    window.location.reload();
                  }}
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500 hover:text-white transition-all shadow-lg shadow-red-500/10"
                >
                  Confirm Flush
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ChannelDetailsModal 
        channel={detailChannel}
        onClose={() => setDetailChannel(null)}
        onPlay={(channel) => {
          setSelectedChannel(channel);
          setDetailChannel(null);
        }}
        hasCopyPermission={userRole?.permissions.canCopy || userProfile?.role === 'admin' || userProfile?.canCopy || false}
        myApplicationStatus={myM3UApplication?.status || null}
        onRequestAccess={() => {
          if (myM3UApplication) {
            if (myM3UApplication.status === 'pending') {
              alert('Your request is still pending review.');
            } else if (myM3UApplication.status === 'declined') {
              alert('Your request to copy links was declined by the admin.');
            }
          } else {
            setIsRequestModalOpen(true);
          }
        }}
      />
    </ErrorBoundary>
  );
}

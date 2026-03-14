import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import Hls from 'hls.js';
import { 
  Play, Pause, Volume2, VolumeX, Maximize, Minimize, Settings, 
  Languages, ListVideo, Globe, Folder, Hash, Search, Tv, 
  Loader2, LayoutGrid, List, AlertCircle, RefreshCw, 
  PictureInPicture, Info, Sun, Contrast, Sliders, 
  Maximize2, Minimize2, ChevronRight, ChevronLeft, ChevronDown,
  Activity, Link, Newspaper, Star, Folders
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import * as Slider from '@radix-ui/react-slider';
import * as Tooltip from '@radix-ui/react-tooltip';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import * as Popover from '@radix-ui/react-popover';
import * as Switch from '@radix-ui/react-switch';

interface Channel {
  name: string;
  url: string;
  logo: string;
  group: string;
  referrer?: string;
}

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
  { id: 'favorites', name: 'Favorites', url: '', icon: Star },
  { id: 'news', name: 'News Channels', url: 'news_internal', icon: Newspaper },
  { id: 'all', name: 'All Channels', url: 'https://iptv-org.github.io/iptv/index.m3u', icon: ListVideo },
  { id: 'country', name: 'By Country', url: 'https://iptv-org.github.io/iptv/index.country.m3u', icon: Globe },
  { id: 'category', name: 'By Category', url: 'https://iptv-org.github.io/iptv/index.category.m3u', icon: Folder },
  { id: 'language', name: 'By Language', url: 'https://iptv-org.github.io/iptv/index.language.m3u', icon: Languages },
  { id: 'custom', name: 'Custom URL', url: '', icon: Hash },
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

const getCache = async (key: string) => {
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

const setCache = async (key: string, value: any) => {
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
        currentChannel.name = line.substring(commaIndex + 1).trim();
      }
    } else if (line.startsWith('#EXTVLCOPT:http-referrer=')) {
      if (currentChannel) {
        currentChannel.referrer = line.substring(25).trim();
      }
    } else if (line.startsWith('http') && currentChannel) {
      currentChannel.url = line;
      channels.push(currentChannel as Channel);
      currentChannel = null;
    }
  }
  return channels;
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
  return (
    <button
      ref={innerRef}
      onClick={onClick}
      className={
        viewMode === 'grid' 
        ? `relative flex flex-col items-center justify-center p-3 rounded-xl text-center transition-all border group ${
            isSelected
              ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-[0_0_15px_rgba(99,102,241,0.15)]'
              : 'bg-zinc-900/40 border-zinc-800/50 hover:bg-zinc-800 hover:border-zinc-700 text-zinc-300'
          }`
        : `relative w-full flex items-center gap-3 p-2 rounded-lg text-left transition-colors group ${
            isSelected
              ? 'bg-indigo-600 text-white'
              : 'hover:bg-zinc-800 text-zinc-300'
          }`
      }
    >
      <div 
        onClick={onToggleFavorite}
        className={`absolute top-2 right-2 p-1.5 rounded-full transition-all z-10 ${
          isFavorite 
            ? 'text-yellow-400 opacity-100' 
            : 'text-zinc-600 opacity-0 group-hover:opacity-100 hover:text-zinc-400 hover:bg-white/5'
        }`}
      >
        <Star className={`w-3.5 h-3.5 ${isFavorite ? 'fill-yellow-400' : ''}`} />
      </div>

      <ChannelLogo 
        logo={channel.logo}
        name={channel.name}
        className={viewMode === 'grid' ? "w-14 h-14 object-contain mb-2 drop-shadow-md bg-transparent" : "w-8 h-8 rounded object-contain bg-transparent"}
        fallbackClassName={viewMode === 'grid' ? "w-14 h-14 rounded-full bg-zinc-800/50 flex items-center justify-center mb-2 shrink-0" : "w-8 h-8 rounded bg-zinc-800 flex items-center justify-center shrink-0"}
        iconClassName={viewMode === 'grid' ? "w-6 h-6 text-zinc-600" : "w-4 h-4 text-zinc-500"}
      />
      <div className={viewMode === 'grid' ? "w-full" : "flex-1 min-w-0"}>
        <div className={`font-medium truncate ${viewMode === 'grid' ? 'text-xs w-full' : 'text-sm'}`}>{channel.name || 'Unknown Channel'}</div>
        {channel.group && <div className={`text-zinc-500 truncate ${viewMode === 'grid' ? 'text-[10px] w-full mt-0.5' : 'text-xs opacity-60'}`}>{channel.group}</div>}
      </div>
    </button>
  );
});

const VideoPlayer = React.forwardRef<HTMLVideoElement, { channel: Channel | null }>(({ channel }, ref) => {
  const url = channel?.url || '';
  const internalRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [isVideoLoading, setIsVideoLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [aspectRatio, setAspectRatio] = useState<'fit' | 'fill' | '16/9' | '4/3'>('fit');
  const [quality, setQuality] = useState('auto');
  const [showSettings, setShowSettings] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [activeInfoTab, setActiveInfoTab] = useState<'overview' | 'technical' | 'stream'>('overview');
  const [filters, setFilters] = useState({ 
    brightness: 100, 
    contrast: 100, 
    saturate: 100,
    hue: 0,
    sepia: 0,
    blur: 0
  });
  const [showFeedback, setShowFeedback] = useState<'play' | 'pause' | 'mute' | 'unmute' | null>(null);
  const feedbackTimeout = useRef<NodeJS.Timeout | null>(null);
  const [stats, setStats] = useState<{ resolution?: string, bitrate?: string }>({});
  const [levels, setLevels] = useState<any[]>([]);
  const controlsTimeout = useRef<NodeJS.Timeout | null>(null);
  const playPromiseRef = useRef<Promise<void> | null>(null);

  const setRefs = (element: HTMLVideoElement | null) => {
    internalRef.current = element;
    if (typeof ref === 'function') {
      ref(element);
    } else if (ref) {
      ref.current = element;
    }
  };

  useEffect(() => {
    const video = internalRef.current;
    if (!video) return;

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);

    return () => {
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
    };
  }, []);

  useEffect(() => {
    setError(null);
    if (!url || !internalRef.current) return;

    const video = internalRef.current;
    let isMounted = true;

    const playVideo = async () => {
      try {
        if (video.paused) {
          const promise = video.play();
          playPromiseRef.current = promise;
          await promise;
          if (isMounted) setIsPlaying(true);
        }
      } catch (e: any) {
        if (e.name === 'AbortError') {
          // Expected when switching channels quickly
          return;
        }
        if (isMounted) {
          console.error("Auto-play prevented", e);
          setError("Playback blocked. Please click the play button.");
          setIsPlaying(false);
        }
      } finally {
        playPromiseRef.current = null;
      }
    };

    const onLoadedMetadata = () => {
      if (isMounted) playVideo();
    };
    const onVideoError = () => {
      if (!isMounted) return;
      const videoErr = video.error;
      let message = "Failed to load video. This channel might be offline.";
      if (videoErr) {
        switch (videoErr.code) {
          case 1: message = "Video playback aborted."; break;
          case 2: message = "Network error while loading video. Check your connection."; break;
          case 3: message = "Video decoding failed. The format might not be supported by your browser."; break;
          case 4: message = "Video source not supported or channel is offline."; break;
        }
      }
      setError(message);
    };

    if (Hls.isSupported()) {
      if (hlsRef.current) {
        hlsRef.current.destroy();
      }
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        xhrSetup: (xhr, url) => {
          if (channel?.referrer) {
            const proxyUrl = `/api/proxy?url=${encodeURIComponent(url)}&referrer=${encodeURIComponent(channel.referrer)}`;
            xhr.open('GET', proxyUrl, true);
          }
        }
      });
      hlsRef.current = hls;
      hls.loadSource(url);
      hls.attachMedia(video);
      
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (isMounted) {
          playVideo();
          setLevels(hls.levels);
          const levels = hls.levels;
          if (levels.length > 0) {
            const current = levels[hls.currentLevel] || levels[0];
            setStats({
              resolution: `${current.width}x${current.height}`,
              bitrate: `${(current.bitrate / 1000000).toFixed(2)} Mbps`
            });
          }
        }
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_, data) => {
        const level = hls.levels[data.level];
        if (level) {
          setStats({
            resolution: `${level.width}x${level.height}`,
            bitrate: `${(level.bitrate / 1000000).toFixed(2)} Mbps`
          });
        }
      });

      hls.on(Hls.Events.ERROR, (event, data) => {
        if (!isMounted) return;
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              console.log("Network error, trying to recover...");
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              console.log("Media error, trying to recover...");
              hls.recoverMediaError();
              break;
            default:
              console.error("Fatal HLS error", data);
              let msg = "The stream is unavailable.";
              if (data.details === 'manifestLoadError') msg = "Failed to load stream manifest. The link might be broken or expired.";
              else if (data.details === 'manifestParsingError') msg = "Failed to parse stream manifest.";
              else if (data.details === 'levelLoadError') msg = "Failed to load stream data levels.";
              else if (data.details === 'fragLoadError') msg = "Failed to load video fragments.";
              
              setError(`Playback Error: ${msg}`);
              hls.destroy();
              break;
          }
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      let finalUrl = url;
      if (channel?.referrer) {
        finalUrl = `/api/proxy?url=${encodeURIComponent(url)}&referrer=${encodeURIComponent(channel.referrer)}`;
      }
      video.src = finalUrl;
      video.addEventListener('loadedmetadata', onLoadedMetadata);
      video.addEventListener('error', onVideoError);
    }

    // No seek handler needed
    video.addEventListener('play', () => setIsPlaying(true));
    video.addEventListener('pause', () => setIsPlaying(false));

    return () => {
      isMounted = false;
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      video.removeEventListener('loadedmetadata', onLoadedMetadata);
      video.removeEventListener('error', onVideoError);
    };
  }, [url, retryKey]);

  // AI Subtitles Logic removed

  const triggerFeedback = (type: 'play' | 'pause' | 'mute' | 'unmute') => {
    if (feedbackTimeout.current) clearTimeout(feedbackTimeout.current);
    setShowFeedback(type);
    feedbackTimeout.current = setTimeout(() => setShowFeedback(null), 500);
  };

  const togglePlay = async (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!internalRef.current) return;
    
    if (isPlaying) {
      if (playPromiseRef.current) {
        try { await playPromiseRef.current; } catch (e) {}
      }
      if (internalRef.current) {
        internalRef.current.pause();
        setIsPlaying(false);
        triggerFeedback('pause');
      }
    } else {
      try {
        if (internalRef.current) {
          const promise = internalRef.current.play();
          playPromiseRef.current = promise;
          await promise;
          setIsPlaying(true);
          triggerFeedback('play');
        }
      } catch (e: any) {
        if (e.name !== 'AbortError') console.error("Play failed", e);
      } finally {
        playPromiseRef.current = null;
      }
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (internalRef.current) {
      internalRef.current.volume = val;
      setIsMuted(val === 0);
    }
  };

  const toggleMute = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!internalRef.current) return;
    const newMute = !isMuted;
    setIsMuted(newMute);
    internalRef.current.muted = newMute;
    triggerFeedback(newMute ? 'mute' : 'unmute');
    if (!newMute && volume === 0) {
      setVolume(0.5);
      internalRef.current.volume = 0.5;
    }
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(console.error);
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(console.error);
      setIsFullscreen(false);
    }
  };

  const togglePiP = async () => {
    if (!internalRef.current) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (internalRef.current) {
        await internalRef.current.requestPictureInPicture();
      }
    } catch (e) {
      console.error("PiP failed", e);
    }
  };

  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeout.current) clearTimeout(controlsTimeout.current);
    controlsTimeout.current = setTimeout(() => {
      if (isPlaying && !showSettings) setShowControls(false);
    }, 3000);
  };

  const getAspectRatioClass = () => {
    switch (aspectRatio) {
      case 'fill': return 'object-cover';
      case '16/9': return 'aspect-video object-cover';
      case '4/3': return 'aspect-[4/3] object-cover';
      default: return 'object-contain';
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT') return;
      
      switch (e.code) {
        case 'Space':
          e.preventDefault();
          togglePlay();
          break;
        case 'KeyM':
          toggleMute();
          break;
        case 'KeyF':
          toggleFullscreen();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, isMuted, isFullscreen]);

  const filterStyle = {
    filter: `brightness(${filters.brightness}%) contrast(${filters.contrast}%) saturate(${filters.saturate}%) hue-rotate(${filters.hue}deg) sepia(${filters.sepia}%) blur(${filters.blur}px)`
  };

  return (
    <div 
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => isPlaying && !showSettings && setShowControls(false)}
      onClick={() => togglePlay()}
      onDoubleClick={toggleFullscreen}
      className={`relative w-full bg-black rounded-xl overflow-hidden shadow-2xl border border-zinc-800 group cursor-pointer transition-all duration-500 ${isFullscreen ? 'fixed inset-0 z-[100] rounded-none' : 'aspect-video'}`}
    >
      {url ? (
        <>
          <video 
            key={retryKey}
            ref={setRefs} 
            crossOrigin="anonymous" 
            className={`w-full h-full transition-all duration-300 ${getAspectRatioClass()}`}
            autoPlay 
            muted={isMuted}
            playsInline
            style={filterStyle}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onLoadStart={() => setIsVideoLoading(true)}
            onWaiting={() => setIsVideoLoading(true)}
            onCanPlay={() => setIsVideoLoading(false)}
          />

          {/* Action Feedback Overlay */}
          <AnimatePresence>
            {showFeedback && (
              <motion.div
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 1.5, opacity: 0 }}
                className="absolute inset-0 flex items-center justify-center z-40 pointer-events-none"
              >
                <div className="bg-black/40 backdrop-blur-md p-6 rounded-full border border-white/10">
                  {showFeedback === 'play' && <Play className="w-12 h-12 text-white fill-white" />}
                  {showFeedback === 'pause' && <Pause className="w-12 h-12 text-white fill-white" />}
                  {showFeedback === 'mute' && <VolumeX className="w-12 h-12 text-white" />}
                  {showFeedback === 'unmute' && <Volume2 className="w-12 h-12 text-white" />}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Advanced Video Loading Overlay */}
          <AnimatePresence>
            {isVideoLoading && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-md z-20"
              >
                <div className="relative flex flex-col items-center gap-6">
                  {/* Rotating Rings */}
                  <motion.div 
                    className="relative w-20 h-20"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  >
                    <div className="absolute inset-0 border-4 border-indigo-500/30 rounded-full" />
                    <div className="absolute inset-2 border-t-4 border-indigo-500 rounded-full" />
                  </motion.div>
                  
                  <div className="flex flex-col items-center gap-1">
                    <motion.span 
                      initial={{ opacity: 0.5 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 1, repeat: Infinity, repeatType: "reverse" }}
                      className="text-xs text-white font-bold uppercase tracking-[0.2em]"
                    >
                      Buffering
                    </motion.span>
                    <span className="text-[10px] text-zinc-400">Optimizing stream...</span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Subtitles Overlay removed */}
              
          {/* Controls Overlay */}
          <AnimatePresence>
            {showControls && (
              <motion.div 
                key="controls-overlay"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40 flex flex-col justify-between p-4 z-10"
              >
                {/* Top Bar */}
                <div className="flex justify-between items-start" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10">
                    <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                    <span className="text-xs font-medium text-white uppercase tracking-wider">Live</span>
                    {stats.resolution && (
                      <span className="text-[10px] text-zinc-400 border-l border-white/20 pl-2 ml-1">
                        {stats.resolution} • {stats.bitrate}
                      </span>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Popover.Root open={showInfo} onOpenChange={setShowInfo}>
                      <Popover.Trigger asChild>
                        <button 
                          className="p-2 bg-black/40 backdrop-blur-md rounded-full border border-white/10 text-white hover:bg-white/20 transition-colors"
                        >
                          <Info className="w-4 h-4" />
                        </button>
                      </Popover.Trigger>
                      <Popover.Portal>
                        <Popover.Content 
                          className="w-80 bg-black/95 backdrop-blur-xl border border-white/10 rounded-xl overflow-hidden shadow-2xl z-50"
                          sideOffset={10}
                          align="end"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {channel && (
                            <div className="flex flex-col">
                              {/* Tabs Header */}
                              <div className="flex border-b border-white/10 bg-white/5">
                                {[
                                  { id: 'overview', name: 'Overview', icon: Info },
                                  { id: 'technical', name: 'Technical', icon: Activity },
                                  { id: 'stream', name: 'Stream', icon: Link },
                                ].map((tab) => {
                                  const Icon = tab.icon;
                                  return (
                                    <button
                                      key={tab.id}
                                      onClick={() => setActiveInfoTab(tab.id as any)}
                                      className={`flex-1 flex items-center justify-center gap-2 py-3 text-xs font-medium transition-colors ${
                                        activeInfoTab === tab.id 
                                          ? 'text-indigo-400 bg-white/5 border-b-2 border-indigo-500' 
                                          : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/5'
                                      }`}
                                    >
                                      <Icon className="w-3.5 h-3.5" />
                                      {tab.name}
                                    </button>
                                  );
                                })}
                              </div>

                              {/* Tab Content */}
                              <div className="p-4 min-h-[120px]">
                                {activeInfoTab === 'overview' && (
                                  <motion.div 
                                    initial={{ opacity: 0, x: -10 }} 
                                    animate={{ opacity: 1, x: 0 }}
                                    className="space-y-3"
                                  >
                                    <div className="flex items-center gap-3">
                                      <ChannelLogo 
                                        logo={channel.logo}
                                        name={channel.name}
                                        className="w-12 h-12 rounded-lg bg-white/10 object-contain p-1"
                                        fallbackClassName="w-12 h-12 rounded-lg bg-white/10 flex items-center justify-center p-1"
                                        iconClassName="w-6 h-6 text-zinc-500"
                                      />
                                      <div>
                                        <h3 className="text-lg font-bold text-white leading-tight">{channel.name}</h3>
                                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 mt-1">
                                          {channel.group}
                                        </span>
                                      </div>
                                    </div>
                                  </motion.div>
                                )}

                                {activeInfoTab === 'technical' && (
                                  <motion.div 
                                    initial={{ opacity: 0, x: -10 }} 
                                    animate={{ opacity: 1, x: 0 }}
                                    className="grid grid-cols-2 gap-4"
                                  >
                                    <div className="space-y-1">
                                      <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">Resolution</span>
                                      <p className="text-sm text-zinc-200 font-mono">{stats.resolution || 'Detecting...'}</p>
                                    </div>
                                    <div className="space-y-1">
                                      <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">Bitrate</span>
                                      <p className="text-sm text-zinc-200 font-mono">{stats.bitrate || 'Calculating...'}</p>
                                    </div>
                                    <div className="space-y-1">
                                      <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">Buffer Health</span>
                                      <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden mt-1">
                                        <motion.div 
                                          className="h-full bg-emerald-500"
                                          initial={{ width: 0 }}
                                          animate={{ width: '85%' }}
                                        />
                                      </div>
                                    </div>
                                    <div className="space-y-1">
                                      <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">Latency</span>
                                      <p className="text-sm text-zinc-200 font-mono">Low Latency</p>
                                    </div>
                                  </motion.div>
                                )}

                                {activeInfoTab === 'stream' && (
                                  <motion.div 
                                    initial={{ opacity: 0, x: -10 }} 
                                    animate={{ opacity: 1, x: 0 }}
                                    className="space-y-3"
                                  >
                                    <div className="space-y-1">
                                      <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">Source URL</span>
                                      <div className="flex gap-2">
                                        <code className="flex-1 bg-black/40 border border-white/5 rounded px-2 py-1 text-[10px] text-zinc-400 break-all line-clamp-2">
                                          {channel.url}
                                        </code>
                                        <button 
                                          onClick={() => navigator.clipboard.writeText(channel.url)}
                                          className="p-2 bg-white/5 hover:bg-white/10 rounded transition-colors text-zinc-400 hover:text-white"
                                          title="Copy URL"
                                        >
                                          <Link className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </div>
                                    {channel.referrer && (
                                      <div className="space-y-1">
                                        <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">Referrer (Proxied)</span>
                                        <code className="block bg-black/40 border border-white/5 rounded px-2 py-1 text-[10px] text-zinc-400 break-all">
                                          {channel.referrer}
                                        </code>
                                      </div>
                                    )}
                                  </motion.div>
                                )}
                              </div>
                            </div>
                          )}
                          <Popover.Arrow className="fill-black/95" />
                        </Popover.Content>
                      </Popover.Portal>
                    </Popover.Root>
                    
                    <button 
                      onClick={() => setShowSettings(!showSettings)}
                      className="p-2 bg-black/40 backdrop-blur-md rounded-full border border-white/10 text-white hover:bg-white/20 transition-colors"
                    >
                      <Settings className={`w-4 h-4 ${showSettings ? 'animate-spin' : ''}`} />
                    </button>
                  </div>
                </div>

                {/* Center Play/Pause (Big) */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <motion.button
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="p-6 bg-indigo-500/20 backdrop-blur-xl rounded-full border border-indigo-500/30 text-white pointer-events-auto hover:scale-110 transition-transform"
                    onClick={(e) => {
                      e.stopPropagation();
                      togglePlay();
                    }}
                  >
                    {isPlaying ? <Pause className="w-8 h-8 fill-current" /> : <Play className="w-8 h-8 fill-current ml-1" />}
                  </motion.button>
                </div>

                {/* Bottom Bar */}
                <div className="space-y-4" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <button onClick={togglePlay} className="text-white hover:text-indigo-400 transition-colors">
                        {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                      </button>

                      <div className="flex items-center gap-2 group/volume">
                        <Tooltip.Provider delayDuration={300}>
                          <Tooltip.Root>
                            <Tooltip.Trigger asChild>
                              <button 
                                onClick={toggleMute} 
                                className="text-white hover:text-indigo-400 transition-colors p-1.5 rounded-lg hover:bg-white/10"
                              >
                                {isMuted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                              </button>
                            </Tooltip.Trigger>
                            <Tooltip.Portal>
                              <Tooltip.Content 
                                className="bg-zinc-800 text-white text-[10px] px-2 py-1 rounded shadow-lg border border-white/10"
                                sideOffset={5}
                              >
                                {isMuted ? 'Unmute' : 'Mute'}
                                <Tooltip.Arrow className="fill-zinc-800" />
                              </Tooltip.Content>
                            </Tooltip.Portal>
                          </Tooltip.Root>
                        </Tooltip.Provider>

                        <Slider.Root
                          className="relative flex items-center select-none touch-none w-0 group-hover/volume:w-24 transition-all duration-300 h-5"
                          value={[isMuted ? 0 : volume]}
                          max={1}
                          step={0.01}
                          onValueChange={([val]) => {
                            setVolume(val);
                            if (internalRef.current) {
                              internalRef.current.volume = val;
                              setIsMuted(val === 0);
                            }
                          }}
                        >
                          <Slider.Track className="bg-zinc-600 relative grow rounded-full h-[3px]">
                            <Slider.Range className="absolute bg-indigo-500 rounded-full h-full" />
                          </Slider.Track>
                          <Slider.Thumb
                            className="block w-3 h-3 bg-white shadow-lg rounded-full hover:scale-125 transition-transform focus:outline-none"
                            aria-label="Volume"
                          />
                        </Slider.Root>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <Tooltip.Provider delayDuration={300}>
                        <Tooltip.Root>
                          <Tooltip.Trigger asChild>
                            <button onClick={togglePiP} className="text-white hover:text-indigo-400 transition-colors p-1.5 rounded-lg hover:bg-white/10">
                              <PictureInPicture className="w-5 h-5" />
                            </button>
                          </Tooltip.Trigger>
                          <Tooltip.Portal>
                            <Tooltip.Content className="bg-zinc-800 text-white text-[10px] px-2 py-1 rounded shadow-lg border border-white/10" sideOffset={5}>
                              Picture in Picture
                              <Tooltip.Arrow className="fill-zinc-800" />
                            </Tooltip.Content>
                          </Tooltip.Portal>
                        </Tooltip.Root>

                        <Tooltip.Root>
                          <Tooltip.Trigger asChild>
                            <button onClick={toggleFullscreen} className="text-white hover:text-indigo-400 transition-colors p-1.5 rounded-lg hover:bg-white/10">
                              {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
                            </button>
                          </Tooltip.Trigger>
                          <Tooltip.Portal>
                            <Tooltip.Content className="bg-zinc-800 text-white text-[10px] px-2 py-1 rounded shadow-lg border border-white/10" sideOffset={5}>
                              {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                              <Tooltip.Arrow className="fill-zinc-800" />
                            </Tooltip.Content>
                          </Tooltip.Portal>
                        </Tooltip.Root>
                      </Tooltip.Provider>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Settings Panel */}
          <AnimatePresence>
            {showSettings && (
              <motion.div
                key="settings-panel"
                initial={{ x: 300, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: 300, opacity: 0 }}
                transition={{ duration: 0.001 }}
                onClick={(e) => e.stopPropagation()}
                className="absolute right-0 top-0 bottom-0 w-72 bg-zinc-900/95 backdrop-blur-xl border-l border-white/10 p-6 z-20 overflow-y-auto custom-scrollbar cursor-default"
              >
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                    <Settings className="w-4 h-4" />
                    Player Settings
                  </h3>
                  <button onClick={() => setShowSettings(false)} className="text-zinc-400 hover:text-white">
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-6">
                  {/* Aspect Ratio */}
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Aspect Ratio</label>
                    <div className="grid grid-cols-2 gap-2">
                      {['fit', 'fill', '16/9', '4/3'].map((ratio) => (
                        <button
                          key={ratio}
                          onClick={() => setAspectRatio(ratio as any)}
                          className={`px-3 py-2 rounded-lg text-xs transition-all border ${
                            aspectRatio === ratio 
                              ? 'bg-indigo-500 border-indigo-400 text-white' 
                              : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:border-zinc-500'
                          }`}
                        >
                          {ratio.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Video Quality */}
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Video Quality</label>
                    <DropdownMenu.Root>
                      <DropdownMenu.Trigger asChild>
                        <button className="w-full flex items-center justify-between bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white hover:border-zinc-500 transition-colors">
                          <span>{quality === 'auto' ? 'Auto' : levels[parseInt(quality)]?.height + 'p'}</span>
                          <LayoutGrid className="w-3.5 h-3.5 text-zinc-500" />
                        </button>
                      </DropdownMenu.Trigger>
                      <DropdownMenu.Portal>
                        <DropdownMenu.Content 
                          className="w-56 bg-zinc-900 border border-white/10 rounded-xl shadow-2xl p-1 z-50"
                          sideOffset={5}
                          align="end"
                        >
                          <DropdownMenu.Item 
                            className={`flex items-center px-3 py-2 text-xs rounded-lg cursor-pointer outline-none transition-colors ${quality === 'auto' ? 'bg-indigo-500 text-white' : 'text-zinc-400 hover:bg-white/5 hover:text-white'}`}
                            onClick={() => {
                              setQuality('auto');
                              if (hlsRef.current) hlsRef.current.currentLevel = -1;
                            }}
                          >
                            Auto
                          </DropdownMenu.Item>
                          {levels.map((level, index) => (
                            <DropdownMenu.Item 
                              key={index}
                              className={`flex items-center px-3 py-2 text-xs rounded-lg cursor-pointer outline-none transition-colors ${quality === index.toString() ? 'bg-indigo-500 text-white' : 'text-zinc-400 hover:bg-white/5 hover:text-white'}`}
                              onClick={() => {
                                setQuality(index.toString());
                                if (hlsRef.current) hlsRef.current.currentLevel = index;
                              }}
                            >
                              {level.height}p ({Math.round(level.bitrate / 1000)} kbps)
                            </DropdownMenu.Item>
                          ))}
                        </DropdownMenu.Content>
                      </DropdownMenu.Portal>
                    </DropdownMenu.Root>
                  </div>

                  {/* Subtitles removed */}

                  {/* Visual Filters */}
                  <div className="space-y-4">
                    <label className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Visual Adjustments</label>
                    
                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-xs text-zinc-400">
                        <span className="flex items-center gap-2"><Sun className="w-3 h-3" /> Brightness</span>
                        <span>{filters.brightness}%</span>
                      </div>
                      <input 
                        type="range" min="50" max="150" value={filters.brightness}
                        onChange={(e) => setFilters({...filters, brightness: parseInt(e.target.value)})}
                        className="w-full accent-indigo-500 h-1 bg-zinc-800 rounded-full appearance-none"
                      />
                    </div>

                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-xs text-zinc-400">
                        <span className="flex items-center gap-2"><Contrast className="w-3 h-3" /> Contrast</span>
                        <span>{filters.contrast}%</span>
                      </div>
                      <input 
                        type="range" min="50" max="150" value={filters.contrast}
                        onChange={(e) => setFilters({...filters, contrast: parseInt(e.target.value)})}
                        className="w-full accent-indigo-500 h-1 bg-zinc-800 rounded-full appearance-none"
                      />
                    </div>

                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-xs text-zinc-400">
                        <span className="flex items-center gap-2"><Sliders className="w-3 h-3" /> Saturation</span>
                        <span>{filters.saturate}%</span>
                      </div>
                      <input 
                        type="range" min="0" max="200" value={filters.saturate}
                        onChange={(e) => setFilters({...filters, saturate: parseInt(e.target.value)})}
                        className="w-full accent-indigo-500 h-1 bg-zinc-800 rounded-full appearance-none"
                      />
                    </div>

                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-xs text-zinc-400">
                        <span className="flex items-center gap-2"><Globe className="w-3 h-3" /> Hue Rotate</span>
                        <span>{filters.hue}°</span>
                      </div>
                      <input 
                        type="range" min="0" max="360" value={filters.hue}
                        onChange={(e) => setFilters({...filters, hue: parseInt(e.target.value)})}
                        className="w-full accent-indigo-500 h-1 bg-zinc-800 rounded-full appearance-none"
                      />
                    </div>

                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-xs text-zinc-400">
                        <span className="flex items-center gap-2"><Activity className="w-3 h-3" /> Sepia</span>
                        <span>{filters.sepia}%</span>
                      </div>
                      <input 
                        type="range" min="0" max="100" value={filters.sepia}
                        onChange={(e) => setFilters({...filters, sepia: parseInt(e.target.value)})}
                        className="w-full accent-indigo-500 h-1 bg-zinc-800 rounded-full appearance-none"
                      />
                    </div>

                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-xs text-zinc-400">
                        <span className="flex items-center gap-2"><Loader2 className="w-3 h-3" /> Blur</span>
                        <span>{filters.blur}px</span>
                      </div>
                      <input 
                        type="range" min="0" max="10" step="0.5" value={filters.blur}
                        onChange={(e) => setFilters({...filters, blur: parseFloat(e.target.value)})}
                        className="w-full accent-indigo-500 h-1 bg-zinc-800 rounded-full appearance-none"
                      />
                    </div>

                    <button 
                      onClick={() => setFilters({ brightness: 100, contrast: 100, saturate: 100, hue: 0, sepia: 0, blur: 0 })}
                      className="w-full py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[10px] uppercase tracking-wider rounded-lg transition-colors"
                    >
                      Reset Filters
                    </button>
                  </div>

                  {/* Stream Info */}
                  <div className="pt-4 border-t border-white/5 space-y-2">
                    <div className="flex justify-between text-[10px] text-zinc-500">
                      <span>Protocol</span>
                      <span className="text-zinc-300">HLS (m3u8)</span>
                    </div>
                    <div className="flex justify-between text-[10px] text-zinc-500">
                      <span>Resolution</span>
                      <span className="text-zinc-300">{stats.resolution || 'Auto'}</span>
                    </div>
                    <div className="flex justify-between text-[10px] text-zinc-500">
                      <span>Bitrate</span>
                      <span className="text-zinc-300">{stats.bitrate || 'Auto'}</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {error && (
            <div 
              className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 text-center p-8 z-30 backdrop-blur-sm"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-16 h-16 mb-6 bg-red-500/10 rounded-full flex items-center justify-center">
                <AlertCircle className="w-8 h-8 text-red-500" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Playback Issue</h3>
              <p className="text-zinc-400 text-sm max-w-md mb-8 leading-relaxed">
                {error}
              </p>
              <div className="flex flex-col sm:flex-row gap-3 w-full max-w-xs">
                <button 
                  onClick={() => {
                    setError(null);
                    setRetryKey(prev => prev + 1);
                  }}
                  className="flex-1 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20"
                >
                  <RefreshCw className="w-4 h-4" />
                  Try Again
                </button>
                <button 
                  onClick={() => window.location.reload()}
                  className="flex-1 px-6 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-xl font-bold text-sm transition-all"
                >
                  Reload App
                </button>
              </div>
              <p className="mt-8 text-xs text-zinc-500">
                If the problem persists, the channel might be temporarily down or the URL has changed.
              </p>
            </div>
          )}
        </>
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center text-zinc-500">
          <Tv className="w-16 h-16 mb-4 opacity-50" />
          <p>Select a channel to start watching</p>
        </div>
      )}
    </div>
  );
});

export default function App() {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [activeMode, setActiveMode] = useState('all');
  const [customUrl, setCustomUrl] = useState('');
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loading, setLoading] = useState(false);
  const [playlistError, setPlaylistError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChannel, setSelectedChannel] = useState<Channel | null>(null);
  const [favorites, setFavorites] = useState<string[]>(() => {
    const saved = localStorage.getItem('iptv_favorites');
    return saved ? JSON.parse(saved) : [];
  });
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());
  const [isGroupingEnabled, setIsGroupingEnabled] = useState(true);
  const [visibleChannelsCount, setVisibleChannelsCount] = useState(50);
  const observer = useRef<IntersectionObserver | null>(null);

  const filteredChannels = useMemo(() => {
    let base = [...channels];
    if (activeMode === 'favorites') {
      base = channels.filter(c => favorites.includes(c.url));
    }
    
    let result = base;
    if (searchQuery) {
      const lowerQuery = searchQuery.toLowerCase();
      result = base.filter(c => 
        c.name.toLowerCase().includes(lowerQuery) || 
        (c.group && c.group.toLowerCase().includes(lowerQuery))
      );
    }

    // Sort by group if grouping is enabled to ensure headers work correctly
    if (isGroupingEnabled) {
      return result.sort((a, b) => {
        const groupA = a.group || "Uncategorized";
        const groupB = b.group || "Uncategorized";
        return groupA.localeCompare(groupB);
      });
    }

    return result;
  }, [channels, searchQuery, activeMode, favorites, isGroupingEnabled]);

  const displayList = useMemo(() => {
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

  useEffect(() => {
    localStorage.setItem('iptv_favorites', JSON.stringify(favorites));
  }, [favorites]);

  const toggleFavorite = useCallback((url: string) => {
    setFavorites(prev => 
      prev.includes(url) 
        ? prev.filter(u => u !== url) 
        : [...prev, url]
    );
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

  const lastChannelRef = useCallback((node: HTMLButtonElement | HTMLDivElement | null) => {
    if (loading) return;
    if (observer.current) observer.current.disconnect();
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && visibleChannelsCount < displayList.length) {
        setVisibleChannelsCount(prev => prev + 50);
      }
    });
    if (node) observer.current.observe(node);
  }, [loading, visibleChannelsCount, displayList.length]);

  useEffect(() => {
    setVisibleChannelsCount(50);
  }, [searchQuery, activeMode]);


  useEffect(() => {
    const fetchPlaylist = async (retryCount = 0) => {
      setLoading(true);
      setPlaylistError(null);
      try {
        let urlToFetch = '';
        if (activeMode === 'favorites') {
          setChannels([]); // Favorites are handled by filteredChannels useMemo
          setLoading(false);
          return;
        }
        
        if (activeMode === 'news') {
          const newsChannels = parseM3U(NEWS_M3U);
          setChannels(newsChannels);
          setLoading(false);
          return;
        }

        if (activeMode === 'custom') {
          if (!customUrl) {
            setChannels([]);
            setLoading(false);
            return;
          }
          urlToFetch = customUrl;
        } else {
          urlToFetch = PLAYLISTS.find(p => p.id === activeMode)?.url || PLAYLISTS[0].url;
        }
        
        if (!urlToFetch) {
          setLoading(false);
          return;
        }

        const cacheKey = `channels_${activeMode}`;
        const cachedData: any = await getCache(cacheKey);
        if (cachedData) {
          const { channels, timestamp, partial } = cachedData;
          if (Date.now() - timestamp < 3600000) { // 1 hour cache
            console.log(`Using cached channels for ${activeMode}${partial ? ' (Partial Subset)' : ''}`);
            setChannels(channels);
            setLoading(false);
            return;
          }
        }

        const response = await fetch(urlToFetch);
        if (!response.ok) throw new Error(`Failed to fetch playlist (Status: ${response.status})`);
        const text = await response.text();
        
        let parsed = parseM3U(text);
        
        // Inject custom news channels into the 'all' category to ensure they are always present
        if (activeMode === 'all') {
          const newsChannels = parseM3U(NEWS_M3U);
          const newsUrls = new Set(newsChannels.map(n => n.url));
          parsed = [...newsChannels, ...parsed.filter(c => !newsUrls.has(c.url))];
        }

        if (parsed.length === 0 && activeMode !== 'custom') {
          throw new Error("No channels found in playlist.");
        }
        setChannels(parsed);
        
        // Cache channels to IndexedDB (no 5MB limit like localStorage)
        await setCache(cacheKey, { channels: parsed, timestamp: Date.now() });
        setLoading(false);

      } catch (err) {
        console.error(err);
        if (retryCount < 2) {
          console.log(`Retrying playlist fetch (${retryCount + 1}/2)...`);
          setTimeout(() => fetchPlaylist(retryCount + 1), 2000);
        } else {
          setPlaylistError(err instanceof Error ? err.message : "Failed to load playlist. Please check your connection.");
          setLoading(false);
        }
      }
    };

    const debounce = setTimeout(() => {
      fetchPlaylist();
    }, 100);

    return () => clearTimeout(debounce);
  }, [activeMode, customUrl]);



  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col md:flex-row font-sans">
      {/* Sidebar */}
      <div className="w-full md:w-80 bg-zinc-900 border-r border-zinc-800 flex flex-col h-screen shrink-0">
        <div className="p-4 border-b border-zinc-800">
          <h1 className="text-xl font-bold flex items-center gap-2 text-indigo-400">
            <Tv className="w-6 h-6" />
            IPTV Global
          </h1>
        </div>

        {/* Modes Tab */}
        <div className="p-4 border-b border-zinc-800">
          <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">Playlist Modes</h2>
          <div className="space-y-1">
            {PLAYLISTS.map(mode => {
              const Icon = mode.icon;
              return (
                <button
                  key={mode.id}
                  onClick={() => setActiveMode(mode.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                    activeMode === mode.id 
                      ? 'bg-indigo-500/10 text-indigo-400' 
                      : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="flex-1 text-left">{mode.name}</span>
                  {mode.id === 'favorites' && favorites.length > 0 && (
                    <span className="text-[10px] bg-indigo-500/20 text-indigo-400 px-1.5 py-0.5 rounded-full font-bold">
                      {favorites.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          
          {activeMode === 'custom' && (
            <div className="mt-3">
              <input
                type="text"
                placeholder="https://.../raw/playlist.m3u"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>
          )}
        </div>

        {/* Channel Search */}
        <div className="p-4 border-b border-zinc-800 flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              placeholder="Search channels..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>
          <button 
            onClick={() => {
              if (confirm('Clear all cached playlists?')) {
                Object.keys(localStorage).forEach(key => {
                  if (key.startsWith('channels_')) localStorage.removeItem(key);
                });
                window.location.reload();
              }
            }}
            className="p-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-400 hover:text-red-400 hover:border-red-900/50 transition-colors flex items-center justify-center shrink-0"
            title="Clear Cache"
          >
            <AlertCircle className="w-4 h-4" />
          </button>
          <button 
            onClick={() => {
              const randomChannel = filteredChannels[Math.floor(Math.random() * filteredChannels.length)];
              setSelectedChannel(randomChannel);
            }}
            className="p-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-400 hover:text-zinc-200 hover:border-zinc-700 transition-colors flex items-center justify-center shrink-0"
            title="Random Channel"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button 
            onClick={() => setIsGroupingEnabled(g => !g)}
            className={`p-2 border rounded-lg transition-colors flex items-center justify-center shrink-0 ${
              isGroupingEnabled 
                ? 'bg-indigo-500/10 border-indigo-500/50 text-indigo-400' 
                : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
            }`}
            title="Toggle Grouping"
          >
            <Folders className="w-4 h-4" />
          </button>
          <button 
            onClick={() => setViewMode(v => v === 'grid' ? 'list' : 'grid')}
            className="p-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-400 hover:text-zinc-200 hover:border-zinc-700 transition-colors flex items-center justify-center shrink-0"
            title="Toggle View"
          >
            {viewMode === 'grid' ? <List className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />}
          </button>
        </div>

        {/* Channel List */}
        <div className={`flex-1 overflow-y-auto p-2 custom-scrollbar ${viewMode === 'grid' ? 'grid grid-cols-2 gap-2 content-start' : 'space-y-1'}`}>
          {loading ? (
            <div className="col-span-full flex flex-col items-center justify-center h-32 text-zinc-500">
              <Loader2 className="w-6 h-6 animate-spin mb-2" />
              <span className="text-sm">Loading playlist...</span>
            </div>
          ) : playlistError ? (
            <div className="col-span-full p-4 text-center">
              <div className="text-red-400 text-sm mb-3">{playlistError}</div>
              <button 
                onClick={() => setActiveMode(prev => prev)} // Trigger re-fetch
                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-xs transition-colors"
              >
                Retry Loading
              </button>
            </div>
          ) : displayList.length > 0 ? (
            displayList.slice(0, visibleChannelsCount).map((item, idx) => {
              if ('isHeader' in item) {
                const isCollapsed = collapsedGroups.has(item.name);
                return (
                  <div 
                    key={`group-${item.name}`}
                    className="col-span-full sticky top-0 z-20 bg-zinc-900/95 backdrop-blur-sm py-2 px-1 mb-1 border-b border-zinc-800/50 flex items-center justify-between group cursor-pointer"
                    onClick={() => toggleGroup(item.name)}
                    ref={idx === visibleChannelsCount - 1 ? lastChannelRef : undefined}
                  >
                    <div className="flex items-center gap-2">
                      <div className={`transition-transform duration-200 ${isCollapsed ? '-rotate-90' : ''}`}>
                        <ChevronDown className="w-3.5 h-3.5 text-indigo-400" />
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 group-hover:text-zinc-200 transition-colors">
                        {item.name}
                      </span>
                    </div>
                    <span className="text-[9px] bg-zinc-800 text-zinc-500 px-1.5 py-0.5 rounded-full font-mono">
                      {item.count}
                    </span>
                  </div>
                );
              }

              return (
                <ChannelItem
                  key={`${item.url}-${idx}`}
                  channel={item}
                  isSelected={selectedChannel?.url === item.url}
                  isFavorite={favorites.includes(item.url)}
                  viewMode={viewMode}
                  onClick={() => setSelectedChannel(item)}
                  onToggleFavorite={(e) => {
                    e.stopPropagation();
                    toggleFavorite(item.url);
                  }}
                  innerRef={idx === visibleChannelsCount - 1 ? lastChannelRef : undefined}
                />
              );
            })
          ) : (
            <div className="col-span-full text-center p-4 text-sm text-zinc-500">
              No channels found.
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden bg-zinc-950">
        {/* Header */}
        <div className="h-16 border-b border-zinc-800 flex items-center px-6 shrink-0">
          <h2 className="text-lg font-medium truncate">
            {selectedChannel ? selectedChannel.name : 'Select a channel'}
          </h2>
        </div>

        {/* Video Area */}
        <div className="p-6 flex-1 overflow-y-auto custom-scrollbar">
          <div className="max-w-5xl mx-auto space-y-6">
            <VideoPlayer key={selectedChannel?.url} channel={selectedChannel} />
          </div>
        </div>
      </div>
    </div>
  );
}

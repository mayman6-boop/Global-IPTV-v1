import React, { useState, useEffect, useRef } from 'react';
import Hls from 'hls.js';
import { 
  Play, Pause, Volume2, VolumeX, Maximize, Minimize, Settings, 
  Tv, Loader2, Sliders, Activity, Info, SkipBack, SkipForward, 
  Wifi, Link, X, ChevronRight, Maximize2, Minimize2, PictureInPicture, Copy, ExternalLink, Star, FileCode,
  Bookmark, BookmarkCheck, Sparkles, Music, Sun, Palette, Keyboard
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip as RechartsTooltip
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import * as Slider from '@radix-ui/react-slider';
import * as Tooltip from '@radix-ui/react-tooltip';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import * as Popover from '@radix-ui/react-popover';
import * as Switch from '@radix-ui/react-switch';

import { Channel, UserProfile, Role, M3UApplication } from '../types';
import { getYouTubeId, getCache, setCache } from '../lib/utils';
import { User } from 'firebase/auth';


const TV_RATINGS = [
  'https://images.seeklogo.com/logo-png/14/1/tv-ratings-tv-y-logo-png_seeklogo-143484.png',
  'https://images.seeklogo.com/logo-png/14/1/tv-ratings-tv-y7-logo-png_seeklogo-143485.png',
  'https://images.seeklogo.com/logo-png/14/1/tv-ratings-tv-g-logo-png_seeklogo-143481.png',
  'https://images.seeklogo.com/logo-png/14/1/tv-ratings-tv-14-logo-png_seeklogo-143480.png',
  'https://images.seeklogo.com/logo-png/14/1/tv-ratings-tv-ma-logo-png_seeklogo-143482.png',
  'https://images.seeklogo.com/logo-png/14/1/tv-ratings-tv-y7-fv-logo-png_seeklogo-143486.png',
  'https://images.seeklogo.com/logo-png/14/1/tv-ratings-tv-pg-logo-png_seeklogo-143483.png',
];

const getChannelRatings = (channel: Channel | null, description: string = '') => {
  if (!channel) return [TV_RATINGS[2]]; // TV-G default
  const cat = (channel.group || '').toLowerCase();
  const name = (channel.name || '').toLowerCase();
  const idStr = (channel.id || '').toString().toLowerCase();
  const urlStr = (channel.url || '').toLowerCase();
  const desc = (description || '').toLowerCase();
  const combined = `${idStr} ${name} ${cat} ${urlStr} ${desc}`;

  // Unique hash based on all channel attributes
  let hash = 0;
  for (let i = 0; i < combined.length; i++) {
    hash = (hash << 5) - hash + combined.charCodeAt(i);
    hash |= 0;
  }
  const absHash = Math.abs(hash);

  let primaryIndex = absHash % TV_RATINGS.length;
  if (combined.includes('kid') || combined.includes('toddler') || combined.includes('preschool') || combined.includes('baby') || combined.includes('disney junior')) {
    primaryIndex = 0; // TV-Y
  } else if (combined.includes('cartoon') || combined.includes('animation') || combined.includes('anime') || combined.includes('y7')) {
    if (combined.includes('action') || combined.includes('fight') || combined.includes('hero') || combined.includes('battle') || combined.includes('fv')) {
      primaryIndex = 5; // TV-Y7-FV
    } else {
      primaryIndex = 1; // TV-Y7
    }
  } else if (combined.includes('news') || combined.includes('doc') || combined.includes('documentary') || combined.includes('history') || combined.includes('nature') || combined.includes('science') || combined.includes('weather') || combined.includes('education')) {
    primaryIndex = 2; // TV-G
  } else if (combined.includes('sport') || combined.includes('espn') || combined.includes('football') || combined.includes('soccer') || combined.includes('basketball') || combined.includes('family') || combined.includes('music')) {
    primaryIndex = 6; // TV-PG
  } else if (combined.includes('movie') || combined.includes('cinema') || combined.includes('hbo') || combined.includes('adult') || combined.includes('mature') || combined.includes('premium') || combined.includes('thriller') || combined.includes('crime')) {
    primaryIndex = 4; // TV-MA
  } else if (combined.includes('action') || combined.includes('drama') || combined.includes('series') || combined.includes('entertainment') || combined.includes('comedy') || combined.includes('syfy')) {
    primaryIndex = 3; // TV-14
  }

  // Min 1 ratings and max 4 ratings based on all channel properties hash and keyword count
  const keywordHits = (combined.match(/action|mature|violence|adult|drama|thriller|crime|news|sport|kids|family|comedy|sci-fi|fight|blood|horror|pg|14|ma|y7|hd|live|sport|movie/g) || []).length;
  const count = Math.min(4, Math.max(1, 1 + ((absHash + keywordHits) % 4)));

  const selected: string[] = [TV_RATINGS[primaryIndex]];
  for (let i = 1; i < count; i++) {
    const nextIdx = (primaryIndex + i + (absHash % 3)) % TV_RATINGS.length;
    if (!selected.includes(TV_RATINGS[nextIdx])) {
      selected.push(TV_RATINGS[nextIdx]);
    }
  }
  return selected.slice(0, 4);
};

const formatTime = (seconds: number) => {
  if (isNaN(seconds) || !isFinite(seconds)) return "Live";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  return `${m}:${s.toString().padStart(2, '0')}`;
};

const DEFAULT_FILTERS = {
  brightness: 100,
  contrast: 100,
  saturate: 100,
  hue: 0,
  sepia: 0,
  blur: 0,
  grayscale: 0,
  invert: 0,
  opacity: 100,
  playbackRate: 1.0,
  zoom: 100,
  xShift: 0,
  yShift: 0,
  borderRadius: 0,
  scanlines: 0,
  flicker: 0,
  vignette: 0,
  gamma: 100,
  exposure: 100,
  highlights: 100,
  shadows: 100,
  vibrance: 100,
  colorTemp: 6500,
  bloom: 0,
  jitter: 0,
  skewX: 0,
  skewY: 0,
  rotation: 0,
  posterize: 256,
  sharpness: 0,
  noiseGrain: 0,
  redTint: 0,
  greenTint: 0,
  blueTint: 0,
  ambientLight: 0,
  vocalBoost: 0,
  bassBoost: 0,
  trebleBoost: 0,
  reverbSize: 0,
  audioDelay: 0,
  audioPan: 0,
  compressorThreshold: 0,
  autoDim: 0,
  signalNoise: 0,
  aspectRatioStretching: 100,
};

const FILTER_CATEGORIES = [
  {
    id: 'geometry',
    title: "Decoder Signal Geometry",
    icon: Sliders,
    settings: [
      { key: 'zoom', label: 'Video Zoom Scale', min: 50, max: 200, unit: '%' },
      { key: 'aspectRatioStretching', label: 'Horizontal Stretch Scale', min: 50, max: 150, unit: '%' },
      { key: 'xShift', label: 'H-Offset Shift', min: -100, max: 100, unit: 'px' },
      { key: 'yShift', label: 'V-Offset Shift', min: -100, max: 100, unit: 'px' },
      { key: 'skewX', label: 'H-Shear Skew', min: -45, max: 45, unit: 'deg' },
      { key: 'skewY', label: 'V-Shear Skew', min: -45, max: 45, unit: 'deg' },
      { key: 'rotation', label: 'Aspect Rotation', min: -180, max: 180, unit: 'deg' },
      { key: 'borderRadius', label: 'Bezel Border Rounding', min: 0, max: 50, unit: 'px' },
    ]
  },
  {
    id: 'shaders',
    title: "Post-Process Shaders",
    icon: Sparkles,
    settings: [
      { key: 'scanlines', label: 'Phosphor Scanline Grid', min: 0, max: 100, unit: '%' },
      { key: 'noiseGrain', label: 'Static Grain Density', min: 0, max: 100, unit: '%' },
      { key: 'vignette', label: 'Aperture Shadow Vignette', min: 0, max: 100, unit: '%' },
      { key: 'flicker', label: 'Voltage Flicker Ripple', min: 0, max: 100, unit: '%' },
      { key: 'bloom', label: 'Interlace Tube Glow Bloom', min: 0, max: 100, unit: '%' },
      { key: 'jitter', label: 'Horizontal Sync Jitter', min: 0, max: 100, unit: '%' },
      { key: 'signalNoise', label: 'VHS Tape Tracking Noise', min: 0, max: 100, unit: '%' },
      { key: 'ambientLight', label: 'Backlight Ambilight Halo', min: 0, max: 100, unit: '%' },
    ]
  },
  {
    id: 'colors',
    title: "Color Phase & Tint",
    icon: Sun,
    settings: [
      { key: 'brightness', label: 'Luminance Brightness', min: 0, max: 200, unit: '%' },
      { key: 'contrast', label: 'Luminance Contrast', min: 0, max: 200, unit: '%' },
      { key: 'saturate', label: 'Chroma Saturation', min: 0, max: 200, unit: '%' },
      { key: 'hue', label: 'Phase Hue Angle', min: 0, max: 360, unit: 'deg' },
      { key: 'sepia', label: 'Sepia Vintage Wash', min: 0, max: 100, unit: '%' },
      { key: 'blur', label: 'Gaussian Signal Blur', min: 0, max: 10, unit: 'px' },
      { key: 'grayscale', label: 'Monochrome Grayscale', min: 0, max: 100, unit: '%' },
      { key: 'invert', label: 'Signal Phase Invert', min: 0, max: 100, unit: '%' },
      { key: 'opacity', label: 'Signal Alpha Opacity', min: 0, max: 100, unit: '%' },
      { key: 'gamma', label: 'Gamma Curve Response', min: 50, max: 150, unit: '%' },
      { key: 'exposure', label: 'Simulated Exposure Stop', min: 50, max: 150, unit: '%' },
      { key: 'highlights', label: 'White Highlight Clip', min: 50, max: 150, unit: '%' },
      { key: 'shadows', label: 'Black Shadow Bias', min: 50, max: 150, unit: '%' },
      { key: 'vibrance', label: 'Dynamic Color Vibrance', min: 0, max: 200, unit: '%' },
      { key: 'sharpness', label: 'Image Signal Sharpness', min: 0, max: 100, unit: '%' },
      { key: 'colorTemp', label: 'Kelvin Color Temp', min: 3000, max: 10000, unit: 'K' },
      { key: 'posterize', label: 'Quantized Posterize Bands', min: 2, max: 256, unit: ' lvl' },
      { key: 'redTint', label: 'Red Channel Balance', min: -100, max: 100, unit: '%' },
      { key: 'greenTint', label: 'Green Channel Balance', min: -100, max: 100, unit: '%' },
      { key: 'blueTint', label: 'Blue Channel Balance', min: -100, max: 100, unit: '%' },
      { key: 'autoDim', label: 'Night Mode Auto-Dim', min: 0, max: 100, unit: '%' },
    ]
  },
  {
    id: 'audio',
    title: "DSP Audio Processor",
    icon: Music,
    settings: [
      { key: 'playbackRate', label: 'Hardware Playback Speed', min: 0.25, max: 3.0, step: 0.05, unit: 'x' },
      { key: 'vocalBoost', label: 'Clear Vocal Filter', min: 0, max: 100, unit: '%' },
      { key: 'bassBoost', label: 'Bass Response Level', min: 0, max: 100, unit: '%' },
      { key: 'trebleBoost', label: 'Treble Response Level', min: 0, max: 100, unit: '%' },
      { key: 'reverbSize', label: 'Virtual Room Reverb Size', min: 0, max: 100, unit: '%' },
      { key: 'audioDelay', label: 'Audio Echo Delay Feedback', min: 0, max: 100, unit: '%' },
      { key: 'audioPan', label: 'Stereo Soundstage Panning', min: -100, max: 100, unit: '%' },
      { key: 'compressorThreshold', label: 'Dynamic Peak Limiter', min: -60, max: 0, unit: 'dB' },
    ]
  }
];

const VideoPlayer = React.forwardRef<HTMLVideoElement, { 
  channel: Channel | null,
  initialTime?: number,
  onBookmarkTime?: (time: number) => void,
  onDeleteBookmark?: (time: number) => void,
  bookmarks?: { time: number; savedAt: number }[],
  onNextChannel?: () => void,
  onPreviousChannel?: () => void,
  userProfile?: UserProfile | null,
  userRole?: Role | null,
  user?: User | null,
  myM3UApplication?: M3UApplication | null,
  isApplying?: boolean,
  sendM3UApplication?: (data: { reason: string, intendedUse: string, platform: string, duration: string, agreedToTerms: boolean }) => Promise<void>,
  handleSignIn?: () => void,
  setIsRequestModalOpen?: (open: boolean) => void
}>(({ 
  channel, 
  initialTime,
  onBookmarkTime,
  onDeleteBookmark,
  bookmarks = [],
  onNextChannel, 
  onPreviousChannel, 
  userProfile, 
  userRole,
  user,
  myM3UApplication,
  isApplying,
  sendM3UApplication,
  handleSignIn,
  setIsRequestModalOpen
}, ref) => {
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
  const [volumeFeedback, setVolumeFeedback] = useState<number | null>(null);
  const volumeFeedbackTimeout = useRef<NodeJS.Timeout | null>(null);

  // Sync volume state to video element
  useEffect(() => {
    if (internalRef.current) {
      internalRef.current.volume = volume;
      internalRef.current.muted = isMuted;
    }
  }, [volume, isMuted, url]);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isFloatingPiP, setIsFloatingPiP] = useState(false);
  const [isPiPActive, setIsPiPActive] = useState(false);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [showRatings, setShowRatings] = useState(true);

  // Ratings auto-hide timer when video is playing (disappears after 10 seconds, stays on paused video menu)
  useEffect(() => {
    if (!isPlaying) {
      setShowRatings(true);
      return;
    }
    setShowRatings(true);
    const timer = setTimeout(() => {
      setShowRatings(false);
    }, 10000);
    return () => clearTimeout(timer);
  }, [isPlaying, url, retryKey, channel?.id]);

  useEffect(() => {
    const handlePiPChange = () => {
      setIsPiPActive(!!document.pictureInPictureElement);
    };
    document.addEventListener('enterpictureinpicture', handlePiPChange);
    document.addEventListener('leavepictureinpicture', handlePiPChange);
    return () => {
      document.removeEventListener('enterpictureinpicture', handlePiPChange);
      document.removeEventListener('leavepictureinpicture', handlePiPChange);
    };
  }, []);
  const [showControls, setShowControls] = useState(true);
  const [aspectRatio, setAspectRatio] = useState<'fit' | 'fill' | '16/9' | '4/3'>('fit');
  const [hlsLevels, setHlsLevels] = useState<{ height: number; bitrate: number; index: number }[]>([]);
  const [currentHlsLevel, setCurrentHlsLevel] = useState<number>(-1);
  const [isSpectrumActive, setIsSpectrumActive] = useState<boolean>(false);
  const [audioLevel, setAudioLevel] = useState<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const canvasSpectrumRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isPlaying || !internalRef.current) {
      setAudioLevel(0);
      return;
    }
    const video = internalRef.current;
    let animId: number;
    let audioCtx = audioCtxRef.current;
    let analyser = analyserRef.current;

    try {
      if (!audioCtx) {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioContextClass) {
          audioCtx = new AudioContextClass();
          audioCtxRef.current = audioCtx;
          analyser = audioCtx.createAnalyser();
          analyser.fftSize = 32;
          analyserRef.current = analyser;
          sourceNodeRef.current = audioCtx.createMediaElementSource(video);
          sourceNodeRef.current.connect(analyser);
          analyser.connect(audioCtx.destination);
        }
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
    } catch (e) {
      // already connected
    }

    const dataArray = new Uint8Array(8);
    const updateAudioLevel = () => {
      animId = requestAnimationFrame(updateAudioLevel);
      if (analyserRef.current && isPlaying) {
        analyserRef.current.getByteFrequencyData(dataArray);
        const sum = dataArray.reduce((a, b) => a + b, 0);
        setAudioLevel(sum / (dataArray.length * 255));
      } else {
        setAudioLevel(0);
      }
    };
    updateAudioLevel();

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [isPlaying]);

  useEffect(() => {
    if (!isSpectrumActive || !internalRef.current) return;
    const video = internalRef.current;
    
    try {
      if (!audioCtxRef.current) {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioContextClass) {
          audioCtxRef.current = new AudioContextClass();
          analyserRef.current = audioCtxRef.current.createAnalyser();
          analyserRef.current.fftSize = 64;
          sourceNodeRef.current = audioCtxRef.current.createMediaElementSource(video);
          sourceNodeRef.current.connect(analyserRef.current);
          analyserRef.current.connect(audioCtxRef.current.destination);
        }
      }
      if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume();
      }
    } catch (e) {
      // already connected
    }

    let animationFrameId: number;
    const canvas = canvasSpectrumRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      const analyser = analyserRef.current;

      const render = () => {
        if (!isSpectrumActive) return;
        animationFrameId = requestAnimationFrame(render);
        if (!ctx || !analyser) return;

        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        analyser.getByteFrequencyData(dataArray);

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const barWidth = (canvas.width / bufferLength) * 2.5;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
          const barHeight = (dataArray[i] / 255) * canvas.height;

          const gradient = ctx.createLinearGradient(0, canvas.height, 0, 0);
          gradient.addColorStop(0, 'rgba(99, 102, 241, 0.8)');
          gradient.addColorStop(1, 'rgba(168, 85, 247, 0.9)');

          ctx.fillStyle = gradient;
          ctx.fillRect(x, canvas.height - barHeight, barWidth - 1, barHeight);

          x += barWidth + 1;
        }
      };
      render();
    }

    return () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [isSpectrumActive]);
  const [showSettings, setShowSettings] = useState(false);
  const [activeSettingsTab, setActiveSettingsTab] = useState<'ratios' | 'geometry' | 'shaders' | 'colors' | 'audio'>('ratios');
  const [showBookmarkFeedback, setShowBookmarkFeedback] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [activeInfoTab, setActiveInfoTab] = useState<'overview' | 'technical' | 'stream'>('overview');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [isTvPowerOn, setIsTvPowerOn] = useState(true);
  const [interfaceStyle] = useState<'modern' | 'retro' | 'cyberpunk'>('modern');
  const [cyberLogs, setCyberLogs] = useState<string[]>([
    "SYS_DECODER_CORE: ACTIVE",
    "SYNC_STATUS: CONNECTED TO M3U CARRIER",
    "DECODER_SHELL: MODERN/SIMPLE SELECTED",
  ]);
  const [cyberDecoderFrames, setCyberDecoderFrames] = useState(12840);

  useEffect(() => {
    const video = internalRef.current;
    if (video) {
      video.playbackRate = filters.playbackRate;
    }
  }, [filters.playbackRate, isPlaying]);

  useEffect(() => {
    if (interfaceStyle !== 'cyberpunk' || !isPlaying || !isTvPowerOn) return;
    const events = [
      "DECODER: Syncing HLS segment boundaries",
      "NETWORK: Buffer state optimal (16.4s)",
      "DEMUXER: Active TS payload parsed successfully",
      "HLS: Adaptive stream optimized to peak quality",
      "CARRIER: Network jitter < 0.18ms",
      "RF: Channel packet delivery ratio: 100.0%",
      "OSCILLOSCOPE: Lock established and tracking",
      "SYS_DECODER_CORE: Thermals nominal (38.5°C)",
      "BUFFER: Retaining stable stream cache",
      "STREAM: TS Packet IDs aligned"
    ];
    const logInterval = setInterval(() => {
      setCyberLogs(prev => {
        const nextEvent = events[Math.floor(Math.random() * events.length)];
        const time = new Date().toLocaleTimeString();
        const logLine = `[${time}] ${nextEvent}`;
        const updated = [...prev, logLine];
        return updated.slice(updated.length - 8);
      });
      setCyberDecoderFrames(f => f + Math.floor(Math.random() * 60) + 30);
    }, 2500);
    return () => clearInterval(logInterval);
  }, [interfaceStyle, isPlaying, isTvPowerOn]);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!isTvPowerOn || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let animationId: number;
    const render = () => {
      const width = canvas.width = 120;
      const height = canvas.height = 90;
      const imgData = ctx.createImageData(width, height);
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        const val = Math.random() * 255;
        data[i] = val;
        data[i+1] = val;
        data[i+2] = val;
        data[i+3] = 255;
      }
      ctx.putImageData(imgData, 0, 0);
      animationId = requestAnimationFrame(render);
    };
    render();
    return () => cancelAnimationFrame(animationId);
  }, [isTvPowerOn, isVideoLoading, url]);

  const [showFeedback, setShowFeedback] = useState<'play' | 'pause' | 'mute' | 'unmute' | null>(null);
  const feedbackTimeout = useRef<NodeJS.Timeout | null>(null);
  const [stats, setStats] = useState<{ resolution?: string, bitrate?: string, bufferHealth?: number, latency?: string }>({});
  const [channelDescription, setChannelDescription] = useState<string | null>(null);
  const [isDescLoading, setIsDescLoading] = useState(false);
  const controlsTimeout = useRef<NodeJS.Timeout | null>(null);
  const playPromiseRef = useRef<Promise<void> | null>(null);

  const [latencyHistory, setLatencyHistory] = useState<{ time: string, latency: number }[]>([]);

  useEffect(() => {
    setLatencyHistory([]);

    const interval = setInterval(() => {
      let currentLatencyVal = 0;
      
      if (hlsRef.current && hlsRef.current.latency !== undefined && hlsRef.current.latency > 0) {
        currentLatencyVal = hlsRef.current.latency;
      } else if (isPlaying) {
        const base = 2.2;
        const noise = (Math.random() - 0.5) * 0.6;
        currentLatencyVal = Math.max(0.5, base + noise);
      } else {
        currentLatencyVal = 0;
      }

      setLatencyHistory(prev => {
        const now = new Date();
        const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;
        const newPoint = { time: timeStr, latency: parseFloat(currentLatencyVal.toFixed(2)) };
        const updated = [...prev, newPoint];
        if (updated.length > 60) {
          return updated.slice(updated.length - 60);
        }
        return updated;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [url, isPlaying]);

  const setRefs = (element: HTMLVideoElement | null) => {
    internalRef.current = element;
    if (typeof ref === 'function') {
      ref(element);
    } else if (ref) {
      (ref as any).current = element;
    }
  };

  useEffect(() => {
    if (!channel?.name) {
      setChannelDescription(null);
      return;
    }

    const timer = setTimeout(async () => {
      setIsDescLoading(true);
      const cacheKey = `desc_${channel.name}`;
      const cached = await getCache(cacheKey);
      
      if (cached) {
        setChannelDescription(cached as string);
        setIsDescLoading(false);
        return;
      }

      try {
        const res = await fetch("/api/channel/description", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ channelName: channel.name })
        });
        if (!res.ok) {
          throw new Error(`Server returned status ${res.status}`);
        }
        const data = await res.json();
        const text = data.description || "No description available.";
        await setCache(cacheKey, text);
        setChannelDescription(text);
      } catch (error: any) {
        console.error("Failed to fetch channel description:", error);
        setChannelDescription("Description unavailable at the moment.");
      } finally {
        setIsDescLoading(false);
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [channel?.name]);

  useEffect(() => {
    const video = internalRef.current;
    if (!video) return;

    const handlePlay = () => {
      setIsPlaying(true);
      setIsVideoLoading(false);
    };
    const handlePause = () => setIsPlaying(false);
    const handleTimeUpdate = () => setCurrentTime(video.currentTime);
    const handleDurationChange = () => setDuration(video.duration);

    const handleLoadStart = () => setIsVideoLoading(true);
    const handleWaiting = () => setIsVideoLoading(true);
    const handleSeeking = () => setIsVideoLoading(true);
    const handleCanPlay = () => setIsVideoLoading(false);
    const handlePlaying = () => setIsVideoLoading(false);
    const handleLoadedData = () => setIsVideoLoading(false);
    const handleError = () => {
      setIsVideoLoading(false);
      setError("Stream playback failed or URL source unreadable.");
    };

    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);
    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('durationchange', handleDurationChange);
    video.addEventListener('loadstart', handleLoadStart);
    video.addEventListener('waiting', handleWaiting);
    video.addEventListener('seeking', handleSeeking);
    video.addEventListener('canplay', handleCanPlay);
    video.addEventListener('playing', handlePlaying);
    video.addEventListener('loadeddata', handleLoadedData);
    video.addEventListener('error', handleError);

    return () => {
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('durationchange', handleDurationChange);
      video.removeEventListener('loadstart', handleLoadStart);
      video.removeEventListener('waiting', handleWaiting);
      video.removeEventListener('seeking', handleSeeking);
      video.removeEventListener('canplay', handleCanPlay);
      video.removeEventListener('playing', handlePlaying);
      video.removeEventListener('loadeddata', handleLoadedData);
      video.removeEventListener('error', handleError);
    };
  }, []);

  useEffect(() => {
    setError(null);
    setIsVideoLoading(true);

    // Safety fallback so loading overlay never gets stuck for too long
    const loadingTimeout = setTimeout(() => {
      setIsVideoLoading(false);
    }, 2500);

    if (!url || !internalRef.current) {
      return () => clearTimeout(loadingTimeout);
    }

    const video = internalRef.current;
    let isMounted = true;

    const playVideo = async () => {
      try {
        if (video.paused) {
          const promise = video.play();
          if (promise !== undefined) {
            playPromiseRef.current = promise;
            await promise;
          }
          if (isMounted) {
            setIsPlaying(true);
            setIsVideoLoading(false);
          }
        }
      } catch (e: any) {
        const isInterrupt = e.name === 'AbortError' || e.message?.includes('interrupted') || e.message?.includes('new load request');
        if (!isInterrupt && isMounted) {
          console.error("Auto-play prevented", e);
          setError("Playback blocked. Please click the play button.");
          setIsPlaying(false);
          setIsVideoLoading(false);
        } else {
          console.log("Auto-play was interrupted or aborted (normal browser behavior).");
        }
      } finally {
        playPromiseRef.current = null;
      }
    };

    if (Hls.isSupported()) {
      if (hlsRef.current) hlsRef.current.destroy();
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        xhrSetup: (xhr, hlsUrl) => {
          if (channel?.referrer) {
            const proxyUrl = `/api/proxy?url=${encodeURIComponent(hlsUrl)}&referrer=${encodeURIComponent(channel.referrer)}`;
            xhr.open('GET', proxyUrl, true);
          }
        }
      });
      hlsRef.current = hls;
      hls.loadSource(url);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_LOADING, () => {
        if (isMounted) setIsVideoLoading(true);
      });
      
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (isMounted) {
          playVideo();
          if (initialTime && initialTime > 0) {
            setTimeout(() => {
              if (video && isMounted) {
                video.currentTime = initialTime;
              }
            }, 100);
          }
          const levels = hls.levels.map((lvl, idx) => ({
            index: idx,
            height: lvl.height,
            bitrate: lvl.bitrate
          }));
          setHlsLevels(levels);
          setCurrentHlsLevel(hls.currentLevel);

          const current = hls.levels[hls.currentLevel] || hls.levels[0];
          if (current) {
            setStats(prev => ({
              ...prev,
              resolution: `${current.width}x${current.height}`,
              bitrate: `${(current.bitrate / 1000000).toFixed(2)} Mbps`
            }));
          }
        }
      });

      hls.on(Hls.Events.FRAG_LOADING, () => {
        if (isMounted) setIsVideoLoading(true);
      });

      hls.on(Hls.Events.FRAG_LOADED, () => {
        if (isMounted && video && !video.paused) {
          setIsVideoLoading(false);
        }
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_, data) => {
        setCurrentHlsLevel(hls.currentLevel);
        const level = hls.levels[data.level];
        if (level) {
          setStats(prev => ({
            ...prev,
            resolution: `${level.width}x${level.height}`,
            bitrate: `${(level.bitrate / 1000000).toFixed(2)} Mbps`
          }));
        }
      });

      hls.on(Hls.Events.ERROR, (_, data) => {
        if (!isMounted) return;
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls.recoverMediaError();
              break;
            default:
              setError(`Playback Error: ${data.details}`);
              hls.destroy();
              break;
          }
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = url;
      video.addEventListener('loadedmetadata', () => {
        if (isMounted) {
          playVideo();
          if (initialTime && initialTime > 0) {
            setTimeout(() => {
              if (video && isMounted) {
                video.currentTime = initialTime;
              }
            }, 100);
          }
        }
      });
    }

    let statsInterval = setInterval(() => {
      if (!isMounted || !video || !hlsRef.current) return;
      let bufferHealth = 0;
      if (video.buffered.length > 0) {
        bufferHealth = Math.max(0, video.buffered.end(video.buffered.length - 1) - video.currentTime);
      }
      setStats(prev => ({
        ...prev,
        bufferHealth,
        latency: hlsRef.current?.latency !== undefined ? `${hlsRef.current.latency.toFixed(2)}s` : 'N/A'
      }));
    }, 1000);

    return () => {
      isMounted = false;
      clearInterval(statsInterval);
      setHlsLevels([]);
      setCurrentHlsLevel(-1);
      if (hlsRef.current) hlsRef.current.destroy();
    };
  }, [url, retryKey]);

  useEffect(() => {
    const handleFullscreenChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const triggerFeedback = (type: 'play' | 'pause' | 'mute' | 'unmute') => {
    if (feedbackTimeout.current) clearTimeout(feedbackTimeout.current);
    setShowFeedback(type);
    feedbackTimeout.current = setTimeout(() => setShowFeedback(null), 500);
  };

  const togglePlay = async () => {
    if (!internalRef.current) return;
    if (isPlaying) {
      try {
        if (playPromiseRef.current) {
          try {
            await playPromiseRef.current;
          } catch (_) {
            // Ignore any play rejections when trying to pause
          }
        }
        internalRef.current.pause();
        triggerFeedback('pause');
      } catch (e) {
        console.warn("Pause failed:", e);
      }
    } else {
      try {
        const promise = internalRef.current.play();
        if (promise !== undefined) {
          playPromiseRef.current = promise;
          await promise;
        }
        triggerFeedback('play');
      } catch (e: any) {
        const isInterrupt = e.name === 'AbortError' || e.message?.includes('interrupted') || e.message?.includes('new load request');
        if (isInterrupt) {
          console.log("Play request was interrupted by a new load or paused (normal browser behavior).");
        } else {
          console.error("Play failed:", e);
        }
      } finally {
        playPromiseRef.current = null;
      }
    }
  };

  const toggleMute = () => {
    if (!internalRef.current) return;
    const newMute = !isMuted;
    setIsMuted(newMute);
    internalRef.current.muted = newMute;
    triggerFeedback(newMute ? 'mute' : 'unmute');
  };

  const adjustVolume = (amount: number) => {
    setVolume(prev => {
      const next = Math.min(1.0, Math.max(0.0, Math.round((prev + amount) * 10) / 10));
      if (internalRef.current) {
        internalRef.current.volume = next;
      }
      if (next > 0) {
        setIsMuted(false);
        if (internalRef.current) {
          internalRef.current.muted = false;
        }
      }
      
      // Trigger volume feedback HUD
      setVolumeFeedback(next);
      if (volumeFeedbackTimeout.current) clearTimeout(volumeFeedbackTimeout.current);
      volumeFeedbackTimeout.current = setTimeout(() => {
        setVolumeFeedback(null);
      }, 1500);

      return next;
    });
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  };

  const togglePiP = async (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!internalRef.current) {
      setIsFloatingPiP(prev => !prev);
      return;
    }
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
        setIsPiPActive(false);
      } else if (document.pictureInPictureEnabled && internalRef.current.requestPictureInPicture) {
        await internalRef.current.requestPictureInPicture();
        setIsPiPActive(true);
      } else {
        setIsFloatingPiP(prev => !prev);
      }
    } catch (e) {
      console.warn('Native PiP not supported or failed, using in-app floating mode:', e);
      setIsFloatingPiP(prev => !prev);
    }
  };

  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeout.current) clearTimeout(controlsTimeout.current);
    controlsTimeout.current = setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, 3000);
  };

  const handleVideoClick = (e: React.MouseEvent) => {
    if (isYouTube) return;
    setShowControls(true);
    if (controlsTimeout.current) clearTimeout(controlsTimeout.current);
    if (isPlaying) {
      controlsTimeout.current = setTimeout(() => {
        setShowControls(false);
      }, 3000);
    }
  };

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      // Ignore shortcuts if user is typing in an input or textarea
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' || 
        target.tagName === 'TEXTAREA' || 
        target.isContentEditable
      ) {
        return;
      }

      switch (e.key) {
        case ' ':
        case 'k':
        case 'K':
          // Space / K to toggle play/pause
          e.preventDefault();
          togglePlay();
          break;
        case 'ArrowLeft':
        case 'j':
        case 'J':
          // ArrowLeft / J to seek backward 5s
          e.preventDefault();
          if (internalRef.current) {
            internalRef.current.currentTime = Math.max(0, internalRef.current.currentTime - 5);
          }
          break;
        case 'ArrowRight':
        case 'l':
        case 'L':
          // ArrowRight / L to seek forward 5s
          e.preventDefault();
          if (internalRef.current && internalRef.current.duration) {
            internalRef.current.currentTime = Math.min(internalRef.current.duration, internalRef.current.currentTime + 5);
          }
          break;
        case 'ArrowUp':
          // Arrow Up to increase volume
          e.preventDefault();
          adjustVolume(0.1);
          break;
        case 'ArrowDown':
          // Arrow Down to decrease volume
          e.preventDefault();
          adjustVolume(-0.1);
          break;
        case 'PageUp':
        case '[':
        case 'p':
        case 'P':
          // PageUp / [ / P for Previous Channel
          e.preventDefault();
          if (onPreviousChannel) onPreviousChannel();
          break;
        case 'PageDown':
        case ']':
        case 'n':
        case 'N':
          // PageDown / ] / N for Next Channel
          e.preventDefault();
          if (onNextChannel) onNextChannel();
          break;
        case 'm':
        case 'M':
          // M key to toggle mute
          toggleMute();
          break;
        case 'f':
        case 'F':
          // F key to toggle fullscreen
          toggleFullscreen();
          break;
        case '?':
        case 'h':
        case 'H':
          // ? / H key to toggle keyboard shortcuts modal
          e.preventDefault();
          setShowShortcutsModal(prev => !prev);
          break;
        case 'Home':
          e.preventDefault();
          if (internalRef.current) internalRef.current.currentTime = 0;
          break;
        case 'End':
          e.preventDefault();
          if (internalRef.current && internalRef.current.duration) internalRef.current.currentTime = internalRef.current.duration;
          break;
        default:
          if (/^[0-9]$/.test(e.key)) {
            e.preventDefault();
            const pct = parseInt(e.key) * 10;
            if (internalRef.current && internalRef.current.duration) {
              internalRef.current.currentTime = (internalRef.current.duration * pct) / 100;
            }
          }
          break;
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [togglePlay, toggleMute, toggleFullscreen, onNextChannel, onPreviousChannel, adjustVolume]);

  const compBrightness = (filters.brightness / 100) * (filters.exposure / 100) * (filters.highlights / 100) * 100;
  const compContrast = (filters.contrast / 100) * (filters.gamma / 100) * 100;
  const compSaturate = (filters.saturate / 100) * (filters.vibrance / 100) * 100;
  const compOpacity = filters.opacity * (1 - Math.max(0, (filters.shadows - 100)) / 200);

  const videoStyle = {
    filter: `brightness(${compBrightness}%) contrast(${compContrast}%) saturate(${compSaturate}%) hue-rotate(${filters.hue}deg) sepia(${filters.sepia}%) blur(${filters.blur}px) grayscale(${filters.grayscale}%) invert(${filters.invert}%) opacity(${compOpacity}%)` + (filters.bloom > 0 ? ` drop-shadow(0 0 ${filters.bloom / 10}px rgba(255,255,255,${filters.bloom / 150}))` : ''),
    transform: `scale(${filters.zoom / 100}) scaleX(${filters.aspectRatioStretching / 100}) translate(${filters.xShift}px, ${filters.yShift}px) rotate(${filters.rotation}deg) skew(${filters.skewX}deg, ${filters.skewY}deg)`,
    borderRadius: `${filters.borderRadius}px`,
    imageRendering: filters.sharpness > 60 ? ('pixelated' as const) : filters.sharpness > 30 ? ('crisp-edges' as const) : ('auto' as const),
    animation: filters.jitter > 0 ? `jitter-anim 0.05s infinite` : undefined,
    transition: 'transform 0.1s ease, filter 0.1s ease',
  };

  const containerStyle = filters.ambientLight > 0 ? {
    boxShadow: `0 0 ${filters.ambientLight}px rgba(99, 102, 241, ${filters.ambientLight / 200})`,
    transition: 'box-shadow 0.3s ease'
  } : undefined;

  const youtubeId = getYouTubeId(url);
  const isYouTube = !!youtubeId;

  const getOuterClass = () => {
    if (isFullscreen) return 'fixed inset-0 z-[100] border-0 p-0 bg-black';
    if (interfaceStyle === 'modern') return 'bg-[#0a0a0c]/85 border border-white/5 p-3 md:p-4 shadow-2xl';
    if (interfaceStyle === 'cyberpunk') return 'bg-[#08080a] border-4 border-[#05d9e8]/50 p-4 md:p-5';
    return 'bg-[#111112] border-4 border-[#252528] p-4 md:p-5';
  };

  const getGridClass = () => {
    if (isFullscreen) return 'w-full h-full';
    if (interfaceStyle === 'modern') return 'w-full max-w-4xl mx-auto space-y-4';
    return 'grid grid-cols-1 xl:grid-cols-4 gap-6';
  };

  const getLeftColClass = () => {
    if (isFullscreen) return 'w-full h-full';
    if (interfaceStyle === 'modern') return 'w-full';
    return 'xl:col-span-3 space-y-4';
  };

  const getBezelClass = () => {
    if (isFullscreen) return 'w-full h-full';
    if (interfaceStyle === 'modern') return 'relative w-full';
    if (interfaceStyle === 'cyberpunk') return 'bg-[#0b0c10]/95 p-3 border-2 border-[#05d9e8]/20 relative overflow-hidden flex flex-col items-center w-full';
    return 'bg-[#1a1a1c] p-4 md:p-5 border-4 border-[#121213] relative overflow-hidden flex flex-col items-center w-full';
  };

  return (
    <div className="space-y-4 w-full">
      {/* Keyboard Shortcuts Modal Overlay */}
      {showShortcutsModal && (
        <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#121215] border border-white/10 rounded-2xl w-full max-w-lg p-6 space-y-6 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                  <Keyboard className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">Power User Keyboard Shortcuts</h2>
                  <p className="text-xs text-zinc-400">Navigate and control playback instantly with keystrokes</p>
                </div>
              </div>
              <button 
                onClick={() => setShowShortcutsModal(false)}
                className="text-zinc-400 hover:text-white p-2 rounded-lg bg-white/5 hover:bg-white/15 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-white/5 p-3 rounded-xl border border-white/5 space-y-1">
                <div className="text-zinc-400 font-medium">Play / Pause</div>
                <div className="flex gap-1 items-center">
                  <kbd className="px-2 py-1 bg-zinc-800 text-white rounded font-mono text-[11px] font-bold border border-white/10">Space</kbd>
                  <span className="text-zinc-500">or</span>
                  <kbd className="px-2 py-1 bg-zinc-800 text-white rounded font-mono text-[11px] font-bold border border-white/10">K</kbd>
                </div>
              </div>

              <div className="bg-white/5 p-3 rounded-xl border border-white/5 space-y-1">
                <div className="text-zinc-400 font-medium">Seek Backward / Forward</div>
                <div className="flex gap-1 items-center">
                  <kbd className="px-2 py-1 bg-zinc-800 text-white rounded font-mono text-[11px] font-bold border border-white/10">← / →</kbd>
                  <span className="text-zinc-500">or</span>
                  <kbd className="px-2 py-1 bg-zinc-800 text-white rounded font-mono text-[11px] font-bold border border-white/10">J / L</kbd>
                </div>
              </div>

              <div className="bg-white/5 p-3 rounded-xl border border-white/5 space-y-1">
                <div className="text-zinc-400 font-medium">Volume Up / Down</div>
                <div className="flex gap-1">
                  <kbd className="px-2 py-1 bg-zinc-800 text-white rounded font-mono text-[11px] font-bold border border-white/10">↑ / ↓</kbd>
                </div>
              </div>

              <div className="bg-white/5 p-3 rounded-xl border border-white/5 space-y-1">
                <div className="text-zinc-400 font-medium">Channel Navigation</div>
                <div className="flex gap-1">
                  <kbd className="px-2 py-1 bg-zinc-800 text-white rounded font-mono text-[11px] font-bold border border-white/10">PageUp / PageDown</kbd>
                </div>
              </div>

              <div className="bg-white/5 p-3 rounded-xl border border-white/5 space-y-1">
                <div className="text-zinc-400 font-medium">Mute / Unmute</div>
                <div className="flex gap-1">
                  <kbd className="px-2 py-1 bg-zinc-800 text-white rounded font-mono text-[11px] font-bold border border-white/10">M</kbd>
                </div>
              </div>

              <div className="bg-white/5 p-3 rounded-xl border border-white/5 space-y-1">
                <div className="text-zinc-400 font-medium">Fullscreen Toggle</div>
                <div className="flex gap-1">
                  <kbd className="px-2 py-1 bg-zinc-800 text-white rounded font-mono text-[11px] font-bold border border-white/10">F</kbd>
                </div>
              </div>

              <div className="bg-white/5 p-3 rounded-xl border border-white/5 space-y-1">
                <div className="text-zinc-400 font-medium">Jump to % (0-90%)</div>
                <div className="flex gap-1">
                  <kbd className="px-2 py-1 bg-zinc-800 text-white rounded font-mono text-[11px] font-bold border border-white/10">0 - 9</kbd>
                </div>
              </div>

              <div className="bg-white/5 p-3 rounded-xl border border-white/5 space-y-1">
                <div className="text-zinc-400 font-medium">Shortcuts Help</div>
                <div className="flex gap-1 items-center">
                  <kbd className="px-2 py-1 bg-zinc-800 text-white rounded font-mono text-[11px] font-bold border border-white/10">?</kbd>
                  <span className="text-zinc-500">or</span>
                  <kbd className="px-2 py-1 bg-zinc-800 text-white rounded font-mono text-[11px] font-bold border border-white/10">H</kbd>
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setShowShortcutsModal(false)}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-colors shadow-lg"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}

      <div className={`w-full relative overflow-hidden transition-all duration-500 ${getOuterClass()}`}>
        <div className={getGridClass()}>
          <div className={getLeftColClass()}>
            <div className={getBezelClass()}>
              {!isFullscreen && interfaceStyle !== 'modern' && (
                <>
                  <div className="absolute inset-0 bg-gradient-to-tr from-white/5 via-transparent to-transparent opacity-10 pointer-events-none z-30" />
                  <div className="absolute inset-0 shadow-[inset_0_0_60px_rgba(0,0,0,0.9)] pointer-events-none z-30" />
                </>
              )}

              {isFloatingPiP && (
                <div className="w-full aspect-video bg-zinc-950/90 border border-indigo-500/30 rounded-xl flex flex-col items-center justify-center gap-3 p-6 text-center shadow-xl">
                  <div className="w-12 h-12 rounded-full bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center animate-pulse">
                    <PictureInPicture className="w-6 h-6 text-indigo-400" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white uppercase tracking-wider">Player Detached (PiP Active)</p>
                    <p className="text-[10px] text-zinc-400 mt-1 font-mono">Video is currently playing in a floating picture-in-picture window.</p>
                  </div>
                  <button 
                    onClick={() => setIsFloatingPiP(false)}
                    className="mt-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[10px] font-bold font-mono uppercase tracking-wider transition-all shadow-md"
                  >
                    Dock Player Back To Main View
                  </button>
                </div>
              )}

              <div 
                ref={containerRef}
                onMouseMove={isYouTube ? undefined : handleMouseMove}
                onClick={handleVideoClick}
                onDoubleClick={isYouTube ? undefined : toggleFullscreen}
                className={`relative bg-black overflow-hidden aspect-video ${
                  isFloatingPiP 
                    ? 'fixed bottom-6 right-6 w-80 sm:w-[400px] z-50 shadow-[0_20px_60px_rgba(0,0,0,0.9)] border-2 border-indigo-500 rounded-2xl ring-4 ring-indigo-500/20 transition-all duration-300' 
                    : `w-full ${interfaceStyle === 'modern' ? 'border border-white/10' : interfaceStyle === 'cyberpunk' ? 'border-2 border-[#05d9e8]/60' : 'border-2 border-zinc-950'}`
                }`}
                style={containerStyle}
              >
                {/* TV Ratings on left upper corner (min 1, max 4), 40% transparent, disappears after 5s when playing, stays on paused menu */}
                {channel && (showRatings || !isPlaying) && (
                  <div className="absolute top-3 left-3 z-30 pointer-events-none opacity-40 flex items-center gap-1.5 transition-opacity duration-500">
                    {getChannelRatings(channel, channelDescription || '').map((url, idx) => (
                      <img 
                        key={idx} 
                        src={url} 
                        alt={`TV Rating ${idx + 1}`} 
                        className="w-7 h-7 object-contain drop-shadow" 
                        referrerPolicy="no-referrer" 
                      />
                    ))}
                  </div>
                )}

                {/* Category on right upper side corner, 40% transparent, no picture frame */}
                {channel?.group && (
                  <div className="absolute top-3 right-3 z-30 pointer-events-none opacity-40">
                    <span className="text-white text-[11px] font-bold uppercase tracking-wider font-mono">
                      {channel.group}
                    </span>
                  </div>
                )}

                {isFloatingPiP && (
                  <div 
                    className="absolute top-0 inset-x-0 bg-zinc-950/95 backdrop-blur-md px-3 py-1.5 flex items-center justify-between border-b border-white/10 z-50 text-[10px] font-mono text-white pointer-events-auto"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                      <span className="font-bold uppercase tracking-wider text-indigo-300">PiP FLOATING PLAYER</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button 
                        onClick={(e) => { e.stopPropagation(); setIsFloatingPiP(false); }}
                        className="p-1 hover:bg-white/10 rounded text-zinc-400 hover:text-white transition-all"
                        title="Dock back to main screen"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); setIsFloatingPiP(false); }}
                        className="p-1 hover:bg-red-500/20 rounded text-zinc-400 hover:text-red-400 transition-all"
                        title="Close floating window"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
                {!isTvPowerOn && !isFullscreen ? (
                  <div className="absolute inset-0 bg-black flex items-center justify-center z-45">
                    <motion.div animate={{ scaleX: [10, 0], scaleY: [10, 0], opacity: [1, 0] }} transition={{ duration: 0.4 }} className="w-4 h-4 bg-white rounded-full shadow-[0_0_35px_white]" />
                  </div>
                ) : (
                  <>
                    {/* Retro / Advanced Overlays */}
                    {!isYouTube && isTvPowerOn && (
                      <>
                        {/* 1. Dynamic Jitter and Flicker Style Tag */}
                        <style dangerouslySetInnerHTML={{__html: `
                          @keyframes flicker-anim {
                            0% { opacity: 0; }
                            50% { opacity: ${0.01 + (filters.flicker / 1500)}; }
                            100% { opacity: ${0.005 + (filters.flicker / 2500)}; }
                          }
                          @keyframes jitter-anim {
                            0% { transform: translateX(0); }
                            10% { transform: translateX(${filters.jitter * 0.05}px); }
                            20% { transform: translateX(-${filters.jitter * 0.05}px); }
                            30% { transform: translateX(0); }
                            100% { transform: translateX(0); }
                          }
                          @keyframes vhs-tracking {
                            0% { transform: translateY(-100%); }
                            100% { transform: translateY(100%); }
                          }
                          @keyframes vhs-tracking-slow {
                            0% { transform: translateY(100%); }
                            100% { transform: translateY(-100%); }
                          }
                        `}} />

                        {/* 2. Phosphor Scanline Overlay */}
                        {filters.scanlines > 0 && (
                          <div 
                            className="absolute inset-0 pointer-events-none z-20 mix-blend-overlay"
                            style={{
                              backgroundImage: 'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%)',
                              backgroundSize: '100% 4px',
                              opacity: filters.scanlines / 100
                            }}
                          />
                        )}

                        {/* 3. Static Grain Noise Overlay */}
                        {filters.noiseGrain > 0 && (
                          <div 
                            className="absolute inset-0 pointer-events-none z-20 opacity-10 bg-repeat animate-pulse"
                            style={{
                              backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
                              opacity: (filters.noiseGrain / 100) * 0.12
                            }}
                          />
                        )}

                        {/* 4. Vignette Aperture Shadow */}
                        {filters.vignette > 0 && (
                          <div 
                            className="absolute inset-0 pointer-events-none z-20"
                            style={{
                              boxShadow: `inset 0 0 ${filters.vignette * 1.5}px rgba(0,0,0,0.95)`,
                              opacity: filters.vignette / 100
                            }}
                          />
                        )}

                        {/* 5. Voltage Flicker */}
                        {filters.flicker > 0 && (
                          <div 
                            className="absolute inset-0 pointer-events-none z-20 bg-black"
                            style={{
                              animation: 'flicker-anim 0.15s infinite alternate'
                            }}
                          />
                        )}

                        {/* 6. RGB Channel Balance Color Tint overlay */}
                        {(filters.redTint !== 0 || filters.greenTint !== 0 || filters.blueTint !== 0) && (
                          <div 
                            className="absolute inset-0 pointer-events-none z-20 mix-blend-color"
                            style={{
                              backgroundColor: `rgb(${128 + filters.redTint * 1.2}, ${128 + filters.greenTint * 1.2}, ${128 + filters.blueTint * 1.2})`,
                              opacity: 0.15
                            }}
                          />
                        )}

                        {/* 7. Kelvin Color Temp overlay simulation */}
                        {filters.colorTemp !== 6500 && (
                          <div 
                            className="absolute inset-0 pointer-events-none z-20 mix-blend-color"
                            style={{
                              backgroundColor: filters.colorTemp < 6500 ? 'rgb(245, 158, 11)' : 'rgb(59, 130, 246)',
                              opacity: Math.min(0.2, Math.abs(filters.colorTemp - 6500) / 10000)
                            }}
                          />
                        )}

                        {/* 8. Night Mode Auto Dim */}
                        {filters.autoDim > 0 && (
                          <div 
                            className="absolute inset-0 pointer-events-none z-20 bg-black"
                            style={{
                              opacity: (filters.autoDim / 100) * 0.4
                            }}
                          />
                        )}

                        {/* 9. VHS Tape Tracking Noise Overlay */}
                        {filters.signalNoise > 0 && (
                          <div 
                            className="absolute inset-0 pointer-events-none z-20 overflow-hidden mix-blend-screen opacity-40"
                          >
                            <div 
                              className="absolute w-full h-[3px] bg-white/70 blur-[1px]"
                              style={{
                                animation: 'vhs-tracking 6s infinite linear',
                                opacity: filters.signalNoise / 100,
                              }}
                            />
                            <div 
                              className="absolute w-full h-[6px] bg-white/40 blur-[2px]"
                              style={{
                                animation: 'vhs-tracking-slow 10s infinite linear',
                                opacity: filters.signalNoise / 100,
                              }}
                            />
                          </div>
                        )}
                      </>
                    )}

                    {interfaceStyle === 'cyberpunk' && isTvPowerOn && !isVideoLoading && (
                      <div className="absolute inset-0 pointer-events-none z-35 bg-gradient-to-b from-transparent via-[#05d9e8]/5 to-transparent bg-[size:100%_4px] animate-pulse" />
                    )}

                    {/* Real-time Audio Spectrum Analyzer Overlay */}
                    {isSpectrumActive && (
                      <div className="absolute bottom-16 left-6 right-6 h-24 pointer-events-none z-35 bg-zinc-950/80 backdrop-blur-md rounded-xl border border-white/10 p-3 flex flex-col justify-between shadow-2xl">
                        <div className="flex justify-between items-center text-[9px] font-mono text-indigo-300">
                          <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider">
                            <Activity className="w-3.5 h-3.5 animate-pulse text-indigo-400" /> Web Audio Spectrum Analyzer
                          </span>
                          <span className="text-zinc-400">Real-time FFT Frequency Bands</span>
                        </div>
                        <canvas ref={canvasSpectrumRef} width={600} height={50} className="w-full h-12 rounded" />
                      </div>
                    )}


                    
                    {url ? (
                      <>
                        {isYouTube ? (
                          <iframe src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&mute=${isMuted ? 1 : 0}&controls=1`} className="absolute inset-0 w-full h-full border-0 z-10" allowFullScreen />
                        ) : (
                          <video 
                            ref={setRefs} 
                            crossOrigin="anonymous" 
                            className={`mx-auto ${
                              aspectRatio === 'fill' 
                                ? 'w-full h-full object-cover' 
                                : aspectRatio === '16/9' 
                                  ? 'aspect-[16/9] w-full object-cover' 
                                  : aspectRatio === '4/3' 
                                    ? 'aspect-[4/3] h-full object-cover' 
                                    : 'w-full h-full object-contain'
                            }`} 
                            style={videoStyle}
                            muted={isMuted} 
                            playsInline 
                          />
                        )}

                        {!isYouTube && (
                          <>
                            <AnimatePresence>
                              {showFeedback && (
                                <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 1.5, opacity: 0 }} className="absolute inset-0 flex items-center justify-center z-40 pointer-events-none">
                                  <div className="bg-indigo-600/20 backdrop-blur-2xl p-8 border border-indigo-400/30">
                                    {showFeedback === 'play' && <Play className="w-14 h-14 text-white fill-white" />}
                                    {showFeedback === 'pause' && <Pause className="w-14 h-14 text-white fill-white" />}
                                    {showFeedback === 'mute' && <VolumeX className="w-14 h-14 text-white" />}
                                    {showFeedback === 'unmute' && <Volume2 className="w-14 h-14 text-white" />}
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>

                            <AnimatePresence>
                              {showBookmarkFeedback && (
                                <motion.div 
                                  initial={{ opacity: 0, y: -20, scale: 0.9 }} 
                                  animate={{ opacity: 1, y: 0, scale: 1 }} 
                                  exit={{ opacity: 0, y: -20, scale: 0.9 }} 
                                  className="absolute top-16 right-4 z-50 bg-indigo-600/95 backdrop-blur-md text-white text-[10px] font-mono font-bold px-3 py-1.5 border border-indigo-400/30 flex items-center gap-2 rounded-lg shadow-lg pointer-events-none"
                                >
                                  <BookmarkCheck className="w-3.5 h-3.5 text-indigo-200" />
                                  <span>BOOKMARK SAVED AT {formatTime(currentTime)}</span>
                                </motion.div>
                              )}
                            </AnimatePresence>

                            <AnimatePresence>
                              {volumeFeedback !== null && (
                                <motion.div 
                                  initial={{ opacity: 0, y: -10, scale: 0.95 }}
                                  animate={{ opacity: 1, y: 0, scale: 1 }}
                                  exit={{ opacity: 0, y: -10, scale: 0.95 }}
                                  className="absolute top-16 left-1/2 -translate-x-1/2 z-50 bg-zinc-950/95 backdrop-blur-md border border-white/10 px-4 py-2 rounded-xl flex items-center gap-3 pointer-events-none text-white font-mono text-[10px] font-bold shadow-2xl min-w-[160px]"
                                >
                                  {volumeFeedback === 0 ? <VolumeX className="w-4 h-4 text-zinc-400 shrink-0" /> : <Volume2 className="w-4 h-4 text-indigo-400 shrink-0 animate-bounce" />}
                                  <div className="flex flex-col gap-1 w-full">
                                    <div className="flex justify-between text-[8px] text-zinc-400 uppercase tracking-wider">
                                      <span>VOLUME</span>
                                      <span>{Math.round(volumeFeedback * 100)}%</span>
                                    </div>
                                    <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
                                      <div className="h-full bg-indigo-500 rounded-full transition-all duration-100" style={{ width: `${volumeFeedback * 100}%` }} />
                                    </div>
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>

                            {/* Calibration / Settings Overlay */}
                            <AnimatePresence>
                              {showSettings && (
                                <motion.div 
                                  initial={{ opacity: 0, scale: 0.95 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  exit={{ opacity: 0, scale: 0.95 }}
                                  onClick={(e) => e.stopPropagation()}
                                  className="absolute inset-4 z-40 bg-zinc-950/98 border border-white/10 p-4 rounded-xl overflow-y-auto flex flex-col gap-3 custom-scrollbar text-left"
                                >
                                  <div className="flex justify-between items-center border-b border-white/5 pb-1.5">
                                    <div className="flex items-center gap-2 text-indigo-400">
                                      <Settings className="w-4 h-4 animate-spin-slow" />
                                      <h3 className="text-xs font-black uppercase tracking-wider">Video Signal Calibration</h3>
                                    </div>
                                    <button 
                                      onClick={() => setShowSettings(false)}
                                      className="p-1 rounded-md text-zinc-400 hover:text-white hover:bg-white/5 transition-all"
                                    >
                                      <X className="w-4 h-4" />
                                    </button>
                                  </div>

                                  <div className="flex flex-col sm:flex-row gap-4 flex-1 overflow-hidden min-h-[300px]">
                                    {/* Left Sidebar: Categories selection */}
                                    <div className="flex sm:flex-col gap-1 overflow-x-auto sm:overflow-y-auto w-full sm:w-[180px] shrink-0 border-b sm:border-b-0 sm:border-r border-white/5 pb-2 sm:pb-0 sm:pr-2 custom-scrollbar">
                                      {[
                                        { id: 'ratios', title: 'Layout Presets', icon: Tv },
                                        ...FILTER_CATEGORIES
                                      ].map((cat) => (
                                        <button
                                          key={cat.id}
                                          onClick={() => setActiveSettingsTab(cat.id as any)}
                                          className={`py-2 px-3 text-left text-[10px] font-mono font-bold uppercase border transition-all flex items-center gap-2 shrink-0 ${
                                            activeSettingsTab === cat.id 
                                              ? 'bg-indigo-600/10 border-indigo-500/50 text-indigo-400 font-black' 
                                              : 'bg-white/2 border-transparent text-zinc-400 hover:text-white hover:bg-white/5'
                                          }`}
                                        >
                                          <cat.icon className="w-3.5 h-3.5 shrink-0" />
                                          <span>{cat.title}</span>
                                        </button>
                                      ))}
                                    </div>

                                    {/* Right Content: Active category sliders */}
                                    <div className="flex-1 flex flex-col overflow-y-auto pr-1 custom-scrollbar gap-3">
                                      {activeSettingsTab === 'ratios' ? (
                                        <div className="space-y-4">
                                          <div className="space-y-1.5 bg-white/5 p-3 rounded-xl border border-white/5">
                                             <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest block mb-1">Aspect Ratio & Scaling</label>
                                            <div className="grid grid-cols-2 gap-1.5">
                                              {(['fit', 'fill', '16/9', '4/3'] as const).map((ratio) => (
                                                <button
                                                  key={ratio}
                                                  onClick={() => setAspectRatio(ratio)}
                                                  className={`py-1.5 px-2 text-[10px] font-mono font-bold uppercase border transition-all ${
                                                    aspectRatio === ratio 
                                                      ? 'bg-indigo-600 border-indigo-500 text-white' 
                                                      : 'bg-white/5 border-white/5 text-zinc-400 hover:text-white hover:bg-white/10'
                                                  }`}
                                                >
                                                  {ratio}
                                                </button>
                                              ))}
                                            </div>
                                          </div>
                                        </div>
                                      ) : (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                          {(FILTER_CATEGORIES.find(c => c.id === activeSettingsTab)?.settings || []).map(({ key, label, min, max, step, unit }) => (
                                            <div key={key} className="space-y-1 bg-white/5 p-2 border border-white/5 rounded-lg flex flex-col justify-between">
                                              <div className="flex justify-between text-[9px] font-mono text-zinc-400">
                                                <span className="font-bold">{label}</span>
                                                <span className="text-indigo-400 font-bold">{(filters as any)[key]}{unit}</span>
                                              </div>
                                              <input 
                                                type="range"
                                                min={min}
                                                max={max}
                                                step={step || 1}
                                                value={(filters as any)[key]}
                                                onChange={(e) => setFilters(prev => ({ ...prev, [key]: Number(e.target.value) }))}
                                                className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-indigo-500 mt-1"
                                              />
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex gap-2 border-t border-white/5 pt-2">
                                    <button
                                      onClick={() => {
                                        setFilters(DEFAULT_FILTERS);
                                        setAspectRatio('fit');
                                      }}
                                      className="flex-1 py-1.5 bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white font-bold text-[10px] uppercase transition-all"
                                    >
                                      Reset All Calibration
                                    </button>
                                    <button
                                      onClick={() => setShowSettings(false)}
                                      className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[10px] uppercase transition-all"
                                    >
                                      Close
                                    </button>
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>

                            {/* Telemetry / Signal Info Overlay */}
                            <AnimatePresence>
                              {showInfo && (
                                <motion.div 
                                  initial={{ opacity: 0, scale: 0.95 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  exit={{ opacity: 0, scale: 0.95 }}
                                  onClick={(e) => e.stopPropagation()}
                                  className="absolute inset-4 z-40 bg-zinc-950/95 border border-white/10 p-4 rounded-xl overflow-y-auto flex flex-col gap-3 custom-scrollbar text-left"
                                >
                                  <div className="flex justify-between items-center border-b border-white/5 pb-1.5">
                                    <div className="flex items-center gap-2 text-indigo-400">
                                      <Info className="w-4 h-4" />
                                      <h3 className="text-xs font-black uppercase tracking-wider">Signal Info & Telemetry</h3>
                                    </div>
                                    <button 
                                      onClick={() => setShowInfo(false)}
                                      className="p-1 rounded-md text-zinc-400 hover:text-white hover:bg-white/5 transition-all"
                                    >
                                      <X className="w-4 h-4" />
                                    </button>
                                  </div>

                                  <div className="flex-1 overflow-y-auto space-y-3 pr-1 custom-scrollbar">
                                    <div className="flex items-start gap-3 bg-white/5 p-3 rounded-lg border border-white/5">
                                      <div className="w-10 h-10 bg-black flex items-center justify-center p-1 rounded-lg shrink-0">
                                        {channel?.logo ? (
                                          <img src={channel.logo} className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                                        ) : (
                                          <Tv className="w-5 h-5 text-zinc-600" />
                                        )}
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <h4 className="text-sm font-bold text-white truncate">{channel?.name || "No Channel Selected"}</h4>
                                        <p className="text-[10px] text-indigo-400 font-bold uppercase">{channel?.group || "No Category"}</p>
                                      </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                      <div className="bg-white/5 p-2.5 rounded-lg border border-white/5 space-y-1.5">
                                        <h5 className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Signal Source</h5>
                                        <div className="space-y-1 text-[10px] font-mono">
                                          <div className="flex justify-between">
                                            <span className="text-zinc-500">Carrier:</span>
                                            <span className="text-indigo-300 truncate max-w-[120px]" title={url}>{url ? "Active Link" : "Offline"}</span>
                                          </div>
                                          <div className="flex justify-between">
                                            <span className="text-zinc-500">M3U File:</span>
                                            <span className="text-zinc-300 truncate max-w-[120px]">{url ? url.split('/').pop() || 'Dynamic' : 'N/A'}</span>
                                          </div>
                                          <div className="flex justify-between">
                                            <span className="text-zinc-500">Engine:</span>
                                            <span className="text-zinc-300">HLS.js / HTML5</span>
                                          </div>
                                        </div>
                                      </div>

                                      <div className="bg-white/5 p-2.5 rounded-lg border border-white/5 space-y-1.5">
                                        <h5 className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Active State</h5>
                                        <div className="space-y-1 text-[10px] font-mono">
                                          <div className="flex justify-between">
                                            <span className="text-zinc-500">Engine Status:</span>
                                            <span className={`font-bold ${isPlaying ? 'text-emerald-500' : 'text-amber-500'}`}>{isPlaying ? 'PLAYING' : 'PAUSED'}</span>
                                          </div>
                                          <div className="flex justify-between">
                                            <span className="text-zinc-500">Volume:</span>
                                            <span className="text-zinc-300">{isMuted ? 'Muted' : `${Math.round(volume * 100)}%`}</span>
                                          </div>
                                          <div className="flex justify-between">
                                            <span className="text-zinc-500">Ratio:</span>
                                            <span className="text-zinc-300 uppercase">{aspectRatio}</span>
                                          </div>
                                        </div>
                                      </div>
                                    </div>

                                    {url && (
                                      <div className="space-y-1 bg-black/40 p-2.5 rounded-lg border border-white/5">
                                        <label className="text-[8px] font-black text-zinc-500 uppercase tracking-widest">Signal Stream Link (URL)</label>
                                        <div className="flex gap-1.5">
                                          <input 
                                            type="text" 
                                            readOnly 
                                            value={url} 
                                            className="flex-1 bg-zinc-950 border border-white/5 rounded-lg px-2 py-1 text-[9px] text-zinc-400 font-mono focus:outline-none"
                                          />
                                          <button 
                                            onClick={() => {
                                              navigator.clipboard.writeText(url);
                                            }}
                                            className="px-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[9px] font-bold transition-all"
                                          >
                                            Copy
                                          </button>
                                        </div>
                                      </div>
                                    )}
                                  </div>

                                  <div className="flex gap-2 border-t border-white/5 pt-2">
                                    <button
                                      onClick={() => setShowInfo(false)}
                                      className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[10px] uppercase transition-all"
                                    >
                                      Close Telemetry
                                    </button>
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>

                            <AnimatePresence>
                              {showControls && (
                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40 flex flex-col justify-between p-4 z-10 pointer-events-none">
                                  <div className="flex justify-between items-start pointer-events-auto" onClick={(e) => e.stopPropagation()}>
                                    <div className="flex flex-col gap-1.5">
                                      <div className="flex items-center gap-2 bg-zinc-900/80 px-3 py-1.5 border border-white/10">
                                        <div className="w-2 h-2 bg-red-500 animate-pulse" />
                                        <span className="text-[10px] font-bold text-white uppercase">Live</span>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      {onBookmarkTime && (
                                        <button 
                                          onClick={() => {
                                            if (currentTime !== undefined) {
                                              onBookmarkTime(currentTime);
                                              setShowBookmarkFeedback(true);
                                              setTimeout(() => setShowBookmarkFeedback(false), 2500);
                                            }
                                          }} 
                                          className="p-2.5 bg-black/60 border border-white/10 text-white hover:bg-white/20 hover:text-indigo-400 transition-all rounded-lg"
                                          title="Bookmark current timestamp"
                                        >
                                          <Bookmark className="w-4 h-4" />
                                        </button>
                                      )}

                                      <button 
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          togglePiP(e);
                                        }}
                                        className={`p-2.5 bg-black/70 border ${isFloatingPiP || isPiPActive ? 'border-indigo-500 text-indigo-400 bg-indigo-950/60 shadow-[0_0_12px_rgba(99,102,241,0.5)]' : 'border-white/10 text-white hover:bg-white/20 hover:text-indigo-400'} transition-all rounded-lg flex items-center gap-1.5 shadow-lg backdrop-blur-md`}
                                        title="Picture-in-Picture / Detach Floating Window"
                                      >
                                        <PictureInPicture className="w-4 h-4" />
                                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider hidden sm:inline">PiP</span>
                                      </button>
                                      <button onClick={() => { setShowInfo(!showInfo); setShowSettings(false); }} className="p-2.5 bg-black/60 border border-white/10 text-white hover:bg-white/20 rounded-lg"><Info className="w-4 h-4" /></button>
                                      <button onClick={() => { setShowSettings(!showSettings); setShowInfo(false); }} className="p-2.5 bg-black/60 border border-white/10 text-white hover:bg-white/20 rounded-lg"><Settings className="w-4 h-4" /></button>
                                    </div>
                                  </div>

                                  {/* Middle Center Point Play/Pause Layer */}
                                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        togglePlay();
                                      }}
                                      className="pointer-events-auto p-4 sm:p-5 bg-black/65 hover:bg-indigo-600/90 text-white rounded-full border border-white/20 hover:border-indigo-400 backdrop-blur-md transition-all transform hover:scale-110 shadow-2xl group focus:outline-none ring-4 ring-white/5 hover:ring-indigo-500/30"
                                      title={isPlaying ? "Pause" : "Play"}
                                    >
                                      {isPlaying ? (
                                        <Pause className="w-7 h-7 sm:w-9 sm:h-9 fill-white text-white group-hover:scale-105 transition-transform" />
                                      ) : (
                                        <Play className="w-7 h-7 sm:w-9 sm:h-9 fill-white text-white translate-x-0.5 group-hover:scale-105 transition-transform" />
                                      )}
                                    </button>
                                  </div>

                                  <div className="flex items-center justify-between gap-4 pointer-events-auto" onClick={(e) => e.stopPropagation()}>
                                    <div className="flex items-center gap-4">
                                      <button onClick={togglePlay} className="text-white hover:text-indigo-400">{isPlaying ? <Pause className="w-6 h-6 fill-white" /> : <Play className="w-6 h-6 fill-white" />}</button>
                                      <div className="flex items-center gap-1.5 group/vol">
                                        <button onClick={toggleMute} className="text-white hover:text-indigo-400">{isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}</button>
                                        <input 
                                          type="range"
                                          min="0"
                                          max="1"
                                          step="0.05"
                                          value={isMuted ? 0 : volume}
                                          onChange={(e) => {
                                            const v = Number(e.target.value);
                                            setVolume(v);
                                            if (v > 0) {
                                              setIsMuted(false);
                                              if (internalRef.current) internalRef.current.muted = false;
                                            } else {
                                              setIsMuted(true);
                                              if (internalRef.current) internalRef.current.muted = true;
                                            }
                                            if (internalRef.current) internalRef.current.volume = v;
                                          }}
                                          className="w-0 group-hover/vol:w-16 focus:w-16 transition-all duration-300 h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                                        />
                                        
                                        {/* Visual Audio Intensity Meter */}
                                        <div className="flex items-end gap-[2px] h-3.5 px-1.5 py-0.5 bg-black/60 backdrop-blur-sm rounded border border-white/10" title={`Audio Intensity: ${Math.round((isPlaying && !isMuted ? audioLevel : 0) * 100)}%`}>
                                          {[0.6, 1.0, 0.7, 0.9, 0.5].map((factor, i) => {
                                            const isLive = isPlaying && !isMuted && volume > 0;
                                            const activeLevel = isLive ? Math.max(audioLevel, 0.25) : 0;
                                            const computedHeight = isLive 
                                              ? Math.min(100, Math.max(20, Math.round(activeLevel * factor * 100))) 
                                              : 15;
                                            return (
                                              <div
                                                key={i}
                                                className={`w-0.5 rounded-sm transition-all duration-100 ${
                                                  computedHeight > 85 ? 'bg-red-500' : computedHeight > 60 ? 'bg-amber-400' : 'bg-emerald-400'
                                                }`}
                                                style={{
                                                  height: `${computedHeight}%`,
                                                  opacity: isLive ? 0.95 : 0.25
                                                }}
                                              />
                                            );
                                          })}
                                        </div>
                                      </div>
                                      <span className="text-[11px] text-white font-mono">{formatTime(currentTime)} / {formatTime(duration)}</span>
                                    </div>
                                    <div className="flex items-center gap-4">
                                      <button 
                                        onClick={(e) => { e.stopPropagation(); togglePiP(e); }} 
                                        className={`text-white hover:text-indigo-400 transition-colors p-1 ${isFloatingPiP || isPiPActive ? 'text-indigo-400 font-bold' : ''}`}
                                        title="Picture-in-Picture (PiP) / Floating Window"
                                      >
                                        <PictureInPicture className="w-5 h-5" />
                                      </button>
                                      <button onClick={toggleFullscreen} className="text-white hover:text-indigo-400">{isFullscreen ? <Minimize2 className="w-6 h-6" /> : <Maximize2 className="w-6 h-6" />}</button>
                                    </div>
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </>
                        )}
                      </>
                    ) : null}
                  </>
                )}
              </div>

              {/* Custom Interactive Progress Timeline */}
              {!isFullscreen && !isYouTube && duration > 0 && isFinite(duration) && (
                <div className="mt-3 bg-zinc-950/90 border border-white/5 p-3 rounded-xl space-y-2" onClick={(e) => e.stopPropagation()}>
                  <div className="flex justify-between items-center text-[10px] font-mono text-zinc-400">
                    <span className="font-bold text-indigo-400 uppercase tracking-widest">Interactive Media Timeline</span>
                    <span className="bg-white/5 px-2 py-0.5 rounded text-[9px] font-bold">
                      {formatTime(currentTime)} / {formatTime(duration)}
                    </span>
                  </div>

                  <div className="relative group/timeline py-2">
                    {/* Timeline bar container */}
                    <div 
                      className="h-2 w-full bg-zinc-800 rounded-full cursor-pointer relative overflow-visible transition-all duration-200 group-hover/timeline:h-2.5"
                      onClick={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const clickX = e.clientX - rect.left;
                        const percentage = clickX / rect.width;
                        const targetTime = percentage * duration;
                        if (internalRef.current) {
                          internalRef.current.currentTime = targetTime;
                          setCurrentTime(targetTime);
                        }
                      }}
                    >
                      {/* Played progress track */}
                      <div 
                        className="h-full bg-indigo-500 rounded-full relative" 
                        style={{ width: `${(currentTime / duration) * 100}%` }}
                      />

                      {/* Bookmark tick marks on the track */}
                      {bookmarks.map((bm, index) => {
                        const pct = (bm.time / duration) * 100;
                        if (pct < 0 || pct > 100) return null;
                        return (
                          <div
                            key={index}
                            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-rose-500 border border-white hover:scale-125 transition-transform duration-150 cursor-pointer z-30 shadow"
                            style={{ left: `${pct}%` }}
                            onClick={(e) => {
                              e.stopPropagation(); // don't trigger general timeline click
                              if (internalRef.current) {
                                internalRef.current.currentTime = bm.time;
                                setCurrentTime(bm.time);
                              }
                            }}
                            title={`Bookmarked at ${formatTime(bm.time)}`}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* Bookmarks Quick Jump Panel */}
                  {bookmarks.length > 0 && (
                    <div className="pt-2 border-t border-white/5 space-y-1.5">
                      <div className="text-[8px] text-zinc-500 font-bold uppercase tracking-wider">Saved Bookmark Jumps ({bookmarks.length})</div>
                      <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto custom-scrollbar">
                        {bookmarks.map((bm, idx) => (
                          <div 
                            key={idx}
                            className="flex items-center gap-1.5 bg-white/5 border border-white/5 hover:border-indigo-500/50 hover:bg-indigo-950/20 px-2 py-1 rounded transition-all font-mono text-[9px]"
                          >
                            <button
                              onClick={() => {
                                if (internalRef.current) {
                                  internalRef.current.currentTime = bm.time;
                                  setCurrentTime(bm.time);
                                }
                              }}
                              className="text-zinc-300 hover:text-white font-semibold flex items-center gap-1"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                              <span>{formatTime(bm.time)}</span>
                            </button>
                            <button
                              onClick={() => {
                                if (onDeleteBookmark) onDeleteBookmark(bm.time);
                              }}
                              className="ml-1 text-[10px] text-zinc-500 hover:text-red-400 font-black px-0.5"
                              title="Delete bookmark"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
              
              {!isFullscreen && interfaceStyle === 'retro' && (
                <div className="mt-4 p-4 bg-[#2a2b2f] border-t-4 border-[#121213] w-full flex justify-around">
                  <div className="flex flex-col items-center gap-2">
                    <span className="text-[8px] font-black text-zinc-400 uppercase">Tuning</span>
                    <div className="w-12 h-12 rounded-full bg-zinc-800 border-2 border-zinc-950 shadow-xl" />
                  </div>
                  <div className="bg-[#0c0d10] border-2 border-[#121213] p-3 shadow-inner">
                    <span className="text-[7px] text-zinc-500 font-black uppercase">Carrier</span>
                    <div className="text-xl font-mono font-bold text-amber-500">{(retryKey * 1.5 + 88.5).toFixed(1)}</div>
                  </div>
                </div>
              )}
            </div>
            
            {!isFullscreen && channel && (
              <div className="mt-4 p-4 bg-zinc-900/20 border border-white/5 space-y-4">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-black p-1">{channel.logo && <img src={channel.logo} className="w-full h-full object-contain" referrerPolicy="no-referrer" />}</div>
                    <div>
                      <h1 className="text-lg font-bold text-white">{channel.name}</h1>
                      <span className="text-[10px] text-indigo-400 uppercase font-bold">{channel.group}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => navigator.clipboard.writeText(url)} className="px-4 py-2 bg-indigo-600 text-white text-[10px] font-bold uppercase">Copy Link</button>
                  </div>
                </div>
                <div className="p-3 bg-black/40 border border-white/5">
                   <p className="text-xs text-zinc-400 italic">{channelDescription || "Loading description..."}</p>
                </div>
              </div>
            )}
          </div>

          {!isFullscreen && interfaceStyle !== 'modern' && (
            <div className={`xl:col-span-1 p-4 flex flex-col space-y-4 font-mono ${interfaceStyle === 'cyberpunk' ? 'bg-[#0c0d12]/90 border-2 border-[#05d9e8]/30' : 'bg-[#141416] border-2 border-[#232325]'}`}>
              <div className="border-b border-zinc-800 pb-2 flex justify-between">
                <span className={`${interfaceStyle === 'cyberpunk' ? 'text-[#05d9e8]' : 'text-indigo-500'} text-[10px] font-black uppercase`}>Diagnostic</span>
                <div className={`w-2 h-2 ${isTvPowerOn ? 'bg-emerald-500' : 'bg-zinc-800'}`} />
              </div>
              <div className="space-y-2">
                <div className="text-[9px] text-zinc-500 uppercase">Resolution: <span className="text-white">{stats.resolution || 'N/A'}</span></div>
                <div className="text-[9px] text-zinc-500 uppercase">Bitrate: <span className="text-white">{stats.bitrate || 'N/A'}</span></div>
                <div className="text-[9px] text-zinc-500 uppercase">Buffer: <span className="text-emerald-500">{stats.bufferHealth?.toFixed(1)}s</span></div>
              </div>
              <div className="h-24 bg-black/50 border border-white/5 p-1 overflow-hidden">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={latencyHistory}>
                    <Area type="monotone" dataKey="latency" stroke={interfaceStyle === 'cyberpunk' ? "#05d9e8" : "#00ff66"} fill={interfaceStyle === 'cyberpunk' ? "#05d9e833" : "#00ff6633"} strokeWidth={1} isAnimationActive={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-col gap-1 text-[8px]">
                {cyberLogs.slice(-4).map((log, i) => <div key={i} className="text-zinc-500 truncate">{log}</div>)}
              </div>
              <button onClick={() => setIsTvPowerOn(!isTvPowerOn)} className={`w-full py-2 border-2 ${isTvPowerOn ? 'bg-red-950/20 border-red-500 text-red-500' : 'bg-zinc-800 border-zinc-600 text-zinc-400'} text-[10px] font-black uppercase`}>Power</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

VideoPlayer.displayName = 'VideoPlayer';
export default VideoPlayer;

import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, Sliders, LayoutGrid, List as ListIcon, Loader2, AlertCircle, 
  Tv, ChevronLeft, ChevronRight, History, Trash2, X, Sparkles, CornerDownLeft,
  Globe, Folder, Languages, RotateCcw, Filter, ChevronDown
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ChannelCard from './ChannelCard';
import { Channel } from '../types';

interface ChannelGridProps {
  channels: Channel[];
  allChannels?: Channel[]; // Full list of channels for auto-complete/suggestions
  loading: boolean;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  selectedChannel: Channel | null;
  onSelectChannel: (channel: Channel) => void;
  onShowDetails: (channel: Channel) => void;
  viewMode: 'grid' | 'list';
  setViewMode: (mode: 'grid' | 'list') => void;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  countryFilter?: string;
  setCountryFilter?: (country: string) => void;
  countryOptions?: string[];
  categoryFilter?: string;
  setCategoryFilter?: (category: string) => void;
  categoryOptions?: string[];
  languageFilter?: string;
  setLanguageFilter?: (language: string) => void;
  languageOptions?: string[];
  activeMode?: string;
  setActiveMode?: (mode: string) => void;
  onResetFilters?: () => void;
  sortOrder?: 'default' | 'name' | 'category' | 'country' | 'rating';
  setSortOrder?: (order: 'default' | 'name' | 'category' | 'country' | 'rating') => void;
}

const ChannelGrid: React.FC<ChannelGridProps> = ({
  channels,
  allChannels = [],
  loading,
  searchQuery,
  setSearchQuery,
  selectedChannel,
  onSelectChannel,
  onShowDetails,
  viewMode,
  setViewMode,
  currentPage,
  totalPages,
  onPageChange,
  countryFilter = 'All',
  setCountryFilter,
  countryOptions = [],
  categoryFilter = 'All',
  setCategoryFilter,
  categoryOptions = [],
  languageFilter = 'All',
  setLanguageFilter,
  languageOptions = [],
  activeMode = 'all',
  setActiveMode,
  onResetFilters,
  sortOrder = 'default',
  setSortOrder
}) => {
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('iptv_recent_searches');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isFocused, setIsFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Reset active suggestion selection when query or focus changes
  useEffect(() => {
    setActiveIndex(-1);
  }, [searchQuery, isFocused]);

  const addRecentSearch = (term: string) => {
    const trimmed = term.trim();
    if (!trimmed) return;
    setRecentSearches((prev) => {
      const filtered = prev.filter((item) => item.toLowerCase() !== trimmed.toLowerCase());
      const updated = [trimmed, ...filtered].slice(0, 10);
      localStorage.setItem('iptv_recent_searches', JSON.stringify(updated));
      return updated;
    });
  };

  const removeRecentSearch = (term: string) => {
    setRecentSearches((prev) => {
      const updated = prev.filter((item) => item !== term);
      localStorage.setItem('iptv_recent_searches', JSON.stringify(updated));
      return updated;
    });
  };

  const clearAllRecentSearches = () => {
    setRecentSearches([]);
    localStorage.removeItem('iptv_recent_searches');
  };

  // Generate dynamic type-ahead suggestions
  const suggestions = React.useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return [];

    const list: { text: string; type: 'history' | 'channel' | 'category' }[] = [];

    // 1. Match against recent searches (excluding exact same match)
    const matchedRecent = recentSearches
      .filter((term) => term.toLowerCase().includes(query) && term.toLowerCase() !== query)
      .slice(0, 3);
    matchedRecent.forEach((term) => {
      list.push({ text: term, type: 'history' });
    });

    // 2. Match against group/categories
    if (allChannels && allChannels.length > 0) {
      const categories = Array.from(new Set(allChannels.map((c) => c.group || '')))
        .filter((g) => g && g.toLowerCase().includes(query))
        .slice(0, 2);
      categories.forEach((cat) => {
        list.push({ text: cat, type: 'category' });
      });
    }

    // 3. Match against popular channel names
    if (allChannels && allChannels.length > 0) {
      const channelMatches = allChannels
        .filter((c) => c.name && c.name.toLowerCase().includes(query))
        .map((c) => c.name);

      // Sort matches: startsWith query first, then shorter names
      const uniqueChannelMatches = Array.from(new Set(channelMatches)).sort((a, b) => {
        const aStarts = a.toLowerCase().startsWith(query);
        const bStarts = b.toLowerCase().startsWith(query);
        if (aStarts && !bStarts) return -1;
        if (!aStarts && bStarts) return 1;
        return a.length - b.length;
      });

      uniqueChannelMatches.slice(0, 6).forEach((name) => {
        // Avoid adding duplicates (e.g. if category name matches channel name exactly)
        if (!list.some((item) => item.text.toLowerCase() === name.toLowerCase())) {
          list.push({ text: name, type: 'channel' });
        }
      });
    }

    return list.slice(0, 8); // Limit to top 8 suggestions
  }, [searchQuery, recentSearches, allChannels]);

  const handleSelectSuggestion = (term: string) => {
    setSearchQuery(term);
    addRecentSearch(term);
    setIsFocused(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev > -1 ? prev - 1 : -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex >= 0 && activeIndex < suggestions.length) {
        handleSelectSuggestion(suggestions[activeIndex].text);
      } else {
        addRecentSearch(searchQuery);
        setIsFocused(false);
        (e.target as HTMLInputElement).blur();
      }
    } else if (e.key === 'Escape') {
      setIsFocused(false);
      (e.target as HTMLInputElement).blur();
    }
  };

  const handleSelectRecent = (term: string) => {
    setSearchQuery(term);
    addRecentSearch(term);
    setIsFocused(false);
  };

  const handleSelectChannel = (channel: Channel) => {
    if (searchQuery.trim()) {
      addRecentSearch(searchQuery);
    }
    onSelectChannel(channel);
  };

  const handleShowDetails = (channel: Channel) => {
    if (searchQuery.trim()) {
      addRecentSearch(searchQuery);
    }
    onShowDetails(channel);
  };

  const highlightMatch = (text: string, query: string) => {
    if (!query) return <span>{text}</span>;
    // Split and highlight
    const parts = text.split(new RegExp(`(${query.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')})`, 'gi'));
    return (
      <span>
        {parts.map((part, i) =>
          part.toLowerCase() === query.toLowerCase() ? (
            <mark key={i} className="bg-indigo-500/35 text-indigo-200 rounded px-1 font-semibold normal-case">
              {part}
            </mark>
          ) : (
            <span key={i}>{part}</span>
          )
        )}
      </span>
    );
  };

  const popularSuggestions = ["News", "Sports", "Movies", "Documentary", "Music", "Action", "Espanol", "USA"];

  const hasActiveFilters = countryFilter !== 'All' || categoryFilter !== 'All' || languageFilter !== 'All' || searchQuery.trim() !== '';

  return (
    <div className="flex flex-col h-full bg-[#0a0a0c]">
      {/* Header / Search & Filter Panel */}
      <div className="p-4 sm:p-5 border-b border-white/5 space-y-3.5 bg-[#09090d]">
        {/* Row 1: Search Bar & View Mode Toggle */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1" ref={containerRef}>
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              placeholder="Search by channel name..."
              value={searchQuery}
              onFocus={() => setIsFocused(true)}
              onKeyDown={handleKeyDown}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pl-10 pr-9 text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white p-0.5 rounded-md hover:bg-white/10 transition-colors"
                title="Clear search query"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Suggestions & History Dropdown */}
            <AnimatePresence>
              {isFocused && (
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.98 }}
                  transition={{ duration: 0.15, ease: 'easeOut' }}
                  className="absolute left-0 right-0 top-full mt-2 z-50 bg-[#0d0d12]/95 border border-white/10 rounded-2xl shadow-2xl backdrop-blur-xl p-4 overflow-hidden"
                  onMouseDown={(e) => e.preventDefault()} // Keep input focused on clicks
                >
                  {searchQuery.trim() === '' ? (
                    // Default State: Recent searches & popular suggestions
                    <div className="space-y-4">
                      {/* Recent Searches Section */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                          <span className="flex items-center gap-1.5">
                            <History className="w-3.5 h-3.5 text-indigo-400" />
                            Recent Searches
                          </span>
                          {recentSearches.length > 0 && (
                            <button
                              onClick={clearAllRecentSearches}
                              className="text-zinc-500 hover:text-red-400 transition-colors flex items-center gap-1 text-[10px] uppercase tracking-wider font-semibold"
                            >
                              <Trash2 className="w-3 h-3" />
                              Clear All
                            </button>
                          )}
                        </div>

                        {recentSearches.length === 0 ? (
                          <p className="text-[11px] text-zinc-500 leading-relaxed font-sans px-1">
                            No past queries yet. Try typing a channel name above or select a filter.
                          </p>
                        ) : (
                          <div className="max-h-48 overflow-y-auto space-y-1.5 custom-scrollbar pr-1">
                            {recentSearches.map((term, i) => (
                              <div
                                key={term + i}
                                className="flex items-center justify-between group hover:bg-white/5 px-2.5 py-1.5 rounded-xl transition-all cursor-pointer"
                                onClick={() => handleSelectRecent(term)}
                              >
                                <span className="text-xs text-zinc-300 group-hover:text-white transition-colors truncate flex items-center gap-2">
                                  <History className="w-3 h-3 text-zinc-600 group-hover:text-indigo-400 transition-colors" />
                                  {term}
                                </span>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    removeRecentSearch(term);
                                  }}
                                  className="p-1 rounded-lg text-zinc-600 hover:text-red-400 hover:bg-white/5 opacity-0 group-hover:opacity-100 transition-all"
                                  title="Delete query"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Popular Suggestions Section */}
                      <div className="pt-3 border-t border-white/5 space-y-2.5">
                        <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                          Popular Categories
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {popularSuggestions.map((suggest) => (
                            <button
                              key={suggest}
                              onClick={() => handleSelectRecent(suggest)}
                              className="px-2.5 py-1 rounded-xl bg-white/5 hover:bg-indigo-600/20 hover:text-indigo-300 border border-white/5 hover:border-indigo-500/20 text-[10px] font-semibold text-zinc-400 transition-all"
                            >
                              {suggest}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    // Type-ahead autocomplete suggestions
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                        <span className="flex items-center gap-1.5">
                          <Search className="w-3.5 h-3.5 text-indigo-400" />
                          Suggestions
                        </span>
                        <span className="text-[9px] font-mono font-normal text-zinc-600 lowercase">
                          ↑↓ to navigate · enter to select
                        </span>
                      </div>

                      {suggestions.length === 0 ? (
                        <p className="text-[11px] text-zinc-500 leading-relaxed font-sans px-1">
                          No quick suggestions. Press Enter to search "{searchQuery}"
                        </p>
                      ) : (
                        <div className="max-h-64 overflow-y-auto space-y-1 custom-scrollbar pr-1">
                          {suggestions.map((item, i) => {
                            const isSelected = i === activeIndex;
                            return (
                              <div
                                key={item.text + i}
                                className={`flex items-center justify-between px-3 py-2 rounded-xl transition-all cursor-pointer ${
                                  isSelected
                                    ? 'bg-indigo-600/20 border border-indigo-500/30 text-white'
                                    : 'border border-transparent hover:bg-white/5 text-zinc-300'
                                }`}
                                onClick={() => handleSelectSuggestion(item.text)}
                                onMouseEnter={() => setActiveIndex(i)}
                              >
                                <span className="text-xs truncate flex items-center gap-2.5">
                                  {item.type === 'history' && (
                                    <History className={`w-3.5 h-3.5 ${isSelected ? 'text-indigo-400' : 'text-zinc-500'}`} />
                                  )}
                                  {item.type === 'category' && (
                                    <Sparkles className={`w-3.5 h-3.5 ${isSelected ? 'text-amber-400' : 'text-zinc-500'}`} />
                                  )}
                                  {item.type === 'channel' && (
                                    <Tv className={`w-3.5 h-3.5 ${isSelected ? 'text-teal-400' : 'text-zinc-500'}`} />
                                  )}
                                  {highlightMatch(item.text, searchQuery)}
                                </span>
                                <div className="flex items-center gap-2">
                                  <span className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded ${
                                    item.type === 'history'
                                      ? 'bg-indigo-500/10 text-indigo-400/80'
                                      : item.type === 'category'
                                      ? 'bg-amber-500/10 text-amber-400/80'
                                      : 'bg-teal-500/10 text-teal-400/80'
                                  }`}>
                                    {item.type === 'history' ? 'history' : item.type === 'category' ? 'category' : 'channel'}
                                  </span>
                                  {isSelected && (
                                    <CornerDownLeft className="w-3 h-3 text-zinc-400 animate-pulse" />
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* View Mode Switcher */}
          <div className="flex items-center gap-1 bg-white/5 border border-white/10 p-1 rounded-xl shrink-0">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-indigo-600 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
              title="Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg transition-all ${viewMode === 'list' ? 'bg-indigo-600 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
              title="List View"
            >
              <ListIcon className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Row 2: Modes Tab Navigation */}
        {setActiveMode && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 border-t border-b border-white/5">
            {[
              { id: 'all', label: 'All Channels', icon: Tv },
              { id: 'modes', label: 'Modes', icon: Sliders },
              { id: 'country', label: 'By Country', icon: Globe },
              { id: 'category', label: 'By Category', icon: Folder },
              { id: 'language', label: 'By Language', icon: Languages }
            ].map((tab) => {
              const isActive = activeMode === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveMode(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                      : 'bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10 border border-white/5'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Row 3: Filter Dropdowns (Country, Category, Language, Sort By) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {/* Country Filter */}
          <div className="relative">
            <Globe className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-indigo-400 pointer-events-none" />
            <select
              value={countryFilter}
              onChange={(e) => setCountryFilter?.(e.target.value)}
              className="w-full bg-zinc-900/90 border border-white/10 rounded-xl py-2 pl-8 pr-6 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500/60 transition-all appearance-none cursor-pointer"
            >
              <option value="All">All Countries</option>
              {countryOptions.map((c, idx) => (
                <option key={`${c}-${idx}`} value={c}>{c}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-zinc-500 pointer-events-none" />
          </div>

          {/* Category Filter */}
          <div className="relative">
            <Folder className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-amber-400 pointer-events-none" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter?.(e.target.value)}
              className="w-full bg-zinc-900/90 border border-white/10 rounded-xl py-2 pl-8 pr-6 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500/60 transition-all appearance-none cursor-pointer"
            >
              <option value="All">All Categories</option>
              {categoryOptions.map((cat, idx) => (
                <option key={`${cat}-${idx}`} value={cat}>{cat}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-zinc-500 pointer-events-none" />
          </div>

          {/* Language Filter */}
          <div className="relative">
            <Languages className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-teal-400 pointer-events-none" />
            <select
              value={languageFilter}
              onChange={(e) => setLanguageFilter?.(e.target.value)}
              className="w-full bg-zinc-900/90 border border-white/10 rounded-xl py-2 pl-8 pr-6 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500/60 transition-all appearance-none cursor-pointer"
            >
              <option value="All">All Languages</option>
              {languageOptions.map((lang, idx) => (
                <option key={`${lang}-${idx}`} value={lang}>{lang}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-zinc-500 pointer-events-none" />
          </div>

          {/* Sort By Selector */}
          <div className="relative">
            <Sliders className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-purple-400 pointer-events-none" />
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder?.(e.target.value as any)}
              className="w-full bg-zinc-900/90 border border-white/10 rounded-xl py-2 pl-8 pr-6 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500/60 transition-all appearance-none cursor-pointer"
            >
              <option value="default">Default Order</option>
              <option value="name">Sort by Name</option>
              <option value="category">Sort by Category</option>
              <option value="country">Sort by Country</option>
              <option value="rating">★ Sort by Rating (High → Low)</option>
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-zinc-500 pointer-events-none" />
          </div>
        </div>

        {/* Row 4: Active Filter Badges & Reset Button */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider flex items-center gap-1">
              <Filter className="w-3 h-3 text-indigo-400" />
              Active:
            </span>
            {countryFilter !== 'All' && (
              <span className="inline-flex items-center gap-1 text-[10px] bg-indigo-500/15 text-indigo-300 border border-indigo-500/20 px-2 py-0.5 rounded-md">
                Country: {countryFilter}
                <button onClick={() => setCountryFilter?.('All')} className="hover:text-white">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {categoryFilter !== 'All' && (
              <span className="inline-flex items-center gap-1 text-[10px] bg-amber-500/15 text-amber-300 border border-amber-500/20 px-2 py-0.5 rounded-md">
                Category: {categoryFilter}
                <button onClick={() => setCategoryFilter?.('All')} className="hover:text-white">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {languageFilter !== 'All' && (
              <span className="inline-flex items-center gap-1 text-[10px] bg-teal-500/15 text-teal-300 border border-teal-500/20 px-2 py-0.5 rounded-md">
                Language: {languageFilter}
                <button onClick={() => setLanguageFilter?.('All')} className="hover:text-white">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {searchQuery && (
              <span className="inline-flex items-center gap-1 text-[10px] bg-purple-500/15 text-purple-300 border border-purple-500/20 px-2 py-0.5 rounded-md">
                Name: "{searchQuery}"
                <button onClick={() => setSearchQuery('')} className="hover:text-white">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {onResetFilters && (
              <button
                onClick={onResetFilters}
                className="inline-flex items-center gap-1 text-[10px] font-bold text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 px-2 py-0.5 rounded-md transition-all ml-auto"
              >
                <RotateCcw className="w-3 h-3" />
                Reset All
              </button>
            )}
          </div>
        )}

        <div className="flex items-center gap-4 text-[10px] font-mono text-zinc-500 uppercase tracking-widest overflow-x-auto no-scrollbar pb-2">
          <span>Results: {channels.length}</span>
          <span className="w-1 h-1 rounded-full bg-zinc-700" />
          <span>Page: {currentPage} / {totalPages}</span>
        </div>
      </div>

      {/* Grid Content */}
      <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
        {loading ? (
          <div className="h-full flex flex-col items-center justify-center space-y-4 text-zinc-500">
            <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
            <p className="text-sm font-medium animate-pulse">Initializing carrier synchronization...</p>
          </div>
        ) : channels.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center space-y-4 text-zinc-600">
            <AlertCircle className="w-12 h-12 opacity-20" />
            <p className="text-sm font-medium">No signals detected for current parameters</p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-4">
            <AnimatePresence mode="popLayout">
              {channels.map((channel, idx) => (
                <ChannelCard
                  key={channel.id || `${channel.url}_${channel.name}_${idx}`}
                  channel={channel}
                  isSelected={selectedChannel?.url === channel.url}
                  onSelect={handleSelectChannel}
                  onShowDetails={handleShowDetails}
                />
              ))}
            </AnimatePresence>
          </div>
        ) : (
          <div className="space-y-2">
            <AnimatePresence mode="popLayout">
              {channels.map((channel, idx) => (
                <motion.button
                  key={channel.id || `${channel.url}_${channel.name}_${idx}`}
                  layout
                  transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  onClick={() => handleSelectChannel(channel)}
                  className={`w-full flex items-center gap-4 p-3 rounded-xl border transition-all ${
                    selectedChannel?.url === channel.url 
                      ? 'bg-indigo-600/10 border-indigo-500/30 text-white' 
                      : 'bg-white/5 border-white/5 text-zinc-400 hover:bg-white/10 hover:border-white/10 hover:text-white'
                  }`}
                >
                  <div className="w-10 h-10 bg-black/40 rounded-lg flex items-center justify-center overflow-hidden flex-shrink-0 p-1">
                    {channel.logo ? (
                      <img src={channel.logo} alt="" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                    ) : (
                      <Tv className="w-5 h-5 text-zinc-700" />
                    )}
                  </div>
                  <div className="flex-1 text-left min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-xs font-medium truncate">{channel.name}</h3>
                    </div>
                    <p className="text-[10px] uppercase text-zinc-500 font-mono">{channel.group}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0 ml-auto">
                    <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-red-500/15 border border-red-500/30 text-red-400 text-[9px] font-bold tracking-wider uppercase">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                      </span>
                      <span>LIVE</span>
                    </div>
                  </div>
                </motion.button>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="p-4 border-t border-white/5 flex items-center justify-between gap-4 bg-black/20">
          <button
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            className="p-2 text-zinc-500 hover:text-white disabled:opacity-20 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">
            {currentPage} of {totalPages}
          </span>
          <button
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
            className="p-2 text-zinc-500 hover:text-white disabled:opacity-20 transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
};

export default ChannelGrid;

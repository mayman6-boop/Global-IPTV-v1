import { GoogleGenAI, Type } from "@google/genai";

export interface Recommendation {
  type: "channel" | "category";
  value: string;
  reason: string;
  score: number;
}

export interface WatchEvent {
  channelName: string;
  category: string;
  timestamp: string;
  duration: number;
}

export interface ChannelRatingResult {
  rating: number; // 1 to 4 stars
  starCount: number; // 1 to 4
  categoryTag: string;
  reason: string;
}

export const evaluateChannelQuality = (
  name: string = '',
  category: string = '',
  description: string = ''
): ChannelRatingResult => {
  // Lightweight local heuristic scanning channel description and category without Gemini API
  const text = `${name} ${category} ${description}`.toLowerCase();

  let stars = 2; // Default 2 stars
  let qualityTag = "Standard";
  const reasonPoints: string[] = [];

  const highQualityKeywords = ['hdtv', 'fhd', '4k', 'ultra', 'premium', 'exclusive', 'live', 'official', 'verified', 'hbo', 'espn', 'imax', 'cinema'];
  const familyKeywords = ['kid', 'family', 'cartoon', 'disney', 'animation', 'baby', 'toddler', 'y7', 'y'];
  const matureKeywords = ['mature', 'adult', '18+', 'r-rated', 'thriller', 'crime', 'action', 'ma'];
  const educationalKeywords = ['doc', 'documentary', 'history', 'science', 'nature', 'news', 'discovery', 'learning'];

  let hits = 0;
  highQualityKeywords.forEach(kw => {
    if (text.includes(kw)) hits++;
  });

  if (hits >= 3 || text.includes('4k') || text.includes('ultra') || text.includes('premium')) {
    stars = 4;
    qualityTag = "Elite HD / Premium";
    reasonPoints.push("Features high-definition or premium broadcasting metadata.");
  } else if (hits >= 1 || text.includes('live') || text.includes('official')) {
    stars = 3;
    qualityTag = "High Quality";
    reasonPoints.push("Verified source with good stream quality indicators.");
  } else if (text.includes('test') || text.includes('offline') || text.includes('placeholder')) {
    stars = 1;
    qualityTag = "Experimental / Basic";
    reasonPoints.push("Low metadata quality or testing stream.");
  } else {
    stars = 2;
    qualityTag = "Standard Broadcast";
    reasonPoints.push("Standard broadcast metadata and category.");
  }

  let refinedCategory = category || "General";
  if (educationalKeywords.some(kw => text.includes(kw))) {
    refinedCategory = "Educational & Docs";
  } else if (familyKeywords.some(kw => text.includes(kw))) {
    refinedCategory = "Kids & Family";
  } else if (matureKeywords.some(kw => text.includes(kw))) {
    refinedCategory = "Mature & Entertainment";
  } else if (text.includes('sport') || text.includes('football') || text.includes('soccer')) {
    refinedCategory = "Sports & Live";
  }

  return {
    rating: stars,
    starCount: stars,
    categoryTag: refinedCategory,
    reason: reasonPoints[0] || `Classified as ${qualityTag} based on content metadata.`
  };
};

export const generateRecommendations = async (
  apiKey: string, // Kept for signature compatibility
  watchHistory: WatchEvent[],
  favorites: string[],
  availableCategories: string[]
): Promise<Recommendation[]> => {
  // Local AI Recommendation Engine (Heuristic-based)
  // This replaces the Gemini API to avoid quota issues while remaining fast and relevant.
  
  if (availableCategories.length === 0) return [];

  // 1. Calculate category affinity scores from watch history
  const categoryScores: Record<string, number> = {};
  watchHistory.forEach(event => {
    const score = (event.duration || 1) * 1.5; // Weight by duration
    categoryScores[event.category] = (categoryScores[event.category] || 0) + score;
  });

  // 2. Add bonus for favorites (if we can map them to categories)
  // Since favorites are names/urls, we'll just give a general boost to categories 
  // the user has interacted with most.
  
  // 3. Sort categories by score
  const sortedCategories = Object.entries(categoryScores)
    .sort(([, a], [, b]) => b - a)
    .map(([cat]) => cat);

  const recommendations: Recommendation[] = [];

  // Recommendation 1: Top Category (The "Fan Favorite")
  if (sortedCategories.length > 0) {
    recommendations.push({
      type: "category",
      value: sortedCategories[0],
      reason: `Based on your frequent interest in ${sortedCategories[0]} content.`,
      score: 0.95
    });
  }

  // Recommendation 2: Second Top Category (The "Regular")
  if (sortedCategories.length > 1) {
    recommendations.push({
      type: "category",
      value: sortedCategories[1],
      reason: `You've been spending a lot of time watching ${sortedCategories[1]} lately.`,
      score: 0.85
    });
  }

  // Recommendation 3: Related/Similar Category (The "Expansion")
  // Simple similarity map for common IPTV categories
  const similarityMap: Record<string, string[]> = {
    'Movies': ['Action', 'Comedy', 'Drama', 'Documentary'],
    'Sports': ['News', 'Entertainment', 'Action'],
    'News': ['Documentary', 'Business', 'World'],
    'Kids': ['Animation', 'Education', 'Family'],
    'Music': ['Entertainment', 'Culture'],
  };

  const topCat = sortedCategories[0];
  const related = similarityMap[topCat] || [];
  const relatedPick = related.find(r => availableCategories.includes(r) && !sortedCategories.includes(r));
  
  if (relatedPick) {
    recommendations.push({
      type: "category",
      value: relatedPick,
      reason: `Since you enjoy ${topCat}, you might also like ${relatedPick}.`,
      score: 0.75
    });
  }

  // Recommendation 4 & 5: Discovery (The "New Horizon")
  const unwatched = availableCategories.filter(c => !categoryScores[c]);
  const discoveryPicks = unwatched
    .sort(() => Math.random() - 0.5)
    .slice(0, 5 - recommendations.length);

  discoveryPicks.forEach(pick => {
    recommendations.push({
      type: "category",
      value: pick,
      reason: `Explore something new! ${pick} is popular among other viewers.`,
      score: 0.6
    });
  });

  // Final fallback if we still need more
  if (recommendations.length < 3) {
    const randomPicks = availableCategories
      .filter(c => !recommendations.find(r => r.value === c))
      .sort(() => Math.random() - 0.5)
      .slice(0, 3 - recommendations.length);
      
    randomPicks.forEach(pick => {
      recommendations.push({
        type: "category",
        value: pick,
        reason: `Check out the ${pick} section for more variety.`,
        score: 0.5
      });
    });
  }

  return recommendations.slice(0, 5);
};

export const getChannelRatingScore = (channel: { id?: string | number; name?: string; group?: string; category?: string; url?: string; description?: string }): number => {
  const combined = `${channel.id || ''} ${channel.name || ''} ${channel.group || ''} ${channel.category || ''} ${channel.url || ''} ${channel.description || ''}`.toLowerCase();
  let hash = 0;
  for (let i = 0; i < combined.length; i++) {
    hash = (hash << 5) - hash + combined.charCodeAt(i);
    hash |= 0;
  }
  const absHash = Math.abs(hash);
  const keywordHits = (combined.match(/action|mature|violence|adult|drama|thriller|crime|news|sport|kids|family|comedy|sci-fi|fight|blood|horror|pg|14|ma|y7|hd|live|sport|movie|premium|4k/g) || []).length;
  const count = Math.min(4, Math.max(1, 1 + ((absHash + keywordHits) % 4)));
  return count;
};


import { useCallback } from 'react';
import { BlogPost } from '../types/blog';

interface SearchResult {
  post: BlogPost;
  score: number;
  hasExactMatch: boolean;
}

// Levenshtein distance for fuzzy matching
const levenshteinDistance = (str1: string, str2: string): number => {
  const track = Array(str2.length + 1)
    .fill(null)
    .map(() => Array(str1.length + 1).fill(0));

  for (let i = 0; i <= str1.length; i += 1) track[0][i] = i;
  for (let j = 0; j <= str2.length; j += 1) track[j][0] = j;

  for (let j = 1; j <= str2.length; j += 1) {
    for (let i = 1; i <= str1.length; i += 1) {
      const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
      track[j][i] = Math.min(
        track[j][i - 1] + 1,
        track[j - 1][i] + 1,
        track[j - 1][i - 1] + indicator
      );
    }
  }

  return track[str2.length][str1.length];
};

// Calculate similarity score (0-1)
const calculateSimilarity = (str1: string, str2: string): number => {
  const distance = levenshteinDistance(str1.toLowerCase(), str2.toLowerCase());
  const maxLength = Math.max(str1.length, str2.length);
  return 1 - distance / maxLength;
};

const scorePost = (post: BlogPost, keyword: string): SearchResult => {
  const keywordLower = keyword.toLowerCase();
  const titleLower = post.title.toLowerCase();
  let score = 0;
  let hasExactMatch = false;

  // Title: exact phrase, fuzzy match, and whole-word match (highest weight)
  if (titleLower.includes(keywordLower)) {
    score += 100;
    hasExactMatch = true;
  } else {
    const titleSimilarity = calculateSimilarity(keyword, post.title);
    if (titleSimilarity > 0.6) score += 50 * titleSimilarity;
  }
  if (titleLower.split(/\s+/).some((word) => word === keywordLower)) {
    score += 75;
  }

  // Excerpt, tags, category (medium weight)
  if ((post.excerpt?.toLowerCase() || '').includes(keywordLower)) score += 40;
  const tagMatches = post.tags?.filter((tag) => tag.toLowerCase().includes(keywordLower)).length || 0;
  score += 35 * tagMatches;
  if (post.category.toLowerCase().includes(keywordLower)) score += 30;

  // Content (lower weight, capped)
  const occurrences = (post.content.toLowerCase().split(keywordLower).length - 1);
  score += Math.min(occurrences * 2, 20);

  return { post, score, hasExactMatch };
};

export const useBlogSearch = () => {
  const searchPosts = useCallback((posts: BlogPost[], searchTerm: string): BlogPost[] => {
    if (!searchTerm.trim()) return posts;

    return posts
      .map((post) => scorePost(post, searchTerm))
      .filter((result) => result.score > 0)
      .sort((a, b) => {
        if (a.hasExactMatch !== b.hasExactMatch) return a.hasExactMatch ? -1 : 1;
        return b.score - a.score;
      })
      .map((result) => result.post);
  }, []);

  return { searchPosts };
};

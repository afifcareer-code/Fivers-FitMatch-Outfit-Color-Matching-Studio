import {
  AREA_ITEMS_MAP,
  COLOR_MAP,
  ITEM_MAP,
  OCCASION_MAP,
} from '../data/customizerData';
import type {
  OccasionTheme,
  OutfitArea,
  OutfitScoreResult,
  OutfitState,
} from '../types/customizer';

export type MatchTierLabel =
  | '★★★★★ Best Match'
  | '★★★★☆ Great Match'
  | '★★★☆☆ Good Match'
  | '★★☆☆☆ Fair Match'
  | '★☆☆☆☆ Weak Match';

export function getMatchTierLabel(score: number): MatchTierLabel {
  if (score >= 95) return '★★★★★ Best Match';
  if (score >= 90) return '★★★★☆ Great Match';
  if (score >= 80) return '★★★☆☆ Good Match';
  if (score >= 70) return '★★☆☆☆ Fair Match';
  return '★☆☆☆☆ Weak Match';
}

export interface ColorCategoryScore {
  color: string;
  score: number;
}

/**
 * Deterministic color -> category -> compatible colors -> score matrix.
 * Grounded in classic menswear color theory (navy, neutrals, earth tones, metallic watch pairing).
 */
export const COLOR_COMPATIBILITY_MATRIX: Record<
  string,
  Partial<Record<OutfitArea, ColorCategoryScore[]>>
> = {
  navy: {
    top: [
      { color: 'white', score: 98 },
      { color: 'light-blue', score: 95 },
      { color: 'cream', score: 94 },
      { color: 'off-white', score: 93 },
      { color: 'grey', score: 91 },
    ],
    bottom: [
      { color: 'grey', score: 98 },
      { color: 'beige', score: 97 },
      { color: 'charcoal', score: 95 },
      { color: 'khaki', score: 93 },
      { color: 'black', score: 90 },
    ],
    shoes: [
      { color: 'brown', score: 98 },
      { color: 'white', score: 96 },
      { color: 'dark-brown', score: 95 },
      { color: 'black', score: 94 },
      { color: 'tan', score: 92 },
    ],
    watch: [
      { color: 'silver', score: 97 },
      { color: 'black', score: 94 },
      { color: 'brown', score: 88 },
      { color: 'dark-brown', score: 91 },
      { color: 'navy', score: 86 },
    ],
    bag: [
      { color: 'brown', score: 97 },
      { color: 'black', score: 95 },
      { color: 'tan', score: 93 },
      { color: 'dark-brown', score: 94 },
      { color: 'olive', score: 89 },
    ],
    head: [
      { color: 'beige', score: 95 },
      { color: 'white', score: 93 },
      { color: 'navy', score: 92 },
      { color: 'charcoal', score: 90 },
      { color: 'grey', score: 89 },
    ],
  },
  black: {
    top: [
      { color: 'white', score: 99 },
      { color: 'grey', score: 97 },
      { color: 'navy', score: 96 },
      { color: 'cream', score: 94 },
      { color: 'beige', score: 93 },
      { color: 'olive', score: 91 },
    ],
    bottom: [
      { color: 'charcoal', score: 96 },
      { color: 'grey', score: 95 },
      { color: 'beige', score: 92 },
      { color: 'off-white', score: 91 },
      { color: 'black', score: 90 },
    ],
    shoes: [
      { color: 'white', score: 98 },
      { color: 'brown', score: 96 },
      { color: 'black', score: 94 },
      { color: 'grey', score: 92 },
      { color: 'off-white', score: 93 },
    ],
    watch: [
      { color: 'black', score: 98 },
      { color: 'silver', score: 96 },
      { color: 'charcoal', score: 92 },
      { color: 'grey', score: 90 },
    ],
    bag: [
      { color: 'black', score: 98 },
      { color: 'brown', score: 95 },
      { color: 'charcoal', score: 93 },
      { color: 'grey', score: 90 },
      { color: 'olive', score: 88 },
    ],
    head: [
      { color: 'black', score: 96 },
      { color: 'charcoal', score: 93 },
      { color: 'white', score: 92 },
      { color: 'grey', score: 90 },
    ],
  },
  white: {
    top: [
      { color: 'navy', score: 97 },
      { color: 'olive', score: 94 },
      { color: 'charcoal', score: 93 },
      { color: 'black', score: 92 },
    ],
    bottom: [
      { color: 'navy', score: 98 },
      { color: 'beige', score: 96 },
      { color: 'charcoal', score: 95 },
      { color: 'khaki', score: 94 },
      { color: 'black', score: 93 },
    ],
    shoes: [
      { color: 'brown', score: 96 },
      { color: 'white', score: 95 },
      { color: 'tan', score: 94 },
      { color: 'dark-brown', score: 93 },
      { color: 'black', score: 91 },
    ],
    watch: [
      { color: 'silver', score: 97 },
      { color: 'brown', score: 93 },
      { color: 'black', score: 92 },
      { color: 'dark-brown', score: 91 },
    ],
    bag: [
      { color: 'brown', score: 95 },
      { color: 'tan', score: 94 },
      { color: 'black', score: 92 },
      { color: 'navy', score: 93 },
    ],
    head: [
      { color: 'navy', score: 95 },
      { color: 'beige', score: 93 },
      { color: 'black', score: 92 },
      { color: 'olive', score: 91 },
    ],
  },
  beige: {
    top: [
      { color: 'navy', score: 97 },
      { color: 'white', score: 96 },
      { color: 'olive', score: 95 },
      { color: 'black', score: 92 },
      { color: 'light-blue', score: 93 },
    ],
    bottom: [
      { color: 'navy', score: 96 },
      { color: 'olive', score: 95 },
      { color: 'charcoal', score: 92 },
      { color: 'brown', score: 91 },
    ],
    shoes: [
      { color: 'brown', score: 97 },
      { color: 'white', score: 96 },
      { color: 'tan', score: 95 },
      { color: 'dark-brown', score: 94 },
      { color: 'black', score: 89 },
    ],
    watch: [
      { color: 'brown', score: 96 },
      { color: 'silver', score: 94 },
      { color: 'dark-brown', score: 93 },
      { color: 'tan', score: 92 },
    ],
    bag: [
      { color: 'brown', score: 96 },
      { color: 'tan', score: 95 },
      { color: 'olive', score: 92 },
      { color: 'navy', score: 91 },
    ],
    head: [
      { color: 'olive', score: 94 },
      { color: 'navy', score: 93 },
      { color: 'white', score: 92 },
      { color: 'beige', score: 90 },
    ],
  },
  grey: {
    top: [
      { color: 'navy', score: 97 },
      { color: 'white', score: 96 },
      { color: 'black', score: 95 },
      { color: 'burgundy', score: 92 },
      { color: 'light-blue', score: 93 },
    ],
    bottom: [
      { color: 'navy', score: 97 },
      { color: 'charcoal', score: 95 },
      { color: 'black', score: 94 },
      { color: 'beige', score: 91 },
    ],
    shoes: [
      { color: 'black', score: 96 },
      { color: 'white', score: 95 },
      { color: 'dark-brown', score: 93 },
      { color: 'brown', score: 91 },
    ],
    watch: [
      { color: 'silver', score: 98 },
      { color: 'black', score: 94 },
      { color: 'charcoal', score: 92 },
    ],
    bag: [
      { color: 'black', score: 96 },
      { color: 'charcoal', score: 93 },
      { color: 'navy', score: 92 },
      { color: 'dark-brown', score: 90 },
    ],
    head: [
      { color: 'charcoal', score: 94 },
      { color: 'black', score: 93 },
      { color: 'navy', score: 92 },
      { color: 'white', score: 90 },
    ],
  },
  charcoal: {
    top: [
      { color: 'white', score: 98 },
      { color: 'light-blue', score: 95 },
      { color: 'grey', score: 93 },
      { color: 'cream', score: 93 },
      { color: 'burgundy', score: 94 },
    ],
    bottom: [
      { color: 'grey', score: 95 },
      { color: 'navy', score: 94 },
      { color: 'beige', score: 91 },
      { color: 'black', score: 90 },
    ],
    shoes: [
      { color: 'black', score: 97 },
      { color: 'dark-brown', score: 94 },
      { color: 'white', score: 93 },
      { color: 'burgundy', score: 91 },
    ],
    watch: [
      { color: 'silver', score: 97 },
      { color: 'black', score: 96 },
      { color: 'charcoal', score: 93 },
    ],
    bag: [
      { color: 'black', score: 97 },
      { color: 'dark-brown', score: 93 },
      { color: 'grey', score: 91 },
    ],
    head: [
      { color: 'charcoal', score: 94 },
      { color: 'black', score: 93 },
      { color: 'grey', score: 92 },
      { color: 'camel', score: 90 },
    ],
  },
  olive: {
    top: [
      { color: 'cream', score: 97 },
      { color: 'white', score: 96 },
      { color: 'beige', score: 95 },
      { color: 'black', score: 92 },
      { color: 'navy', score: 91 },
    ],
    bottom: [
      { color: 'beige', score: 97 },
      { color: 'khaki', score: 95 },
      { color: 'cream', score: 95 },
      { color: 'navy', score: 93 },
      { color: 'charcoal', score: 91 },
    ],
    shoes: [
      { color: 'brown', score: 97 },
      { color: 'white', score: 95 },
      { color: 'tan', score: 94 },
      { color: 'dark-brown', score: 94 },
      { color: 'black', score: 90 },
    ],
    watch: [
      { color: 'brown', score: 96 },
      { color: 'dark-brown', score: 94 },
      { color: 'silver', score: 92 },
      { color: 'black', score: 91 },
    ],
    bag: [
      { color: 'brown', score: 96 },
      { color: 'tan', score: 94 },
      { color: 'black', score: 92 },
      { color: 'beige', score: 91 },
    ],
    head: [
      { color: 'beige', score: 95 },
      { color: 'charcoal', score: 92 },
      { color: 'black', score: 91 },
      { color: 'olive', score: 90 },
    ],
  },
  brown: {
    top: [
      { color: 'cream', score: 97 },
      { color: 'white', score: 96 },
      { color: 'navy', score: 96 },
      { color: 'olive', score: 94 },
      { color: 'light-blue', score: 93 },
    ],
    bottom: [
      { color: 'navy', score: 97 },
      { color: 'beige', score: 95 },
      { color: 'grey', score: 93 },
      { color: 'khaki', score: 93 },
      { color: 'charcoal', score: 91 },
    ],
    shoes: [
      { color: 'brown', score: 96 },
      { color: 'dark-brown', score: 95 },
      { color: 'tan', score: 94 },
      { color: 'white', score: 91 },
    ],
    watch: [
      { color: 'brown', score: 97 },
      { color: 'dark-brown', score: 96 },
      { color: 'silver', score: 93 },
      { color: 'tan', score: 92 },
    ],
    bag: [
      { color: 'brown', score: 97 },
      { color: 'dark-brown', score: 96 },
      { color: 'tan', score: 94 },
      { color: 'camel', score: 92 },
    ],
    head: [
      { color: 'beige', score: 94 },
      { color: 'navy', score: 93 },
      { color: 'camel', score: 92 },
      { color: 'olive', score: 91 },
    ],
  },
};

const COLOR_PAIRS: Record<string, Record<string, number>> = {
  white: {
    navy: 98,
    charcoal: 95,
    black: 94,
    beige: 95,
    grey: 93,
    silver: 95,
    olive: 94,
    sage: 93,
    'forest-green': 92,
    brown: 93,
    'dark-brown': 94,
    tan: 93,
    camel: 93,
    khaki: 93,
    burgundy: 90,
    maroon: 89,
    'light-blue': 91,
    'royal-blue': 92,
    'off-white': 88,
    cream: 87,
  },
  'off-white': {
    navy: 96,
    charcoal: 94,
    black: 92,
    beige: 91,
    grey: 92,
    silver: 94,
    olive: 95,
    sage: 94,
    'forest-green': 93,
    brown: 93,
    'dark-brown': 94,
    tan: 92,
    camel: 92,
    khaki: 92,
    burgundy: 90,
    'light-blue': 90,
  },
  cream: {
    olive: 96,
    sage: 94,
    'forest-green': 93,
    navy: 95,
    brown: 94,
    'dark-brown': 95,
    tan: 93,
    camel: 93,
    beige: 90,
    charcoal: 92,
    black: 91,
    grey: 90,
    silver: 92,
    burgundy: 91,
    maroon: 90,
  },
  beige: {
    olive: 97,
    sage: 94,
    'forest-green': 94,
    navy: 96,
    white: 95,
    'off-white': 91,
    black: 90,
    brown: 94,
    'dark-brown': 95,
    tan: 93,
    'light-blue': 93,
    cream: 90,
    charcoal: 91,
    grey: 91,
    silver: 93,
    burgundy: 90,
  },
  silver: {
    navy: 97,
    black: 96,
    charcoal: 96,
    grey: 95,
    white: 95,
    'light-blue': 94,
    olive: 92,
    burgundy: 92,
    beige: 91,
  },
  grey: {
    navy: 97,
    black: 95,
    white: 94,
    silver: 96,
    charcoal: 92,
    'light-blue': 93,
    burgundy: 92,
    maroon: 90,
    'dark-brown': 90,
    brown: 89,
    olive: 90,
    beige: 91,
    'off-white': 92,
  },
  charcoal: {
    white: 97,
    'off-white': 94,
    silver: 96,
    grey: 93,
    burgundy: 94,
    maroon: 92,
    'light-blue': 93,
    navy: 94,
    black: 91,
    cream: 92,
    camel: 93,
    tan: 91,
    'dark-brown': 92,
    brown: 90,
    olive: 91,
  },
  black: {
    white: 97,
    'off-white': 93,
    silver: 96,
    grey: 95,
    charcoal: 93,
    beige: 91,
    olive: 90,
    sage: 89,
    camel: 94,
    tan: 90,
    brown: 88,
    'dark-brown': 87,
    burgundy: 91,
    maroon: 90,
    cream: 91,
    navy: 89,
    'royal-blue': 91,
  },
  'light-blue': {
    navy: 96,
    beige: 94,
    khaki: 93,
    tan: 93,
    charcoal: 93,
    white: 92,
    'dark-brown': 94,
    brown: 93,
    grey: 92,
    silver: 94,
    cream: 92,
  },
  navy: {
    white: 98,
    'off-white': 94,
    grey: 97,
    silver: 97,
    beige: 97,
    charcoal: 95,
    khaki: 94,
    cream: 94,
    'light-blue': 92,
    brown: 96,
    'dark-brown': 96,
    tan: 94,
    camel: 94,
    black: 91,
    burgundy: 92,
    olive: 91,
    sage: 91,
  },
  'royal-blue': {
    white: 96,
    grey: 94,
    charcoal: 94,
    beige: 93,
    khaki: 92,
    black: 92,
    silver: 95,
    brown: 91,
    tan: 91,
  },
  olive: {
    beige: 97,
    cream: 96,
    white: 95,
    'off-white': 95,
    black: 91,
    navy: 91,
    khaki: 93,
    brown: 95,
    'dark-brown': 95,
    tan: 94,
    charcoal: 91,
    grey: 90,
    silver: 92,
  },
  sage: {
    cream: 96,
    white: 95,
    'off-white': 95,
    beige: 94,
    navy: 92,
    charcoal: 92,
    tan: 93,
    brown: 93,
    'dark-brown': 92,
    grey: 91,
  },
  'forest-green': {
    cream: 96,
    beige: 95,
    white: 94,
    khaki: 93,
    tan: 94,
    brown: 94,
    'dark-brown': 93,
    charcoal: 92,
    grey: 91,
    navy: 90,
  },
  tan: {
    navy: 96,
    white: 95,
    'off-white': 94,
    cream: 94,
    olive: 94,
    'forest-green': 94,
    'light-blue': 93,
    charcoal: 91,
    black: 90,
    brown: 93,
    'dark-brown': 92,
    silver: 91,
  },
  khaki: {
    navy: 95,
    white: 95,
    olive: 93,
    'light-blue': 93,
    black: 90,
    brown: 93,
    'dark-brown': 94,
    burgundy: 89,
    charcoal: 91,
    silver: 91,
  },
  camel: {
    black: 95,
    navy: 95,
    white: 94,
    cream: 93,
    charcoal: 93,
    'dark-brown': 93,
    grey: 91,
    olive: 92,
  },
  brown: {
    navy: 96,
    cream: 95,
    beige: 95,
    white: 94,
    olive: 95,
    khaki: 93,
    'light-blue': 93,
    charcoal: 91,
    tan: 93,
    'dark-brown': 94,
    silver: 91,
    black: 88,
  },
  'dark-brown': {
    navy: 96,
    beige: 95,
    cream: 95,
    white: 94,
    'light-blue': 93,
    olive: 94,
    charcoal: 92,
    camel: 92,
    tan: 92,
    brown: 93,
    grey: 90,
    silver: 91,
  },
  burgundy: {
    charcoal: 95,
    navy: 94,
    grey: 93,
    black: 92,
    cream: 92,
    beige: 91,
    white: 90,
    'dark-brown': 91,
    silver: 93,
  },
  maroon: {
    charcoal: 94,
    navy: 93,
    grey: 92,
    black: 92,
    cream: 92,
    beige: 91,
    white: 90,
    silver: 92,
  },
};

const CLASH_PAIRS: Record<string, Record<string, number>> = {
  'royal-blue': { maroon: 54, burgundy: 58, 'forest-green': 56, olive: 60, sage: 66 },
  maroon: { 'royal-blue': 54, 'forest-green': 56, olive: 60, sage: 65, brown: 68 },
  burgundy: { 'royal-blue': 58, 'forest-green': 60, olive: 64, tan: 70 },
  'forest-green': { 'royal-blue': 56, maroon: 56, burgundy: 60 },
  olive: { 'royal-blue': 60, maroon: 60, burgundy: 64 },
};

export function getPairScore(c1: string, c2: string): number {
  if (!c1 || !c2) return 75;
  if (c1 === c2) return 85;
  const clash = CLASH_PAIRS[c1]?.[c2] ?? CLASH_PAIRS[c2]?.[c1];
  if (clash !== undefined) return clash;

  const forward = COLOR_PAIRS[c1]?.[c2];
  const backward = COLOR_PAIRS[c2]?.[c1];
  if (forward !== undefined && backward !== undefined) {
    return Math.round((forward + backward) / 2);
  }
  if (forward !== undefined) return forward;
  if (backward !== undefined) return backward;
  return 70;
}

function getMatrixOrPairScore(
  anchorColorId: string,
  targetCategory: OutfitArea,
  candidateColorId: string,
): number {
  const matrixEntries = COLOR_COMPATIBILITY_MATRIX[anchorColorId]?.[targetCategory];
  if (matrixEntries && matrixEntries.length > 0) {
    const exact = matrixEntries.find((e) => e.color === candidateColorId);
    if (exact) return exact.score;
    const minCurated = Math.min(...matrixEntries.map((e) => e.score));
    return Math.min(minCurated - 2, getPairScore(anchorColorId, candidateColorId));
  }
  return getPairScore(anchorColorId, candidateColorId);
}

/**
 * Picks the best valid garment item in `category` that has an actual PNG asset for `colorId`.
 * Keeps the user's currently equipped garment whenever it supports `colorId`.
 */
export function resolveTargetItemForCategoryColor(
  category: OutfitArea,
  colorId: string,
  currentItemId: string,
  occasion: OccasionTheme,
): { itemId: string; willSwitchPiece: boolean } | null {
  const currentItem = ITEM_MAP[currentItemId];
  if (currentItem && !currentItem.isNoneOption && currentItem.supportedColors.includes(colorId)) {
    return { itemId: currentItem.id, willSwitchPiece: false };
  }

  const occDefaultItemId = OCCASION_MAP[occasion].defaultOutfit[category]?.itemId;
  const occDefaultItem = occDefaultItemId ? ITEM_MAP[occDefaultItemId] : undefined;
  if (
    occDefaultItem &&
    !occDefaultItem.isNoneOption &&
    occDefaultItem.supportedColors.includes(colorId)
  ) {
    return {
      itemId: occDefaultItem.id,
      willSwitchPiece: occDefaultItem.id !== currentItemId,
    };
  }

  const candidates = AREA_ITEMS_MAP[category];
  const matched = candidates.find((item) => item.supportedColors.includes(colorId));
  if (!matched) return null;

  return {
    itemId: matched.id,
    willSwitchPiece: matched.id !== currentItemId,
  };
}

/**
 * Returns every distinct color that has at least one real PNG asset in `category`.
 */
export function getAvailableColorsInCategory(category: OutfitArea): string[] {
  const seen = new Set<string>();
  for (const item of AREA_ITEMS_MAP[category]) {
    for (const colorId of item.supportedColors) {
      if (COLOR_MAP[colorId]) {
        seen.add(colorId);
      }
    }
  }
  return Array.from(seen);
}

export interface CategoryColorRecommendation {
  colorId: string;
  score: number;
  tier: MatchTierLabel;
  targetItemId: string;
  willSwitchPiece: boolean;
  isCurrentlyActive: boolean;
}

export interface CategoryRecommendationGroup {
  category: OutfitArea;
  isMissingPiece: boolean;
  recommendations: CategoryColorRecommendation[];
}

export interface CompleteYourLookResult {
  contextHeadline: string;
  contextSubtitle: string;
  anchorAreas: OutfitArea[];
  groups: CategoryRecommendationGroup[];
}

const AREA_PRIORITY_ORDER: OutfitArea[] = ['top', 'bottom', 'shoes', 'watch', 'bag', 'head'];

const AREA_TITLE_SINGULAR: Record<OutfitArea, string> = {
  head: 'Headwear',
  top: 'Top',
  bottom: 'Bottom',
  shoes: 'Shoes',
  watch: 'Watch',
  bag: 'Bag',
};

/**
 * Contextual multi-item deterministic recommendation engine ("COMPLETE YOUR LOOK").
 * Evaluates current outfit colors (supporting 1-item anchor, 2-item, and 3+ item combinations),
 * omits the active category being customized, and returns top 3-5 asset-verified colors per category.
 */
export function getMatchingRecommendations(
  outfit: OutfitState,
  options: {
    activeArea: OutfitArea;
    occasion: OccasionTheme;
    maxPerCategory?: number;
  },
): CompleteYourLookResult {
  const { activeArea, occasion, maxPerCategory = 5 } = options;
  const occConfig = OCCASION_MAP[occasion];

  const dressedAreas = AREA_PRIORITY_ORDER.filter((area) => {
    const item = ITEM_MAP[outfit[area].itemId];
    return Boolean(item && !item.isNoneOption);
  });

  // Determine anchor items used as matching context
  const activeItem = ITEM_MAP[outfit[activeArea].itemId];
  const activeIsDressed = Boolean(activeItem && !activeItem.isNoneOption);

  // Exclude the currently customized category if it already has an item so user sees
  // recommendations for all OTHER outfit categories (no redundant self-recommendation).
  const targetCategories = AREA_PRIORITY_ORDER.filter((cat) =>
    activeIsDressed ? cat !== activeArea : true,
  );

  // Sort target categories: incomplete/empty categories first, then dressed categories
  targetCategories.sort((a, b) => {
    const aMissing = ITEM_MAP[outfit[a].itemId]?.isNoneOption ? 0 : 1;
    const bMissing = ITEM_MAP[outfit[b].itemId]?.isNoneOption ? 0 : 1;
    if (aMissing !== bMissing) return aMissing - bMissing;
    return AREA_PRIORITY_ORDER.indexOf(a) - AREA_PRIORITY_ORDER.indexOf(b);
  });

  // Build context anchors: prioritize active dressed piece first, then core dressed items
  const anchorAreas: OutfitArea[] = [];
  if (activeIsDressed) {
    anchorAreas.push(activeArea);
  }
  for (const area of dressedAreas) {
    if (!anchorAreas.includes(area)) {
      anchorAreas.push(area);
    }
  }

  let contextHeadline = 'Based on your current outfit';
  let contextSubtitle = `Tailored to ${occConfig.name} palette harmony`;

  if (anchorAreas.length === 0) {
    contextHeadline = 'Start building your look';
    contextSubtitle = `Recommended starter colors for ${occConfig.name} styling`;
  } else if (anchorAreas.length === 1) {
    const a = anchorAreas[0];
    const colName = COLOR_MAP[outfit[a].colorId]?.name ?? outfit[a].colorId;
    contextHeadline = `Based on your ${colName} ${AREA_TITLE_SINGULAR[a]}`;
    contextSubtitle = `Colors that pair cleanly with your ${colName.toLowerCase()} ${AREA_TITLE_SINGULAR[a].toLowerCase()}`;
  } else if (anchorAreas.length === 2) {
    const [a1, a2] = anchorAreas;
    const c1 = COLOR_MAP[outfit[a1].colorId]?.name ?? outfit[a1].colorId;
    const c2 = COLOR_MAP[outfit[a2].colorId]?.name ?? outfit[a2].colorId;
    contextHeadline = `Based on your ${c1} ${AREA_TITLE_SINGULAR[a1]} & ${c2} ${AREA_TITLE_SINGULAR[a2]}`;
    contextSubtitle = 'Based on your current outfit';
  } else {
    const primary = anchorAreas[0];
    const primaryCol = COLOR_MAP[outfit[primary].colorId]?.name ?? outfit[primary].colorId;
    contextHeadline = 'Based on your current outfit';
    contextSubtitle = `Anchored by your ${primaryCol} ${AREA_TITLE_SINGULAR[primary]} and ${anchorAreas.length - 1} active layers`;
  }

  const groups: CategoryRecommendationGroup[] = targetCategories.map((category) => {
    const currentSelection = outfit[category];
    const currentItem = ITEM_MAP[currentSelection.itemId];
    const isMissingPiece = Boolean(!currentItem || currentItem.isNoneOption);
    const availableColors = getAvailableColorsInCategory(category);

    const scored: CategoryColorRecommendation[] = [];

    for (const colorId of availableColors) {
      const resolved = resolveTargetItemForCategoryColor(
        category,
        colorId,
        currentSelection.itemId,
        occasion,
      );
      if (!resolved) continue;

      let combinedScore: number;

      if (anchorAreas.length === 0) {
        // Empty mannequin: score against occasion preferred palette
        const prefIndex = occConfig.preferredColors.indexOf(colorId);
        combinedScore = prefIndex >= 0 ? 96 - prefIndex * 2 : 82;
      } else if (anchorAreas.length === 1) {
        const anchor = anchorAreas[0];
        combinedScore = getMatrixOrPairScore(outfit[anchor].colorId, category, colorId);
      } else {
        // Multi-item combination: weight active customized anchor higher (45%),
        // distribute remaining weight across the other dressed items, plus leather coordination bonus
        let weightedSum = 0;
        let totalWeight = 0;

        anchorAreas.forEach((anchor, idx) => {
          if (anchor === category) return;
          const weight = idx === 0 && activeIsDressed ? 1.5 : 1.0;
          weightedSum += getMatrixOrPairScore(outfit[anchor].colorId, category, colorId) * weight;
          totalWeight += weight;
        });

        combinedScore = totalWeight > 0 ? weightedSum / totalWeight : 84;

        // Subtle occasion + accessories harmony adjustment (keeps deterministic 0-99 bounds)
        if (occConfig.preferredColors.includes(colorId)) {
          combinedScore += 1.5;
        }
        if (
          (category === 'watch' || category === 'bag') &&
          !ITEM_MAP[outfit.shoes.itemId]?.isNoneOption &&
          colorId === outfit.shoes.colorId
        ) {
          combinedScore += 3;
        }
      }

      // Slight tie-breaker preference for staying on the user's current garment piece if compatible
      const finalScore = Math.min(99, Math.max(60, Math.round(combinedScore)));
      const isCurrentlyActive = !isMissingPiece && currentSelection.colorId === colorId;

      scored.push({
        colorId,
        score: finalScore,
        tier: getMatchTierLabel(finalScore),
        targetItemId: resolved.itemId,
        willSwitchPiece: resolved.willSwitchPiece,
        isCurrentlyActive,
      });
    }

    scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      // Prefer keeping current piece on tie
      if (a.willSwitchPiece !== b.willSwitchPiece) return a.willSwitchPiece ? 1 : -1;
      return a.colorId.localeCompare(b.colorId);
    });

    return {
      category,
      isMissingPiece,
      recommendations: scored.slice(0, maxPerCategory),
    };
  });

  return {
    contextHeadline,
    contextSubtitle,
    anchorAreas,
    groups,
  };
}

/**
 * Scores every supported color for the currently active item so users can swap
 * the selected item's own color cleanly right in the Selected Item header.
 */
export function getActiveItemColorOptions(
  activeArea: OutfitArea,
  outfit: OutfitState,
  occasion: OccasionTheme,
): Array<{ colorId: string; score: number; tier: MatchTierLabel }> {
  const item = ITEM_MAP[outfit[activeArea].itemId];
  if (!item || item.isNoneOption) return [];

  const occConfig = OCCASION_MAP[occasion];
  const otherDressed = AREA_PRIORITY_ORDER.filter(
    (area) => area !== activeArea && !ITEM_MAP[outfit[area].itemId]?.isNoneOption,
  );

  const list = item.supportedColors
    .filter((cid) => Boolean(COLOR_MAP[cid]))
    .map((colorId) => {
      let score: number;
      if (otherDressed.length === 0) {
        const idx = occConfig.preferredColors.indexOf(colorId);
        score = idx >= 0 ? 97 - idx * 2 : 85;
      } else {
        const sum = otherDressed.reduce(
          (acc, area) => acc + getMatrixOrPairScore(outfit[area].colorId, activeArea, colorId),
          0,
        );
        score = Math.round(sum / otherDressed.length);
      }
      score = Math.min(99, Math.max(60, score));
      return {
        colorId,
        score,
        tier: getMatchTierLabel(score),
      };
    });

  list.sort((a, b) => b.score - a.score);
  return list;
}

/**
 * Harmonizes empty or secondary outfit pieces around the currently active piece ("STYLE MY LOOK").
 * Evaluates multi-piece coherence across already-settled slots and aligns leather accessories with shoes.
 */
export function styleRemainingOutfit(
  anchorArea: OutfitArea,
  currentOutfit: OutfitState,
  occasion: OccasionTheme,
): OutfitState {
  const occConfig = OCCASION_MAP[occasion];
  const occDefaults = occConfig.defaultOutfit;
  const next: OutfitState = {
    head: { ...currentOutfit.head },
    top: { ...currentOutfit.top },
    bottom: { ...currentOutfit.bottom },
    shoes: { ...currentOutfit.shoes },
    watch: { ...currentOutfit.watch },
    bag: { ...currentOutfit.bag },
  };

  // Fill missing core garments with occasion-appropriate defaults
  const coreAreas: OutfitArea[] = ['top', 'bottom', 'shoes'];
  for (const area of coreAreas) {
    if (ITEM_MAP[next[area].itemId]?.isNoneOption) {
      next[area] = { ...occDefaults[area] };
    }
  }

  const settled: OutfitArea[] = [];
  if (!ITEM_MAP[next[anchorArea].itemId]?.isNoneOption) {
    settled.push(anchorArea);
  }

  const order: OutfitArea[] = ['top', 'bottom', 'shoes', 'watch', 'bag', 'head'];
  for (const area of order) {
    if (area === anchorArea) continue;
    const currentItem = ITEM_MAP[next[area].itemId];
    if (!currentItem || currentItem.isNoneOption) continue;

    let bestColor = currentItem.supportedColors[0];
    let bestScore = -1;

    for (const candidateColor of currentItem.supportedColors) {
      let scoreSum = 0;
      let weightSum = 0;

      if (settled.length === 0) {
        const idx = occConfig.preferredColors.indexOf(candidateColor);
        scoreSum = idx >= 0 ? 96 - idx * 2 : 80;
        weightSum = 1;
      } else {
        for (const sArea of settled) {
          const w = sArea === anchorArea ? 1.6 : 1.0;
          scoreSum += getMatrixOrPairScore(next[sArea].colorId, area, candidateColor) * w;
          weightSum += w;
        }
      }

      let candidateScore = scoreSum / Math.max(1, weightSum);

      if (occConfig.preferredColors.includes(candidateColor)) {
        candidateScore += 1.5;
      }
      // Encourage matching leather watch/bag tones to shoes
      if (
        (area === 'watch' || area === 'bag') &&
        !ITEM_MAP[next.shoes.itemId]?.isNoneOption &&
        candidateColor === next.shoes.colorId
      ) {
        candidateScore += 3.5;
      }
      // Avoid identical monotone top+bottom unless classic black/charcoal/navy
      if (
        (area === 'bottom' && settled.includes('top') && candidateColor === next.top.colorId) ||
        (area === 'top' && settled.includes('bottom') && candidateColor === next.bottom.colorId)
      ) {
        if (!['black', 'charcoal', 'navy'].includes(candidateColor)) {
          candidateScore -= 5;
        }
      }

      if (candidateScore > bestScore) {
        bestScore = candidateScore;
        bestColor = candidateColor;
      }
    }

    next[area] = { ...next[area], colorId: bestColor };
    settled.push(area);
  }

  return next;
}

const BROWN_LEATHER_COLORS = new Set(['brown', 'dark-brown', 'tan', 'camel']);

/**
 * Calculates calibrated overall outfit score (0-100), harmony label, plain-language summary,
 * and actionable occasion formality tip.
 */
export function calculateOutfitScore(
  outfit: OutfitState,
  occasion: OccasionTheme,
): OutfitScoreResult {
  const dressedAreas = AREA_PRIORITY_ORDER.filter(
    (area) => !ITEM_MAP[outfit[area].itemId]?.isNoneOption,
  );

  if (dressedAreas.length === 0) {
    return {
      score: 0,
      label: 'Ready to style',
      summary: 'Select a piece or click any body zone on the studio model to begin.',
      occasionTip: null,
    };
  }

  if (dressedAreas.length === 1) {
    const onlyArea = dressedAreas[0];
    const colName = COLOR_MAP[outfit[onlyArea].colorId]?.name ?? outfit[onlyArea].colorId;
    return {
      score: 76,
      label: 'Anchor piece set',
      summary: `${colName} ${AREA_TITLE_SINGULAR[onlyArea].toLowerCase()} set as your base. Add matching pieces to raise harmony.`,
      occasionTip: null,
    };
  }

  const topActive = !ITEM_MAP[outfit.top.itemId]?.isNoneOption;
  const bottomActive = !ITEM_MAP[outfit.bottom.itemId]?.isNoneOption;
  const shoesActive = !ITEM_MAP[outfit.shoes.itemId]?.isNoneOption;

  let pairSum = 0;
  let pairCount = 0;
  for (let i = 0; i < dressedAreas.length; i++) {
    for (let j = i + 1; j < dressedAreas.length; j++) {
      const a1 = dressedAreas[i];
      const a2 = dressedAreas[j];
      const weight =
        (a1 === 'top' && a2 === 'bottom') || (a1 === 'bottom' && a2 === 'shoes') ? 2.2 : 1.0;
      pairSum += getPairScore(outfit[a1].colorId, outfit[a2].colorId) * weight;
      pairCount += weight;
    }
  }

  let score = pairSum / Math.max(1, pairCount);
  const occConfig = OCCASION_MAP[occasion];

  // Classic menswear 3-color-family rule: too many competing non-neutral hue families reduces cohesion
  const nonNeutralFamilies = new Set<string>();
  for (const area of dressedAreas) {
    const fam = COLOR_MAP[outfit[area].colorId]?.family;
    if (fam && fam !== 'neutrals') {
      nonNeutralFamilies.add(fam);
    }
  }
  if (nonNeutralFamilies.size >= 3) {
    score -= (nonNeutralFamilies.size - 2) * 6;
  }

  // Leather harmony check (black shoes + brown briefcase/leather watch or vice versa)
  if (shoesActive) {
    const shoeColor = outfit.shoes.colorId;
    const shoeIsBrown = BROWN_LEATHER_COLORS.has(shoeColor);
    const shoeIsBlack = shoeColor === 'black';

    for (const accArea of ['watch', 'bag'] as const) {
      const accItem = ITEM_MAP[outfit[accArea].itemId];
      if (!accItem || accItem.isNoneOption) continue;
      if (accItem.id !== 'leather-watch' && accItem.id !== 'briefcase') continue;
      const accColor = outfit[accArea].colorId;
      if ((shoeIsBrown && accColor === 'black') || (shoeIsBlack && BROWN_LEATHER_COLORS.has(accColor))) {
        score -= 4;
      } else if (shoeColor === accColor) {
        score += 1.5;
      }
    }
  }

  // Occasion preferred palette bonus
  if (
    topActive &&
    bottomActive &&
    occConfig.preferredColors.includes(outfit.top.colorId) &&
    occConfig.preferredColors.includes(outfit.bottom.colorId)
  ) {
    score += 2.5;
  }

  // Occasion formality check
  let occasionTip: string | null = null;
  const mismatchedItems: string[] = [];
  for (const area of dressedAreas) {
    const item = ITEM_MAP[outfit[area].itemId];
    if (!item || item.isNoneOption) continue;
    if (!occConfig.idealFormality.includes(item.formality)) {
      mismatchedItems.push(item.name);
      score -= area === 'top' || area === 'bottom' ? 5 : 2.5;
    }
  }

  if (mismatchedItems.length > 0) {
    if (occasion === 'Office' || occasion === 'Special') {
      occasionTip = `${mismatchedItems[0]} reads casual for ${occasion} — try tailored pieces for sharper polish.`;
    } else if (occasion === 'Sport') {
      occasionTip = `${mismatchedItems[0]} is structured for ${occasion} — lighter pieces improve comfort.`;
    }
  }

  if (!shoesActive) {
    score = Math.min(score, 88);
  }
  if (!topActive || !bottomActive) {
    score = Math.min(score, 84);
  }

  const finalScore = Math.min(99, Math.max(42, Math.round(score)));

  let label = 'Balanced match';
  let summary = 'Clean proportions and reliable everyday color pairing.';

  if (finalScore >= 94) {
    label = 'Editorial harmony';
    summary = `Refined ${occasion.toLowerCase()} palette with cohesive tone pairing across every layer.`;
  } else if (finalScore >= 87) {
    label = 'Great harmony';
    summary = 'Strong coordination across core garments and finishing accessories.';
  } else if (finalScore >= 76) {
    label = 'Good balance';
    summary = 'Wearable contrast — fine-tune accessories or tones to elevate cohesion.';
  } else if (finalScore >= 64) {
    label = 'Bold contrast';
    summary = 'Competing tones detected — use Complete Your Look or Style My Look to tighten the palette.';
  } else {
    label = 'Needs balance';
    summary = 'Clashing hues or formality mix — click Style My Look for an instant harmonized palette.';
  }

  return { score: finalScore, label, summary, occasionTip };
}

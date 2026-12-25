export type OutfitArea = 'head' | 'top' | 'bottom' | 'shoes' | 'watch' | 'bag';

export type OccasionTheme = 'Office' | 'Daily' | 'Sport' | 'Weekend' | 'Travel' | 'Special';

export type ColorFamily = 'neutrals' | 'blue' | 'green' | 'brown' | 'red';

export type FormalityLevel = 'casual' | 'smart-casual' | 'formal';

export type StudioZoomView = 'full' | 'upper' | 'lower';

export interface SwatchColor {
  id: string;
  name: string;
  hex: string;
  family: ColorFamily;
  needsBorder?: boolean;
}

export interface LayerPlacement {
  position: { x: number; y: number };
  scale: number;
  zIndex: number;
}

export interface ThumbFraming {
  scale: number;
  origin: string;
}

export interface ClothingItem {
  id: string;
  area: OutfitArea;
  name: string;
  category: string;
  formality: FormalityLevel;
  supportedColors: string[];
  /** Explicit URL map for every supported color WebP layer (/assets/<area>/<type>/<color>.webp) */
  assets: Record<string, string>;
  /** Deterministic canvas placement metadata aligned to 896x1200 studio model coordinates */
  placement: LayerPlacement;
  /** Optional per-item thumbnail crop override (e.g. backpack shoulder straps vs hand-held bags) */
  thumbView?: ThumbFraming;
  isNoneOption?: boolean;
}

export interface OutfitSlotSelection {
  itemId: string;
  colorId: string;
}

export interface ResolvedOutfitAsset {
  id: string;
  category: OutfitArea;
  type: string;
  color: string;
  asset: string;
}

export interface OccasionConfig {
  id: OccasionTheme;
  name: string;
  tagline: string;
  idealFormality: FormalityLevel[];
  preferredColors: string[];
  defaultOutfit: Record<OutfitArea, OutfitSlotSelection>;
}

export type OutfitState = Record<OutfitArea, OutfitSlotSelection>;

export interface OutfitScoreResult {
  score: number;
  label: string;
  summary: string;
  occasionTip: string | null;
}

export interface SavedCustomLook {
  id: string;
  title: string;
  occasion: OccasionTheme;
  outfit: OutfitState;
  score: number;
  createdAt: string;
}

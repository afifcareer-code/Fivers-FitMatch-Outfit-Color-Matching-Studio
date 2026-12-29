import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Box,
  Check,
  Download,
  FolderHeart,
  Maximize2,
  Minimize2,
  Redo2,
  Share2,
  Sparkles,
  Undo2,
  Wand2,
  LogOut,
} from 'lucide-react';
import { StudioOverview } from './components/StudioOverview';
import { StudioLogin } from './components/StudioLogin';
import {
  COLOR_MAP,
  EMPTY_OUTFIT,
  ITEM_MAP,
  OCCASION_MAP,
  OCCASIONS,
  parseOutfitFromQuery,
  serializeOutfitToQuery,
} from './data/customizerData';
import {
  calculateOutfitScore,
  getActiveItemColorOptions,
  getMatchingRecommendations,
  styleRemainingOutfit,
} from './engine/matchingEngine';
import type {
  ClothingItem,
  OccasionTheme,
  OutfitArea,
  OutfitState,
  SavedCustomLook,
  StudioZoomView,
} from './types/customizer';
import { ModelCanvas, STUDIO_THEMES } from './components/ModelCanvas';
import { AREA_LABELS, AREA_LIST, PiecesPanel } from './components/PiecesPanel';
import { RecommendationsPanel } from './components/RecommendationsPanel';
import { SavedLooksDrawer } from './components/SavedLooksDrawer';
import { exportOutfitLookCard } from './utils/exportLookCard';

const Model3DCanvas = lazy(() => import('./components/Model3DCanvas'));

const SAVED_KEY = 'fitmatch_custom_looks_v4';
const MAX_HISTORY = 30;
const MAX_SAVED_LOOKS = 20;

function outfitsEqual(a: OutfitState, b: OutfitState): boolean {
  return AREA_LIST.every(
    (area) => a[area].itemId === b[area].itemId && a[area].colorId === b[area].colorId,
  );
}

function cloneOutfit(outfit: OutfitState): OutfitState {
  return {
    head: { ...outfit.head },
    top: { ...outfit.top },
    bottom: { ...outfit.bottom },
    shoes: { ...outfit.shoes },
    watch: { ...outfit.watch },
    bag: { ...outfit.bag },
  };
}

function getInitialStudioState(): { occasion: OccasionTheme; outfit: OutfitState } {
  if (typeof window !== 'undefined') {
    const parsed = parseOutfitFromQuery(window.location.search);
    if (parsed) return parsed;
  }
  return {
    occasion: 'Office',
    outfit: cloneOutfit(OCCASION_MAP.Office.defaultOutfit),
  };
}

export default function App() {
  const initial = useMemo(() => getInitialStudioState(), []);

  const [studioUser, setStudioUser] = useState<{ name: string; email: string } | null>(() => {
    try {
      const raw = localStorage.getItem('fitmatch_studio_user_v1');
      return raw ? (JSON.parse(raw) as { name: string; email: string }) : null;
    } catch {
      return null;
    }
  });
  const [pageMode, setPageMode] = useState<'overview' | 'login' | 'studio'>(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('look')) {
      try {
        return localStorage.getItem('fitmatch_studio_user_v1') ? 'studio' : 'login';
      } catch {
        return 'login';
      }
    }
    return 'overview';
  });
  const openStudio = () => setPageMode(studioUser ? 'studio' : 'login');
  const handleStudioLogin = (user: { name: string; email: string }) => {
    setStudioUser(user);
    try {
      localStorage.setItem('fitmatch_studio_user_v1', JSON.stringify(user));
    } catch {}
    setPageMode('studio');
  };
  const handleStudioLogout = () => {
    setStudioUser(null);
    try {
      localStorage.removeItem('fitmatch_studio_user_v1');
    } catch {}
    setPageMode('overview');
  };
  const [occasion, setOccasion] = useState<OccasionTheme>(initial.occasion);
  const [outfit, setOutfit] = useState<OutfitState>(initial.outfit);
  const [historyPast, setHistoryPast] = useState<OutfitState[]>([]);
  const [historyFuture, setHistoryFuture] = useState<OutfitState[]>([]);

  const [activeArea, setActiveArea] = useState<OutfitArea>('top');
  const [leftView, setLeftView] = useState<'overview' | 'items'>('overview');
  const [mobileTab, setMobileTab] = useState<'pieces' | 'match'>('pieces');
  const [mobileStageExpanded, setMobileStageExpanded] = useState(false);
  const [zoomView, setZoomView] = useState<StudioZoomView>('full');
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');

  const [expandedCats, setExpandedCats] = useState<Partial<Record<OutfitArea, boolean>>>({});
  const [savedDrawerOpen, setSavedDrawerOpen] = useState(false);

  const [draggedArea, setDraggedArea] = useState<OutfitArea | null>(null);
  const [dropWarning, setDropWarning] = useState<string | null>(null);
  const [styledFeedback, setStyledFeedback] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState<'saved' | 'duplicate' | null>(null);
  const [shareFeedback, setShareFeedback] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [savedLooks, setSavedLooks] = useState<SavedCustomLook[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_KEY) ?? localStorage.getItem('fitmatch_custom_looks_v3');
      return raw ? (JSON.parse(raw) as SavedCustomLook[]) : [];
    } catch {
      return [];
    }
  });

  // Safe timer refs with cleanup on unmount
  const timersRef = useRef<Record<string, number>>({});
  const scheduleTimer = useCallback((key: string, fn: () => void, ms: number) => {
    if (timersRef.current[key]) {
      window.clearTimeout(timersRef.current[key]);
    }
    timersRef.current[key] = window.setTimeout(() => {
      delete timersRef.current[key];
      fn();
    }, ms);
  }, []);

  useEffect(() => {
    return () => {
      for (const id of Object.values(timersRef.current)) {
        window.clearTimeout(id);
      }
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(savedLooks));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedLooks]);

  const commitOutfit = useCallback((updater: (prev: OutfitState) => OutfitState) => {
    setOutfit((prev) => {
      const next = updater(prev);
      if (outfitsEqual(prev, next)) return prev;
      setHistoryPast((past) => [...past.slice(-(MAX_HISTORY - 1)), cloneOutfit(prev)]);
      setHistoryFuture([]);
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setHistoryPast((past) => {
      if (past.length === 0) return past;
      const previous = past[past.length - 1];
      setOutfit((current) => {
        setHistoryFuture((future) => [cloneOutfit(current), ...future.slice(0, MAX_HISTORY - 1)]);
        return previous;
      });
      return past.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setHistoryFuture((future) => {
      if (future.length === 0) return future;
      const next = future[0];
      setOutfit((current) => {
        setHistoryPast((past) => [...past.slice(-(MAX_HISTORY - 1)), cloneOutfit(current)]);
        return next;
      });
      return future.slice(1);
    });
  }, []);

  // Global keyboard shortcuts: Ctrl/Cmd+Z for Undo, Ctrl/Cmd+Shift+Z or Ctrl+Y for Redo
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if ((key === 'z' && e.shiftKey) || key === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const occConfig = OCCASION_MAP[occasion];
  const studioTheme = STUDIO_THEMES[occasion];
  const isCustomComparedToOccasion = !outfitsEqual(outfit, occConfig.defaultOutfit);

  const outfitScore = useMemo(() => calculateOutfitScore(outfit, occasion), [outfit, occasion]);

  const activeItemColorOptions = useMemo(
    () => getActiveItemColorOptions(activeArea, outfit, occasion),
    [activeArea, outfit, occasion],
  );

  const completeLook = useMemo(
    () =>
      getMatchingRecommendations(outfit, {
        activeArea,
        occasion,
        maxPerCategory: 8,
      }),
    [outfit, activeArea, occasion],
  );

  const activePaletteEntries = useMemo(
    () =>
      AREA_LIST.flatMap((area) => {
        const sel = outfit[area];
        const item = ITEM_MAP[sel.itemId];
        const color = COLOR_MAP[sel.colorId];
        if (!item || item.isNoneOption || !color) return [];
        return [{ area, color }];
      }),
    [outfit],
  );

  const handleOccasionChange = (nextOcc: OccasionTheme) => {
    const wasUsingCurrentDefault = outfitsEqual(outfit, OCCASION_MAP[occasion].defaultOutfit);
    setOccasion(nextOcc);
    setDropWarning(null);
    // Preserve custom user outfits when testing different studio moods; auto-load preset only if unmodified
    if (wasUsingCurrentDefault) {
      commitOutfit(() => cloneOutfit(OCCASION_MAP[nextOcc].defaultOutfit));
    }
  };

  const handleApplyOccasionPreset = () => {
    commitOutfit(() => cloneOutfit(OCCASION_MAP[occasion].defaultOutfit));
    setDropWarning(null);
  };

  const handleSelectAreaFromCanvas = (area: OutfitArea) => {
    setActiveArea(area);
    setLeftView('items');
    setMobileTab('pieces');
    setMobileStageExpanded(false);
  };

  const applyItemSelection = (area: OutfitArea, item: ClothingItem, preferredColorId?: string) => {
    commitOutfit((prev) => {
      const currentColor = preferredColorId ?? prev[area].colorId;
      const nextColor = item.supportedColors.includes(currentColor)
        ? currentColor
        : item.supportedColors[0];
      return {
        ...prev,
        [area]: {
          itemId: item.id,
          colorId: nextColor,
        },
      };
    });
    setActiveArea(area);
  };

  const handleSelectColor = (area: OutfitArea, colorId: string) => {
    commitOutfit((prev) => ({
      ...prev,
      [area]: { ...prev[area], colorId },
    }));
  };

  const applyCategoryColorRecommendation = (
    category: OutfitArea,
    targetItemId: string,
    colorId: string,
  ) => {
    const targetItem = ITEM_MAP[targetItemId];
    if (!targetItem || targetItem.isNoneOption) return;
    const nextColor = targetItem.supportedColors.includes(colorId)
      ? colorId
      : targetItem.supportedColors[0];

    commitOutfit((prev) => ({
      ...prev,
      [category]: {
        itemId: targetItem.id,
        colorId: nextColor,
      },
    }));
  };

  const handleDropPiece = (targetArea: OutfitArea, itemId: string, colorId?: string): boolean => {
    setDraggedArea(null);
    const item = ITEM_MAP[itemId];
    if (!item) return false;

    if (item.area !== targetArea) {
      setDropWarning(`${item.name} belongs in the ${AREA_LABELS[item.area]} zone`);
      scheduleTimer('dropWarn', () => setDropWarning(null), 2400);
      return false;
    }

    setDropWarning(null);
    applyItemSelection(targetArea, item, colorId);
    return true;
  };

  const handleStyleMyLook = () => {
    commitOutfit((prev) => styleRemainingOutfit(activeArea, prev, occasion));
    setStyledFeedback(true);
    scheduleTimer('styled', () => setStyledFeedback(false), 1800);
  };

  const handleResetLook = () => {
    commitOutfit(() => cloneOutfit(EMPTY_OUTFIT));
    setDropWarning(null);
  };

  const handleSaveLook = () => {
    const duplicate = savedLooks.find(
      (look) => look.occasion === occasion && outfitsEqual(look.outfit, outfit),
    );
    if (duplicate) {
      setSavedFeedback('duplicate');
      scheduleTimer('saved', () => setSavedFeedback(null), 2000);
      return;
    }

    const topItem = ITEM_MAP[outfit.top.itemId];
    const bottomItem = ITEM_MAP[outfit.bottom.itemId];
    const topCol = COLOR_MAP[outfit.top.colorId];
    const botCol = COLOR_MAP[outfit.bottom.colorId];

    const topLabel = topItem?.isNoneOption
      ? 'Base'
      : `${topCol?.name ?? ''} ${topItem?.name ?? ''}`.trim();
    const botText = bottomItem?.isNoneOption
      ? ''
      : `${botCol?.name ?? ''} ${bottomItem?.name ?? ''}`.trim();
    const title = botText ? `${topLabel} · ${botText}` : topLabel;

    const newLook: SavedCustomLook = {
      id: `look-${Date.now()}`,
      title,
      occasion,
      outfit: cloneOutfit(outfit),
      score: outfitScore.score,
      createdAt: new Date().toISOString(),
    };

    setSavedLooks((prev) => [newLook, ...prev].slice(0, MAX_SAVED_LOOKS));
    setSavedFeedback('saved');
    scheduleTimer('saved', () => setSavedFeedback(null), 2000);
  };

  const handleShareLook = async () => {
    const query = serializeOutfitToQuery(occasion, outfit);
    const shareUrl = `${window.location.origin}${window.location.pathname}${query}`;
    try {
      window.history.replaceState(null, '', query);
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      }
      setShareFeedback(true);
      scheduleTimer('share', () => setShareFeedback(false), 2000);
    } catch {
      // Fallback if clipboard blocked
      window.history.replaceState(null, '', query);
      setShareFeedback(true);
      scheduleTimer('share', () => setShareFeedback(false), 2000);
    }
  };

  const handleExportCard = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await exportOutfitLookCard(occasion, outfit, outfitScore);
    } finally {
      setExporting(false);
    }
  };

  const handleLoadSavedLook = (look: SavedCustomLook) => {
    setOccasion(look.occasion);
    commitOutfit(() => cloneOutfit(look.outfit));
    setSavedDrawerOpen(false);
  };

  const handleDeleteSaved = (id: string) => {
    setSavedLooks((prev) => prev.filter((look) => look.id !== id));
  };

  return (
    <div className="h-dvh w-full overflow-hidden bg-[#F6F5F1] text-[#141413] flex flex-col">
      {/* HEADER BAR */}
      <header className="h-12 shrink-0 bg-[#F6F5F1] border-b border-[#141413]/8 px-3 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-2 shrink-0">
          <a
            href="#studio"
            onClick={(e) => {
              e.preventDefault();
              setZoomView('full');
            }}
            className="font-display text-sm sm:text-base font-bold tracking-tight text-[#141413] whitespace-nowrap shrink-0"
          >
            FitMatch
          </a>
          <span className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-[#141413]/6 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#57544D]">
            Virtual Studio
          </span>
          <div className="ml-1 inline-flex items-center rounded-lg bg-[#141413]/6 p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setPageMode('overview')}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                pageMode === 'overview'
                  ? 'bg-white text-[#141413] shadow-xs'
                  : 'text-[#57544D] hover:text-[#141413]'
              }`}
            >
              Overview
            </button>
            <button
              type="button"
              onClick={openStudio}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                pageMode === 'studio' || pageMode === 'login'
                  ? 'bg-white text-[#141413] shadow-xs'
                  : 'text-[#57544D] hover:text-[#141413]'
              }`}
            >
              Studio
            </button>
          </div>
        </div>

        {/* Right Header Actions: Overview/Login nav vs Studio toolbar */}
        {pageMode !== 'studio' ? (
          <div className="flex items-center gap-3 sm:gap-5 shrink-0">
            {pageMode === 'overview' && (
              <nav className="hidden md:flex items-center gap-5 text-xs font-semibold text-[#57544D]">
                <a href="#fitmatch-workflow" className="hover:text-[#141413] transition-colors">
                  Cara Kerja
                </a>
              </nav>
            )}
            <button
              type="button"
              onClick={openStudio}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#141413] text-white hover:bg-[#2B2B29] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>{studioUser ? 'Buka Studio' : 'Masuk ke Studio'}</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleUndo}
              disabled={historyPast.length === 0}
              title="Undo (Ctrl+Z)"
              aria-label="Undo last outfit change"
              className="p-1.5 rounded-lg text-[#57544D] hover:text-[#141413] hover:bg-[#141413]/6 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={historyFuture.length === 0}
              title="Redo (Ctrl+Shift+Z)"
              aria-label="Redo outfit change"
              className="p-1.5 rounded-lg text-[#57544D] hover:text-[#141413] hover:bg-[#141413]/6 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>

            <div className="w-px h-4 bg-[#141413]/10 mx-0.5 hidden sm:block" />

            <button
              type="button"
              onClick={handleShareLook}
              title="Copy shareable look link"
              aria-label="Copy shareable link"
              className="inline-flex items-center gap-1 p-1.5 sm:px-2 rounded-lg text-xs font-medium text-[#57544D] hover:text-[#141413] hover:bg-[#141413]/6 transition-colors cursor-pointer"
            >
              {shareFeedback ? (
                <Check className="w-3.5 h-3.5 text-emerald-700" />
              ) : (
                <Share2 className="w-3.5 h-3.5" />
              )}
              <span className="hidden md:inline">{shareFeedback ? 'Copied' : 'Share'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportCard}
              disabled={exporting}
              title="Download Look Card PNG"
              aria-label="Download Look Card PNG"
              className="inline-flex items-center gap-1 p-1.5 sm:px-2 rounded-lg text-xs font-medium text-[#57544D] hover:text-[#141413] hover:bg-[#141413]/6 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{exporting ? 'Saving...' : 'Export'}</span>
            </button>

            <button
              type="button"
              onClick={() => setSavedDrawerOpen(true)}
              aria-label="Open Saved Looks"
              className="inline-flex items-center gap-1 p-1.5 sm:px-2 rounded-lg text-xs font-medium text-[#57544D] hover:text-[#141413] hover:bg-[#141413]/6 transition-colors cursor-pointer"
            >
              <FolderHeart className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Saved</span>
              {savedLooks.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[#141413]/10 text-[10px] font-mono font-semibold text-[#141413]">
                  {savedLooks.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleSaveLook}
              className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#141413] text-white hover:bg-[#2B2B29] transition-colors whitespace-nowrap shrink-0 cursor-pointer ml-0.5"
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>
                {savedFeedback === 'saved' ? (
                  'Saved'
                ) : savedFeedback === 'duplicate' ? (
                  'Saved'
                ) : (
                  <>
                    Save<span className="hidden sm:inline"> Look</span>
                  </>
                )}
              </span>
            </button>

            <button
              type="button"
              onClick={handleStudioLogout}
              title="Keluar dari Studio"
              aria-label="Keluar dari Studio"
              className="p-1.5 rounded-lg text-[#57544D] hover:text-[#141413] hover:bg-[#141413]/6 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </header>

      {pageMode === 'overview' ? (
        <StudioOverview onEnterStudio={openStudio} />
      ) : pageMode === 'login' ? (
        <StudioLogin onSuccess={handleStudioLogin} onBackToOverview={() => setPageMode('overview')} />
      ) : (
        <>
      {/* OCCASION & STUDIO MOOD BAR */}
      <section
        aria-label="Occasion selector"
        className="shrink-0 bg-white border-b border-[#141413]/8 px-3 sm:px-4 lg:px-6 py-2 flex items-center justify-between gap-2.5"
      >
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0">
          <span className="text-[11px] font-medium text-[#6B6860] mr-1 shrink-0 hidden sm:inline">
            Occasion
          </span>
          {OCCASIONS.map((occ) => {
            const selected = occ.id === occasion;
            return (
              <button
                key={occ.id}
                type="button"
                onClick={() => handleOccasionChange(occ.id)}
                className={`px-2.5 sm:px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-[0.04em] border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selected
                    ? 'bg-[#141413] text-white border-[#141413]'
                    : 'bg-[#FAF9F7] text-[#57544D] border-[#141413]/10 hover:border-[#141413]/25 hover:text-[#141413]'
                }`}
              >
                {occ.name}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isCustomComparedToOccasion ? (
            <button
              type="button"
              onClick={handleApplyOccasionPreset}
              title={`Load ${occConfig.name} Preset`}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#F2EFE9] text-[#141413] border border-[#141413]/12 hover:bg-[#E7E2D8] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Wand2 className="w-3 h-3" />
              <span className="sm:hidden">Preset</span>
              <span className="hidden sm:inline">Load {occConfig.name} Preset</span>
            </button>
          ) : (
            <p className="text-[11px] text-[#6B6860] hidden xl:block whitespace-nowrap">
              {occConfig.tagline}
            </p>
          )}
        </div>
      </section>

      {/* MAIN STUDIO WORKSPACE */}
      <main id="studio" className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-[27%_44%_29%]">
        {/* DESKTOP LEFT PANEL: OUTFIT PIECES (hidden on < lg; mobile uses bottom split sheet) */}
        <div className="hidden lg:block h-full min-h-0">
          <PiecesPanel
            outfit={outfit}
            activeArea={activeArea}
            leftView={leftView}
            activeItemColorOptions={activeItemColorOptions}
            wornCount={activePaletteEntries.length}
            onSetActiveArea={setActiveArea}
            onSetLeftView={setLeftView}
            onSelectItem={applyItemSelection}
            onSelectColor={handleSelectColor}
            onDragStartPiece={setDraggedArea}
            onDragEndPiece={() => setDraggedArea(null)}
            onResetLook={handleResetLook}
          />
        </div>

        {/* CENTER (DESKTOP) / TOP PINNED LIVE STAGE (MOBILE & TABLET): VIRTUAL TRY-ON STUDIO */}
        <section
          aria-label="Your Look Fashion Studio"
          className={`${
            mobileStageExpanded ? 'h-[68dvh] sm:h-[70dvh]' : 'h-[43dvh] sm:h-[48dvh]'
          } lg:h-full shrink-0 lg:shrink flex flex-col min-h-0 relative overflow-hidden transition-all duration-300`}
          style={{ background: studioTheme.wallBg }}
        >
          {/* Top Studio Overlay: Title + Camera Framing + Harmony Score */}
          <div className="relative z-20 px-3.5 sm:px-5 pt-2.5 sm:pt-3.5 flex items-start justify-between gap-3 shrink-0">
            <div className="pointer-events-none min-w-0">
              <h1
                className={`font-display text-[11px] sm:text-xs font-bold uppercase tracking-[0.09em] ${
                  studioTheme.isDark ? 'text-white' : 'text-[#141413]'
                }`}
              >
                Your Look
              </h1>
              <p
                className={`text-[10px] sm:text-[11px] mt-0.5 truncate ${
                  studioTheme.isDark ? 'text-white/65' : 'text-[#57544D]'
                }`}
              >
                {occConfig.name} · {studioTheme.label}
              </p>
            </div>

            {/* Studio Mode (2D / 3D 360°) + Camera Framing Controls + Mobile Expand Toggle */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <div
                role="group"
                aria-label="Studio view mode"
                className={`inline-flex items-center p-0.5 rounded-lg border text-[10px] font-semibold backdrop-blur-sm ${
                  studioTheme.isDark
                    ? 'bg-black/30 border-white/15 text-white/75'
                    : 'bg-white/60 border-[#141413]/10 text-[#57544D]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setViewMode('2d')}
                  className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                    viewMode === '2d'
                      ? studioTheme.isDark
                        ? 'bg-white text-[#141413]'
                        : 'bg-[#141413] text-white'
                      : 'hover:opacity-80'
                  }`}
                >
                  2D
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('3d')}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                    viewMode === '3d'
                      ? studioTheme.isDark
                        ? 'bg-white text-[#141413]'
                        : 'bg-[#141413] text-white'
                      : 'hover:opacity-80'
                  }`}
                >
                  <Box className="w-3 h-3" />
                  3D 360°
                </button>
              </div>

              <div
                role="group"
                aria-label="Camera zoom"
                className={`hidden sm:inline-flex items-center p-0.5 rounded-lg border text-[10px] font-semibold backdrop-blur-sm ${
                  studioTheme.isDark
                    ? 'bg-black/30 border-white/15 text-white/75'
                    : 'bg-white/60 border-[#141413]/10 text-[#57544D]'
                }`}
              >
                {(
                  [
                    ['full', 'Full'],
                    ['upper', 'Upper'],
                    ['lower', 'Lower'],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setZoomView(mode)}
                    className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                      zoomView === mode
                        ? studioTheme.isDark
                          ? 'bg-white text-[#141413]'
                          : 'bg-[#141413] text-white'
                        : 'hover:opacity-80'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setMobileStageExpanded((v) => !v)}
                aria-label={mobileStageExpanded ? 'Compact preview' : 'Expand preview'}
                className={`lg:hidden p-1.5 rounded-lg border backdrop-blur-sm cursor-pointer ${
                  studioTheme.isDark
                    ? 'bg-black/30 border-white/15 text-white'
                    : 'bg-white/65 border-[#141413]/10 text-[#141413]'
                }`}
              >
                {mobileStageExpanded ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>

              <div className="text-right pointer-events-none">
                <div
                  className={`font-mono text-sm sm:text-base font-semibold tabular-nums leading-none ${
                    studioTheme.isDark ? 'text-white' : 'text-[#141413]'
                  }`}
                >
                  {outfitScore.score}
                  <span
                    className={`text-[10px] sm:text-xs font-normal ${
                      studioTheme.isDark ? 'text-white/55' : 'text-[#6B6860]'
                    }`}
                  >
                    /100
                  </span>
                </div>
                <p
                  className={`text-[9px] sm:text-[10px] mt-0.5 font-medium ${
                    studioTheme.isDark ? 'text-white/70' : 'text-[#57544D]'
                  }`}
                >
                  {outfitScore.label}
                </p>
              </div>
            </div>
          </div>

          {/* Model Hero Stage */}
          <div className="flex-1 min-h-0 w-full relative">
            {viewMode === '3d' ? (
              <Suspense
                fallback={
                  <div className="w-full h-full flex items-center justify-center text-xs font-medium text-[#57544D]">
                    Loading 3D 360° Studio...
                  </div>
                }
              >
                <Model3DCanvas
                  occasion={occasion}
                  outfit={outfit}
                  zoomView={zoomView}
                  onSelectArea={handleSelectAreaFromCanvas}
                />
              </Suspense>
            ) : (
              <ModelCanvas
                occasion={occasion}
                outfit={outfit}
                activeArea={activeArea}
                zoomView={zoomView}
                onSelectArea={handleSelectAreaFromCanvas}
                onDropPiece={handleDropPiece}
                draggedArea={draggedArea}
                dropWarning={dropWarning}
              />
            )}
          </div>

          {/* Bottom Studio Bar: YOUR PALETTE + Style My Look */}
          <div
            className={`relative z-20 px-3.5 sm:px-5 py-2 border-t shrink-0 flex items-center justify-between gap-2.5 backdrop-blur-md ${
              studioTheme.isDark
                ? 'bg-black/30 border-white/10 text-white'
                : 'bg-white/55 border-[#141413]/8 text-[#141413]'
            }`}
          >
            <div className="min-w-0 flex items-center gap-2.5 overflow-x-auto no-scrollbar">
              <span
                className={`text-[10px] font-bold uppercase tracking-[0.08em] shrink-0 hidden sm:inline ${
                  studioTheme.isDark ? 'text-white/70' : 'text-[#57544D]'
                }`}
              >
                Palette
              </span>

              {activePaletteEntries.length > 0 ? (
                <div className="flex items-center gap-2.5">
                  {activePaletteEntries.map(({ area, color }) => (
                    <button
                      key={area}
                      type="button"
                      onClick={() => handleSelectAreaFromCanvas(area)}
                      className={`inline-flex items-center gap-1.5 text-[11px] font-medium whitespace-nowrap transition-opacity hover:opacity-75 cursor-pointer ${
                        studioTheme.isDark ? 'text-white' : 'text-[#141413]'
                      }`}
                      title={`${AREA_LABELS[area]}: ${color.name}`}
                    >
                      <span
                        className={`w-3 h-3 rounded-full shrink-0 ${
                          color.needsBorder
                            ? studioTheme.isDark
                              ? 'border border-white/40'
                              : 'border border-[#141413]/25'
                            : ''
                        }`}
                        style={{ backgroundColor: color.hex }}
                      />
                      <span className="hidden sm:inline">{color.name}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <span
                  className={`text-[11px] whitespace-nowrap ${
                    studioTheme.isDark ? 'text-white/60' : 'text-[#6B6860]'
                  }`}
                >
                  Select any piece to build your palette
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleStyleMyLook}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                studioTheme.isDark
                  ? 'bg-white text-[#141413] hover:bg-white/90'
                  : 'bg-[#141413] text-white hover:bg-[#2B2B29]'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>{styledFeedback ? 'Harmonized!' : 'Style My Look'}</span>
            </button>
          </div>
        </section>

        {/* DESKTOP RIGHT PANEL: COMPLETE YOUR LOOK */}
        <div className="hidden lg:block h-full min-h-0">
          <RecommendationsPanel
            outfit={outfit}
            activeArea={activeArea}
            outfitScore={outfitScore}
            completeLook={completeLook}
            expandedCats={expandedCats}
            onToggleCategory={(category) =>
              setExpandedCats((prev) => ({ ...prev, [category]: !prev[category] }))
            }
            onApplyRecommendation={applyCategoryColorRecommendation}
            onStyleMyLook={handleStyleMyLook}
            styledFeedback={styledFeedback}
          />
        </div>

        {/* MOBILE & TABLET LIVE SPLIT CONTROL SHEET (< 1024px) */}
        <section
          aria-label="Outfit Controls"
          className="lg:hidden flex-1 min-h-0 flex flex-col bg-white border-t border-[#141413]/10"
        >
          {/* Mobile Tab Switcher */}
          <div className="px-3 py-1.5 border-b border-[#141413]/8 bg-[#FAF9F7] flex items-center justify-between gap-2 shrink-0">
            <div className="grid grid-cols-2 gap-1 bg-[#EAE7E0] p-0.5 rounded-lg flex-1 max-w-xs">
              <button
                type="button"
                onClick={() => setMobileTab('pieces')}
                className={`py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  mobileTab === 'pieces' ? 'bg-white text-[#141413] shadow-xs' : 'text-[#57544D]'
                }`}
              >
                Pieces &amp; Color
              </button>
              <button
                type="button"
                onClick={() => setMobileTab('match')}
                className={`py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  mobileTab === 'match' ? 'bg-white text-[#141413] shadow-xs' : 'text-[#57544D]'
                }`}
              >
                Color Match
              </button>
            </div>

            {/* Mobile Camera Zoom Cycle */}
            <button
              type="button"
              onClick={() =>
                setZoomView((z) => (z === 'full' ? 'upper' : z === 'upper' ? 'lower' : 'full'))
              }
              className="sm:hidden px-2.5 py-1 rounded-lg bg-white border border-[#141413]/12 text-[11px] font-semibold text-[#141413] cursor-pointer"
            >
              Zoom: {zoomView === 'full' ? 'Full' : zoomView === 'upper' ? 'Upper' : 'Lower'}
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-hidden">
            {mobileTab === 'pieces' ? (
              <PiecesPanel
                outfit={outfit}
                activeArea={activeArea}
                leftView="items"
                activeItemColorOptions={activeItemColorOptions}
                wornCount={activePaletteEntries.length}
                compactMobile
                onSetActiveArea={setActiveArea}
                onSetLeftView={setLeftView}
                onSelectItem={applyItemSelection}
                onSelectColor={handleSelectColor}
                onDragStartPiece={setDraggedArea}
                onDragEndPiece={() => setDraggedArea(null)}
                onResetLook={handleResetLook}
              />
            ) : (
              <RecommendationsPanel
                outfit={outfit}
                activeArea={activeArea}
                outfitScore={outfitScore}
                completeLook={completeLook}
                expandedCats={expandedCats}
                onToggleCategory={(category) =>
                  setExpandedCats((prev) => ({ ...prev, [category]: !prev[category] }))
                }
                onApplyRecommendation={applyCategoryColorRecommendation}
                onStyleMyLook={handleStyleMyLook}
                styledFeedback={styledFeedback}
                compactMobile
              />
            )}
          </div>
        </section>
      </main>
        </>
      )}

      {/* SAVED LOOKS DRAWER */}
      <SavedLooksDrawer
        open={savedDrawerOpen}
        savedLooks={savedLooks}
        onClose={() => setSavedDrawerOpen(false)}
        onLoadLook={handleLoadSavedLook}
        onDeleteLook={handleDeleteSaved}
      />
    </div>
  );
}

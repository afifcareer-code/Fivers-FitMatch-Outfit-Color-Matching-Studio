import React, { useEffect, useMemo, useState } from 'react';
import {
  BASE_MODEL_ASSET,
  COLOR_MAP,
  ITEM_MAP,
  resolveOutfitAsset,
} from '../data/customizerData';
import type {
  OccasionTheme,
  OutfitArea,
  OutfitState,
  StudioZoomView,
} from '../types/customizer';

interface ModelCanvasProps {
  occasion: OccasionTheme;
  outfit: OutfitState;
  activeArea: OutfitArea;
  zoomView: StudioZoomView;
  onSelectArea: (area: OutfitArea) => void;
  onDropPiece: (targetArea: OutfitArea, itemId: string, colorId?: string) => boolean;
  draggedArea: OutfitArea | null;
  dropWarning: string | null;
}

interface ZoneRect {
  area: OutfitArea;
  label: string;
  left: string;
  top: string;
  width: string;
  height: string;
  zIndex: number;
}

const BASE_ANATOMICAL_ZONES: ZoneRect[] = [
  { area: 'head', label: 'Head', left: '39%', top: '4.5%', width: '22%', height: '13%', zIndex: 85 },
  { area: 'top', label: 'Top', left: '30%', top: '18%', width: '40%', height: '32%', zIndex: 82 },
  { area: 'watch', label: 'Watch', left: '59.5%', top: '48.5%', width: '10.5%', height: '7%', zIndex: 88 },
  { area: 'bag', label: 'Bag', left: '22%', top: '52%', width: '18%', height: '32%', zIndex: 86 },
  { area: 'bottom', label: 'Bottom', left: '37%', top: '46%', width: '26%', height: '42%', zIndex: 81 },
  { area: 'shoes', label: 'Shoes', left: '35%', top: '87%', width: '30%', height: '10%', zIndex: 87 },
];

const BACKPACK_BAG_ZONE: ZoneRect = {
  area: 'bag',
  label: 'Backpack',
  left: '36%',
  top: '19%',
  width: '28%',
  height: '15%',
  zIndex: 86,
};

const ZOOM_TRANSFORM: Record<StudioZoomView, { scale: number; origin: string }> = {
  full: { scale: 1, origin: '50% 50%' },
  upper: { scale: 1.62, origin: '50% 24%' },
  lower: { scale: 1.65, origin: '50% 84%' },
};

export interface StudioThemeVisual {
  label: string;
  isDark: boolean;
  wallBg: string;
  spotlight: string;
  floorBg: string;
  shadowColor: string;
  coreShadowColor: string;
}

export const STUDIO_THEMES: Record<OccasionTheme, StudioThemeVisual> = {
  Office: {
    label: 'Warm Editorial Studio',
    isDark: false,
    wallBg: 'linear-gradient(180deg, #ECE8E1 0%, #E3DDD3 68%, #D6CFC3 100%)',
    spotlight:
      'radial-gradient(ellipse 58% 54% at 50% 40%, rgba(255, 252, 246, 0.84) 0%, rgba(255, 252, 246, 0) 76%)',
    floorBg:
      'linear-gradient(180deg, rgba(214, 207, 195, 0) 0%, rgba(196, 188, 174, 0.52) 42%, rgba(182, 173, 159, 0.7) 100%)',
    shadowColor: 'rgba(38, 33, 27, 0.28)',
    coreShadowColor: 'rgba(28, 24, 19, 0.44)',
  },
  Daily: {
    label: 'Daylight Studio',
    isDark: false,
    wallBg: 'linear-gradient(180deg, #F5F4F0 0%, #ECEAE4 68%, #DFDCD4 100%)',
    spotlight:
      'radial-gradient(ellipse 62% 54% at 50% 40%, rgba(255, 255, 255, 0.92) 0%, rgba(255, 255, 255, 0) 76%)',
    floorBg:
      'linear-gradient(180deg, rgba(223, 220, 212, 0) 0%, rgba(206, 203, 194, 0.5) 42%, rgba(193, 189, 180, 0.68) 100%)',
    shadowColor: 'rgba(30, 30, 28, 0.24)',
    coreShadowColor: 'rgba(20, 20, 18, 0.38)',
  },
  Sport: {
    label: 'Cool Minimal Studio',
    isDark: false,
    wallBg: 'linear-gradient(180deg, #E8ECEF 0%, #DCE2E8 68%, #CBD2DA 100%)',
    spotlight:
      'radial-gradient(ellipse 58% 52% at 50% 42%, rgba(255, 255, 255, 0.85) 0%, rgba(255, 255, 255, 0) 74%)',
    floorBg:
      'linear-gradient(180deg, rgba(203, 210, 218, 0) 0%, rgba(185, 193, 203, 0.52) 42%, rgba(170, 179, 190, 0.7) 100%)',
    shadowColor: 'rgba(20, 28, 38, 0.26)',
    coreShadowColor: 'rgba(15, 22, 30, 0.42)',
  },
  Weekend: {
    label: 'Warm Lifestyle Studio',
    isDark: false,
    wallBg: 'linear-gradient(180deg, #F1EAE0 0%, #E7DDD0 68%, #D9CCBA 100%)',
    spotlight:
      'radial-gradient(ellipse 60% 54% at 50% 40%, rgba(255, 249, 239, 0.88) 0%, rgba(255, 249, 239, 0) 76%)',
    floorBg:
      'linear-gradient(180deg, rgba(217, 204, 186, 0) 0%, rgba(201, 185, 165, 0.54) 42%, rgba(187, 170, 148, 0.7) 100%)',
    shadowColor: 'rgba(46, 36, 24, 0.28)',
    coreShadowColor: 'rgba(34, 26, 17, 0.44)',
  },
  Travel: {
    label: 'Contemporary Studio',
    isDark: false,
    wallBg: 'linear-gradient(180deg, #EAEAE8 0%, #DFDFDC 68%, #CECECA 100%)',
    spotlight:
      'radial-gradient(ellipse 58% 52% at 50% 42%, rgba(255, 255, 255, 0.8) 0%, rgba(255, 255, 255, 0) 74%)',
    floorBg:
      'linear-gradient(180deg, rgba(206, 206, 202, 0) 0%, rgba(188, 188, 183, 0.52) 42%, rgba(174, 174, 169, 0.7) 100%)',
    shadowColor: 'rgba(24, 24, 23, 0.26)',
    coreShadowColor: 'rgba(18, 18, 17, 0.42)',
  },
  Special: {
    label: 'Evening Studio',
    isDark: true,
    wallBg: 'linear-gradient(180deg, #27282D 0%, #1D1E22 68%, #141518 100%)',
    spotlight:
      'radial-gradient(ellipse 58% 54% at 50% 40%, rgba(255, 248, 236, 0.18) 0%, rgba(255, 248, 236, 0.04) 45%, rgba(20, 21, 24, 0) 76%)',
    floorBg:
      'linear-gradient(180deg, rgba(20, 21, 24, 0) 0%, rgba(15, 16, 19, 0.65) 42%, rgba(10, 11, 13, 0.86) 100%)',
    shadowColor: 'rgba(0, 0, 0, 0.62)',
    coreShadowColor: 'rgba(0, 0, 0, 0.82)',
  },
};

const preloadedUrls = new Set<string>();

export const ModelCanvas: React.FC<ModelCanvasProps> = ({
  occasion,
  outfit,
  activeArea,
  zoomView,
  onSelectArea,
  onDropPiece,
  draggedArea,
  dropWarning,
}) => {
  const [hoveredArea, setHoveredArea] = useState<OutfitArea | null>(null);
  const [dragOverArea, setDragOverArea] = useState<OutfitArea | null>(null);
  const [baseFailed, setBaseFailed] = useState(false);

  const theme = STUDIO_THEMES[occasion];
  const zoom = ZOOM_TRANSFORM[zoomView];

  // Gently preload a few adjacent color variants sequentially so swatch switching feels instant without bursting the server
  useEffect(() => {
    const activeItem = ITEM_MAP[outfit[activeArea].itemId];
    if (!activeItem || activeItem.isNoneOption) return;
    const pending = Object.values(activeItem.assets)
      .filter((url) => !preloadedUrls.has(url))
      .slice(0, 4);
    if (pending.length === 0) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      let idx = 0;
      const loadNext = () => {
        if (cancelled || idx >= pending.length) return;
        const url = pending[idx++];
        preloadedUrls.add(url);
        const img = new Image();
        img.decoding = 'async';
        img.onload = loadNext;
        img.onerror = loadNext;
        img.src = url;
      };
      loadNext();
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [activeArea, outfit]);

  const orderedLayers = useMemo(() => {
    const areas: OutfitArea[] = ['bottom', 'top', 'shoes', 'head', 'watch', 'bag'];
    return areas
      .map((area) => {
        const resolved = resolveOutfitAsset(area, outfit[area]);
        const item = ITEM_MAP[outfit[area].itemId];
        if (!resolved || !item || item.isNoneOption) return null;

        const colorName = COLOR_MAP[resolved.color]?.name ?? resolved.color;
        return {
          id: resolved.id,
          category: resolved.category,
          src: resolved.asset,
          alt: `${colorName} ${item.name}`,
          placement: item.placement,
        };
      })
      .filter((layer): layer is NonNullable<typeof layer> => layer !== null)
      .sort((a, b) => a.placement.zIndex - b.placement.zIndex);
  }, [outfit]);

  const anatomicalZones = useMemo(() => {
    const wearingBackpack = outfit.bag.itemId === 'backpack';
    return BASE_ANATOMICAL_ZONES.map((zone) =>
      zone.area === 'bag' && wearingBackpack ? BACKPACK_BAG_ZONE : zone,
    );
  }, [outfit.bag.itemId]);

  const handleDragOver = (e: React.DragEvent, zoneArea: OutfitArea) => {
    e.preventDefault();
    e.dataTransfer.dropEffect =
      draggedArea === null || draggedArea === zoneArea ? 'copy' : 'none';
    if (dragOverArea !== zoneArea) {
      setDragOverArea(zoneArea);
    }
  };

  const handleDrop = (e: React.DragEvent, zoneArea: OutfitArea) => {
    e.preventDefault();
    setDragOverArea(null);
    const raw =
      e.dataTransfer.getData('application/x-fitmatch-piece') ||
      e.dataTransfer.getData('text/plain');
    if (!raw) return;

    try {
      const parsed = JSON.parse(raw) as { itemId?: string; colorId?: string };
      if (parsed.itemId) {
        onDropPiece(zoneArea, parsed.itemId, parsed.colorId);
      }
    } catch {
      // Ignore invalid drag payload
    }
  };

  const visibleLayersCount = orderedLayers.length;
  const hasHeadwear = outfit.head.itemId !== 'none';
  const hasTop = outfit.top.itemId !== 'none';
  const hasBottom = outfit.bottom.itemId !== 'none';
  const hasWatch = outfit.watch.itemId !== 'none';
  const hasCollaredTop = ['polo', 'shirt', 'overshirt', 'jacket'].includes(outfit.top.itemId);

  return (
    <div className="relative w-full h-full flex items-center justify-center select-none overflow-hidden">
      {/* Studio Ambient Spotlight behind model */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none transition-all duration-500"
        style={{ background: theme.spotlight }}
      />

      {/* Seamless Cyclorama Floor Horizon */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[25%] pointer-events-none transition-all duration-500"
        style={{ background: theme.floorBg }}
      />

      {/* Locked 896:1200 studio model rig with smooth camera zoom framing */}
      <div
        className="relative h-[94%] max-h-full max-w-full aspect-[896/1200] transition-transform duration-500 ease-out will-change-transform"
        style={{
          transform: `scale(${zoom.scale})`,
          transformOrigin: zoom.origin,
        }}
      >
        {/* Dual-layer Ground Contact Shadow directly beneath model's soles */}
        <div
          aria-hidden="true"
          className="absolute left-1/2 -translate-x-1/2 pointer-events-none transition-all duration-500"
          style={{
            bottom: '3.2%',
            width: '36%',
            height: '4.4%',
            background: `radial-gradient(ellipse at center, ${theme.shadowColor} 0%, transparent 72%)`,
            filter: 'blur(6px)',
            zIndex: 4,
          }}
        />
        <div
          aria-hidden="true"
          className="absolute left-1/2 -translate-x-1/2 pointer-events-none transition-all duration-500"
          style={{
            bottom: '4.0%',
            width: '23%',
            height: '2.1%',
            background: `radial-gradient(ellipse at center, ${theme.coreShadowColor} 0%, transparent 74%)`,
            filter: 'blur(2.5px)',
            zIndex: 5,
          }}
        />

        {/* Layer 1: Defringed Transparent Studio Base Model */}
        {!baseFailed ? (
          <img
            src={BASE_MODEL_ASSET}
            alt="Full-body Southeast Asian male studio model"
            className="absolute inset-0 w-full h-full object-contain pointer-events-none"
            style={{ zIndex: 10 }}
            decoding="async"
            draggable={false}
            onError={() => setBaseFailed(true)}
          />
        ) : (
          <div
            className={`absolute inset-0 flex flex-col items-center justify-center text-center p-6 text-xs ${
              theme.isDark ? 'text-white/75' : 'text-[#57544D]'
            }`}
            style={{ zIndex: 10 }}
          >
            <p className="font-medium">Studio Base Unavailable</p>
            <p className="mt-1">Check /assets/model/base-model.webp</p>
          </div>
        )}

        {/* Anatomical Ambient Occlusion (Contact Shadows) between garment layers */}
        {hasTop && hasBottom && (
          <div
            aria-hidden="true"
            className="absolute pointer-events-none transition-opacity duration-300"
            style={{
              left: '37.5%',
              top: '45.8%',
              width: '25%',
              height: '2.2%',
              background: 'radial-gradient(ellipse at center, rgba(16, 14, 12, 0.22) 0%, transparent 72%)',
              filter: 'blur(3px)',
              zIndex: 25,
            }}
          />
        )}
        {hasCollaredTop && (
          <div
            aria-hidden="true"
            className="absolute pointer-events-none transition-opacity duration-300"
            style={{
              left: '43.5%',
              top: '17.4%',
              width: '13%',
              height: '2.4%',
              background: 'radial-gradient(ellipse at center, rgba(18, 15, 12, 0.16) 0%, transparent 75%)',
              filter: 'blur(3px)',
              zIndex: 28,
            }}
          />
        )}
        {hasWatch && (
          <div
            aria-hidden="true"
            className="absolute pointer-events-none transition-opacity duration-300"
            style={{
              left: '61.2%',
              top: '49.9%',
              width: '4.4%',
              height: '1.6%',
              background: 'radial-gradient(ellipse at center, rgba(16, 14, 12, 0.24) 0%, transparent 75%)',
              filter: 'blur(2px)',
              zIndex: 48,
            }}
          />
        )}
        {hasHeadwear && (
          <div
            aria-hidden="true"
            className="absolute pointer-events-none transition-opacity duration-300"
            style={{
              left: '43.5%',
              top: '9.9%',
              width: '13%',
              height: '2.1%',
              background: 'radial-gradient(ellipse at center, rgba(16, 14, 12, 0.24) 0%, transparent 75%)',
              filter: 'blur(2.5px)',
              zIndex: 55,
            }}
          />
        )}

        {/* Layers 2..7: Photorealistic Anti-Aliased WebP Garment Layers */}
        {orderedLayers.map((layer) => (
          <img
            key={layer.category}
            src={layer.src}
            alt={layer.alt}
            data-asset-id={layer.id}
            className="absolute inset-0 w-full h-full object-contain pointer-events-none transition-opacity duration-200"
            style={{
              zIndex: layer.placement.zIndex,
              transform:
                layer.placement.position.x !== 0 ||
                layer.placement.position.y !== 0 ||
                layer.placement.scale !== 1
                  ? `translate(${layer.placement.position.x}px, ${layer.placement.position.y}px) scale(${layer.placement.scale})`
                  : undefined,
            }}
            decoding="async"
            draggable={false}
          />
        ))}

        {/* Bare-model prompt when all layers are cleared */}
        {visibleLayersCount === 0 && (
          <div
            className={`absolute bottom-5 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full text-[11px] font-medium whitespace-nowrap pointer-events-none shadow-xs ${
              theme.isDark
                ? 'bg-white/15 text-white border border-white/15 backdrop-blur-md'
                : 'bg-white/90 text-[#353430] border border-[#141413]/10 backdrop-blur-md'
            }`}
            style={{ zIndex: 90 }}
          >
            Tap any body zone or choose a piece to start styling
          </div>
        )}

        {/* Drop incompatibility feedback */}
        {dropWarning && (
          <div
            role="status"
            className="absolute top-3 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full bg-[#141413] text-white text-[11px] font-medium whitespace-nowrap pointer-events-none shadow-md"
            style={{ zIndex: 95 }}
          >
            {dropWarning}
          </div>
        )}

        {/* 6 Interactive Anatomical Hit Zones */}
        {anatomicalZones.map((zone) => {
          const isHovered = hoveredArea === zone.area;
          const isDragHover = dragOverArea === zone.area;
          const isDragCompatible = draggedArea !== null && draggedArea === zone.area;
          const isDragMismatch = isDragHover && draggedArea !== null && draggedArea !== zone.area;

          let ringClass = 'border-transparent bg-transparent';
          if (isDragMismatch) {
            ringClass = 'border-amber-500/80 border-dashed bg-amber-500/12';
          } else if (isDragHover && isDragCompatible) {
            ringClass = theme.isDark
              ? 'border-white/80 bg-white/12'
              : 'border-[#141413]/75 bg-[#141413]/8';
          } else if (isDragCompatible) {
            ringClass = theme.isDark
              ? 'border-white/45 border-dashed bg-white/5'
              : 'border-[#141413]/40 border-dashed bg-white/12';
          } else if (isHovered) {
            ringClass = theme.isDark
              ? 'border-white/45 border-dashed bg-white/6'
              : 'border-[#141413]/35 border-dashed bg-white/12';
          }

          const focusRing = theme.isDark
            ? 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
            : 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141413]';

          return (
            <button
              key={zone.area}
              type="button"
              aria-label={`Customize ${zone.label}`}
              onClick={() => onSelectArea(zone.area)}
              onMouseEnter={() => setHoveredArea(zone.area)}
              onMouseLeave={() => setHoveredArea((prev) => (prev === zone.area ? null : prev))}
              onDragOver={(e) => handleDragOver(e, zone.area)}
              onDragLeave={() => setDragOverArea((prev) => (prev === zone.area ? null : prev))}
              onDrop={(e) => handleDrop(e, zone.area)}
              className={`absolute rounded-xl border transition-all duration-150 ${focusRing} cursor-pointer ${ringClass}`}
              style={{
                left: zone.left,
                top: zone.top,
                width: zone.width,
                height: zone.height,
                zIndex: zone.zIndex,
              }}
            >
              {(isHovered || (isDragHover && !isDragMismatch)) && (
                <span
                  className={`absolute -top-6 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap shadow-sm pointer-events-none ${
                    theme.isDark ? 'bg-white text-[#141413]' : 'bg-[#141413] text-white'
                  }`}
                >
                  {isDragHover ? `Drop on ${zone.label}` : `Edit ${zone.label}`}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

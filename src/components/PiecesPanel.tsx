import React, { useState } from 'react';
import { ArrowLeft, ChevronRight, GripVertical, RotateCcw } from 'lucide-react';
import {
  CLOTHING_ITEMS,
  COLOR_MAP,
  getAssetUrl,
  getThumbView,
  ITEM_MAP,
} from '../data/customizerData';
import type { ClothingItem, OutfitArea, OutfitState, ThumbFraming } from '../types/customizer';
import type { MatchTierLabel } from '../engine/matchingEngine';

const SafeThumb: React.FC<{
  src: string | null;
  alt: string;
  fallbackLabel: string;
  thumbStyle: ThumbFraming;
}> = ({ src, alt, fallbackLabel, thumbStyle }) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (!src || failedSrc === src) {
    return <span className="text-[10px] font-medium text-[#75726B]">{fallbackLabel}</span>;
  }
  return (
    <img
      src={src}
      alt={alt}
      className="w-full h-full object-contain pointer-events-none"
      style={{
        transform: `scale(${thumbStyle.scale})`,
        transformOrigin: thumbStyle.origin,
      }}
      decoding="async"
      draggable={false}
      onError={() => setFailedSrc(src)}
    />
  );
};

export const AREA_LIST: OutfitArea[] = ['head', 'top', 'bottom', 'shoes', 'watch', 'bag'];

export const AREA_LABELS: Record<OutfitArea, string> = {
  head: 'Head',
  top: 'Top',
  bottom: 'Bottom',
  shoes: 'Shoes',
  watch: 'Watch',
  bag: 'Bag',
};

interface ActiveColorOption {
  colorId: string;
  score: number;
  tier: MatchTierLabel;
}

interface PiecesPanelProps {
  outfit: OutfitState;
  activeArea: OutfitArea;
  leftView: 'overview' | 'items';
  activeItemColorOptions: ActiveColorOption[];
  wornCount: number;
  compactMobile?: boolean;
  onSetActiveArea: (area: OutfitArea) => void;
  onSetLeftView: (view: 'overview' | 'items') => void;
  onSelectItem: (area: OutfitArea, item: ClothingItem) => void;
  onSelectColor: (area: OutfitArea, colorId: string) => void;
  onDragStartPiece: (area: OutfitArea) => void;
  onDragEndPiece: () => void;
  onResetLook: () => void;
}

export const PiecesPanel: React.FC<PiecesPanelProps> = ({
  outfit,
  activeArea,
  leftView,
  activeItemColorOptions,
  wornCount,
  compactMobile = false,
  onSetActiveArea,
  onSetLeftView,
  onSelectItem,
  onSelectColor,
  onDragStartPiece,
  onDragEndPiece,
  onResetLook,
}) => {
  const areaItems = CLOTHING_ITEMS.filter((item) => item.area === activeArea);
  const wearableItems = areaItems.filter((item) => !item.isNoneOption);
  const noneItem = areaItems.find((item) => item.isNoneOption);

  const activeSelection = outfit[activeArea];
  const activeItem = ITEM_MAP[activeSelection.itemId];
  const activeColor = COLOR_MAP[activeSelection.colorId];

  // Mobile/Tablet streamlined view: horizontal category strip + touch-friendly swatches + garment cards
  if (compactMobile) {
    return (
      <div className="flex flex-col h-full min-h-0 bg-[#FAF9F7]">
        {/* Quick Horizontal Area Selector */}
        <div className="px-3 py-2 border-b border-[#141413]/8 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0 bg-white">
          {AREA_LIST.map((area) => {
            const sel = outfit[area];
            const item = ITEM_MAP[sel.itemId];
            const col = COLOR_MAP[sel.colorId];
            const isNone = Boolean(item?.isNoneOption);
            const selected = activeArea === area;

            return (
              <button
                key={area}
                type="button"
                onClick={() => onSetActiveArea(area)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selected
                    ? 'bg-[#141413] text-white border-[#141413]'
                    : 'bg-[#FAF9F7] text-[#3E3C37] border-[#141413]/12 hover:border-[#141413]/30'
                }`}
              >
                {!isNone && col && (
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      col.needsBorder
                        ? selected
                          ? 'border border-white/50'
                          : 'border border-[#141413]/25'
                        : ''
                    }`}
                    style={{ backgroundColor: col.hex }}
                  />
                )}
                <span>{AREA_LABELS[area]}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Color Swatches + Garment Selector */}
        <div className="flex-1 min-h-0 overflow-y-auto studio-scroll px-3.5 py-3 space-y-3.5">
          {!activeItem?.isNoneOption && activeItemColorOptions.length > 0 && (
            <div>
              <div className="flex items-baseline justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#57544D]">
                  {activeItem?.name} Color
                </span>
                <span className="text-[11px] font-semibold text-[#141413]">
                  {activeColor?.name}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {activeItemColorOptions.map((opt) => {
                  const col = COLOR_MAP[opt.colorId];
                  if (!col) return null;
                  const isApplied = activeSelection.colorId === opt.colorId;
                  return (
                    <button
                      key={opt.colorId}
                      type="button"
                      onClick={() => onSelectColor(activeArea, opt.colorId)}
                      title={`${col.name} · Match ${opt.score}`}
                      aria-label={`Set ${AREA_LABELS[activeArea]} color to ${col.name}`}
                      className={`w-9 h-9 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                        isApplied
                          ? 'ring-2 ring-[#141413] ring-offset-2 scale-105'
                          : 'hover:scale-105'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-full block ${
                          col.needsBorder ? 'border border-[#141413]/25' : ''
                        }`}
                        style={{ backgroundColor: col.hex }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#57544D]">
                Select {AREA_LABELS[activeArea]}
              </span>
              <button
                type="button"
                onClick={onResetLook}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#57544D] hover:text-[#141413] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset ({wornCount}/6)</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {wearableItems.map((item) => {
                const previewColorId =
                  outfit[activeArea].itemId === item.id &&
                  item.supportedColors.includes(outfit[activeArea].colorId)
                    ? outfit[activeArea].colorId
                    : item.supportedColors[0];
                const previewUrl = getAssetUrl(item.id, previewColorId);
                const isActive = outfit[activeArea].itemId === item.id;
                const thumbStyle = getThumbView(item, item.area);

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectItem(activeArea, item)}
                    className={`rounded-xl border p-2 text-left transition-all flex items-center gap-2.5 cursor-pointer ${
                      isActive
                        ? 'bg-white border-[#141413] shadow-xs'
                        : 'bg-white/75 border-[#141413]/10 hover:border-[#141413]/30'
                    }`}
                  >
                    <div className="w-12 h-12 rounded-lg bg-[#EAE8E2] overflow-hidden shrink-0 flex items-center justify-center">
                      <SafeThumb
                        src={previewUrl}
                        alt={item.name}
                        fallbackLabel={item.category}
                        thumbStyle={thumbStyle}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[#141413] truncate">{item.name}</p>
                      <p className="text-[10px] text-[#6B6860] mt-0.5">
                        {item.supportedColors.length} shades
                      </p>
                    </div>
                  </button>
                );
              })}

              {noneItem && (
                <button
                  type="button"
                  onClick={() => onSelectItem(activeArea, noneItem)}
                  className={`rounded-xl border p-2.5 text-center flex items-center justify-center text-xs font-semibold transition-colors cursor-pointer ${
                    activeSelection.itemId === noneItem.id
                      ? 'bg-[#141413] text-white border-[#141413]'
                      : 'bg-white/60 text-[#57544D] border-[#141413]/10 hover:border-[#141413]/30'
                  }`}
                >
                  None / Remove
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Desktop Left Studio Panel (Overview -> Items drilldown with drag-and-drop)
  return (
    <aside
      aria-label="Outfit Pieces"
      className="flex flex-col h-full min-h-0 bg-[#FAF9F7] border-r border-[#141413]/8"
    >
      {/* Left Panel Header */}
      <div className="px-4 py-3 border-b border-[#141413]/8 flex items-center justify-between gap-2 shrink-0">
        {leftView === 'overview' ? (
          <>
            <h2 className="font-display text-xs font-bold uppercase tracking-[0.07em] text-[#141413]">
              Outfit Pieces
            </h2>
            <span className="text-[11px] text-[#6B6860]">Click or drag</span>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onSetLeftView('overview')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141413] hover:text-[#57544D] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Pieces</span>
            </button>
            <span className="text-[11px] font-bold uppercase tracking-[0.07em] text-[#6B6860]">
              {AREA_LABELS[activeArea]}
            </span>
          </>
        )}
      </div>

      {/* Left Panel Body */}
      <div className="flex-1 min-h-0 overflow-y-auto studio-scroll px-4 py-3">
        {leftView === 'overview' ? (
          <div className="space-y-2">
            {AREA_LIST.map((area) => {
              const sel = outfit[area];
              const item = ITEM_MAP[sel.itemId];
              const col = COLOR_MAP[sel.colorId];
              const isSelected = activeArea === area;
              const isNone = Boolean(item?.isNoneOption);
              const thumbUrl = !isNone ? getAssetUrl(sel.itemId, sel.colorId) : null;
              const thumbStyle = getThumbView(item, area);

              return (
                <button
                  key={area}
                  type="button"
                  onClick={() => {
                    onSetActiveArea(area);
                    onSetLeftView('items');
                  }}
                  className={`w-full text-left rounded-xl px-2.5 py-2 border transition-all flex items-center justify-between gap-2.5 cursor-pointer ${
                    isSelected
                      ? 'bg-white border-[#141413] shadow-xs'
                      : 'bg-white/65 border-[#141413]/8 hover:border-[#141413]/25 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-11 h-11 rounded-lg bg-[#EAE8E2] overflow-hidden shrink-0 flex items-center justify-center">
                      <SafeThumb
                        src={thumbUrl}
                        alt={item?.name ?? area}
                        fallbackLabel="—"
                        thumbStyle={thumbStyle}
                      />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-[0.06em] text-[#75726B] block">
                        {AREA_LABELS[area]}
                      </span>
                      <p className="text-xs font-semibold text-[#141413] truncate">
                        {isNone ? 'None' : item?.name}
                      </p>
                      {!isNone && col && (
                        <span className="inline-flex items-center gap-1.5 text-[11px] text-[#57544D] mt-0.5">
                          <span
                            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                              col.needsBorder ? 'border border-[#141413]/25' : ''
                            }`}
                            style={{ backgroundColor: col.hex }}
                          />
                          <span className="truncate">{col.name}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <ChevronRight className="w-3.5 h-3.5 text-[#75726B] shrink-0" />
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Active Item Color Picker */}
            {!activeItem?.isNoneOption && activeItemColorOptions.length > 0 && (
              <div className="pb-3.5 border-b border-[#141413]/8">
                <div className="flex items-baseline justify-between mb-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#57544D]">
                    Color · Ranked by Harmony
                  </span>
                  <span className="text-[11px] font-semibold text-[#141413]">
                    {activeColor?.name}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeItemColorOptions.map((opt) => {
                    const col = COLOR_MAP[opt.colorId];
                    if (!col) return null;
                    const isApplied = activeSelection.colorId === opt.colorId;
                    return (
                      <button
                        key={opt.colorId}
                        type="button"
                        onClick={() => onSelectColor(activeArea, opt.colorId)}
                        title={`${col.name} · Harmony ${opt.score}/100`}
                        aria-label={`Set ${AREA_LABELS[activeArea]} color to ${col.name}`}
                        className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                          isApplied
                            ? 'ring-2 ring-[#141413] ring-offset-1 scale-105'
                            : 'hover:scale-105'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-full block ${
                            col.needsBorder ? 'border border-[#141413]/25' : ''
                          }`}
                          style={{ backgroundColor: col.hex }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Draggable Garment Item List */}
            <div className="space-y-2">
              {wearableItems.map((item) => {
                const previewColorId =
                  outfit[activeArea].itemId === item.id &&
                  item.supportedColors.includes(outfit[activeArea].colorId)
                    ? outfit[activeArea].colorId
                    : item.supportedColors[0];
                const previewUrl = getAssetUrl(item.id, previewColorId);
                const isActive = outfit[activeArea].itemId === item.id;
                const thumbStyle = getThumbView(item, item.area);

                return (
                  <div
                    key={item.id}
                    draggable
                    onDragStart={(e) => {
                      onDragStartPiece(item.area);
                      const payload = JSON.stringify({
                        itemId: item.id,
                        colorId: previewColorId,
                      });
                      e.dataTransfer.setData('application/x-fitmatch-piece', payload);
                      e.dataTransfer.setData('text/plain', payload);
                      e.dataTransfer.effectAllowed = 'copy';
                    }}
                    onDragEnd={onDragEndPiece}
                    onClick={() => onSelectItem(activeArea, item)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectItem(activeArea, item);
                      }
                    }}
                    className={`group rounded-xl border p-2 transition-all flex items-center gap-3 cursor-grab active:cursor-grabbing ${
                      isActive
                        ? 'bg-white border-[#141413] shadow-xs'
                        : 'bg-white/70 border-[#141413]/10 hover:border-[#141413]/30 hover:bg-white'
                    }`}
                  >
                    <div className="relative w-14 h-14 rounded-lg bg-[#EAE8E2] overflow-hidden shrink-0 flex items-center justify-center">
                      <SafeThumb
                        src={previewUrl}
                        alt={item.name}
                        fallbackLabel={item.category}
                        thumbStyle={thumbStyle}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-semibold text-[#141413] truncate">
                          {item.name}
                        </p>
                      </div>
                      <p className="text-[11px] text-[#6B6860] mt-0.5">
                        {item.supportedColors.length} shades · {item.formality.replace('-', ' ')}
                      </p>
                    </div>
                    <GripVertical className="w-3.5 h-3.5 text-[#75726B]/60 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                  </div>
                );
              })}

              {noneItem && (
                <button
                  type="button"
                  onClick={() => onSelectItem(activeArea, noneItem)}
                  className={`w-full text-left rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                    activeSelection.itemId === noneItem.id
                      ? 'bg-[#141413] text-white border-[#141413]'
                      : 'bg-white/60 text-[#57544D] border-[#141413]/10 hover:border-[#141413]/25'
                  }`}
                >
                  Remove {AREA_LABELS[activeArea]} (None)
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Left Panel Compact Footer */}
      <div className="px-4 py-2.5 border-t border-[#141413]/8 shrink-0 flex items-center justify-between">
        <button
          type="button"
          onClick={onResetLook}
          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#57544D] hover:text-[#141413] transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Clear All</span>
        </button>
        <span className="text-[11px] font-medium text-[#75726B]">{wornCount} of 6 worn</span>
      </div>
    </aside>
  );
};

import React from 'react';
import { AlertCircle, Check, Sparkles } from 'lucide-react';
import { COLOR_MAP, ITEM_MAP } from '../data/customizerData';
import type { CompleteYourLookResult } from '../engine/matchingEngine';
import type { OutfitArea, OutfitScoreResult, OutfitState } from '../types/customizer';
import { AREA_LABELS } from './PiecesPanel';

interface RecommendationsPanelProps {
  outfit: OutfitState;
  activeArea: OutfitArea;
  outfitScore: OutfitScoreResult;
  completeLook: CompleteYourLookResult;
  expandedCats: Partial<Record<OutfitArea, boolean>>;
  onToggleCategory: (category: OutfitArea) => void;
  onApplyRecommendation: (category: OutfitArea, targetItemId: string, colorId: string) => void;
  onStyleMyLook: () => void;
  styledFeedback: boolean;
  compactMobile?: boolean;
}

function getScoreBadgeColor(score: number): string {
  if (score >= 90) return 'bg-emerald-500/12 text-emerald-800 border-emerald-500/25';
  if (score >= 76) return 'bg-amber-500/12 text-amber-900 border-amber-500/25';
  if (score === 0) return 'bg-[#141413]/6 text-[#57544D] border-[#141413]/10';
  return 'bg-rose-500/12 text-rose-800 border-rose-500/25';
}

export const RecommendationsPanel: React.FC<RecommendationsPanelProps> = ({
  outfit,
  activeArea,
  outfitScore,
  completeLook,
  expandedCats,
  onToggleCategory,
  onApplyRecommendation,
  onStyleMyLook,
  styledFeedback,
  compactMobile = false,
}) => {
  const activeSelection = outfit[activeArea];
  const activeItem = ITEM_MAP[activeSelection.itemId];
  const activeColor = COLOR_MAP[activeSelection.colorId];

  return (
    <aside
      aria-label="Complete Your Look"
      className={`flex flex-col h-full min-h-0 bg-white ${
        compactMobile ? '' : 'border-l border-[#141413]/8'
      }`}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#141413]/8 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-xs font-bold uppercase tracking-[0.07em] text-[#141413]">
            Complete Your Look
          </h2>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getScoreBadgeColor(
              outfitScore.score,
            )}`}
          >
            {outfitScore.label}
          </span>
        </div>

        <p className="text-xs font-semibold text-[#141413] mt-1.5">
          {completeLook.contextHeadline}
        </p>
        <p className="text-[11px] text-[#6B6860] mt-0.5">{completeLook.contextSubtitle}</p>

        {/* Active Anchor Indicator */}
        <div className="mt-2 pt-2 border-t border-[#141413]/6 flex items-center justify-between text-[11px]">
          <span className="font-semibold uppercase tracking-[0.05em] text-[#6B6860]">
            Anchor · {AREA_LABELS[activeArea]}
          </span>
          <span className="font-medium text-[#141413] truncate ml-2">
            {activeItem?.isNoneOption
              ? 'None selected'
              : `${activeColor?.name ?? ''} ${activeItem?.name ?? ''}`.trim()}
          </span>
        </div>

        {/* Actionable Occasion Formality Tip */}
        {outfitScore.occasionTip && (
          <div className="mt-2 rounded-lg bg-amber-50 border border-amber-200/80 px-2.5 py-1.5 flex items-start gap-2 text-[11px] text-amber-950">
            <AlertCircle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
            <span className="leading-snug">{outfitScore.occasionTip}</span>
          </div>
        )}
      </div>

      {/* Category Recommendations */}
      <div className="flex-1 min-h-0 overflow-y-auto studio-scroll px-4 py-3 space-y-4">
        {completeLook.groups.map((group) => {
          if (group.recommendations.length === 0) return null;
          const isExpanded = Boolean(expandedCats[group.category]);
          const visibleRecs = isExpanded
            ? group.recommendations
            : group.recommendations.slice(0, 3);
          const hasMore = group.recommendations.length > 3;

          return (
            <div key={group.category} className="space-y-1.5">
              <div className="flex items-baseline justify-between">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.07em] text-[#141413]">
                  {AREA_LABELS[group.category]}
                </h3>
                {hasMore ? (
                  <button
                    type="button"
                    onClick={() => onToggleCategory(group.category)}
                    className="text-[11px] font-medium text-[#57544D] hover:text-[#141413] hover:underline underline-offset-2 cursor-pointer"
                  >
                    {isExpanded ? 'Show less' : `View all (${group.recommendations.length})`}
                  </button>
                ) : (
                  <span className="text-[10px] text-[#75726B]">
                    {group.isMissingPiece ? 'Empty' : 'Top match'}
                  </span>
                )}
              </div>

              <div className="space-y-1">
                {visibleRecs.map((rec) => {
                  const col = COLOR_MAP[rec.colorId];
                  if (!col) return null;
                  const targetItem = ITEM_MAP[rec.targetItemId];

                  return (
                    <button
                      key={`${group.category}-${rec.colorId}`}
                      type="button"
                      onClick={() =>
                        onApplyRecommendation(group.category, rec.targetItemId, rec.colorId)
                      }
                      className={`w-full text-left rounded-xl px-2.5 py-2 border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                        rec.isCurrentlyActive
                          ? 'bg-[#141413] text-white border-[#141413]'
                          : 'bg-[#FAF9F7] text-[#141413] border-[#141413]/8 hover:border-[#141413]/30 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-4 h-4 rounded-full shrink-0 flex items-center justify-center ${
                            col.needsBorder
                              ? rec.isCurrentlyActive
                                ? 'border border-white/40'
                                : 'border border-[#141413]/25'
                              : ''
                          }`}
                          style={{ backgroundColor: col.hex }}
                        >
                          {rec.isCurrentlyActive && (
                            <Check
                              className={`w-2.5 h-2.5 ${
                                ['white', 'off-white', 'cream', 'beige', 'silver'].includes(col.id)
                                  ? 'text-[#141413]'
                                  : 'text-white'
                              }`}
                            />
                          )}
                        </span>
                        <span className="text-xs font-medium truncate">{col.name}</span>
                        {(rec.willSwitchPiece || group.isMissingPiece) && targetItem && (
                          <span
                            className={`text-[10px] truncate ${
                              rec.isCurrentlyActive ? 'text-white/70' : 'text-[#75726B]'
                            }`}
                          >
                            · {targetItem.name}
                          </span>
                        )}
                      </div>

                      <span
                        className={`text-xs font-mono font-semibold tabular-nums shrink-0 ${
                          rec.isCurrentlyActive ? 'text-white' : 'text-[#141413]'
                        }`}
                      >
                        {rec.score}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer Summary + Quick Auto-Match CTA on Mobile */}
      <div className="px-4 py-2.5 border-t border-[#141413]/8 shrink-0 flex items-center justify-between gap-2 bg-[#FAF9F7]/60">
        <p className="text-[11px] text-[#57544D] truncate">{outfitScore.summary}</p>
        {compactMobile && (
          <button
            type="button"
            onClick={onStyleMyLook}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#141413] text-white text-[11px] font-semibold shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3 h-3" />
            <span>{styledFeedback ? 'Matched' : 'Auto-Match'}</span>
          </button>
        )}
      </div>
    </aside>
  );
};

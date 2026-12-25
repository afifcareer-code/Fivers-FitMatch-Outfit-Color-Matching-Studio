import React, { useEffect } from 'react';
import { Trash2, X } from 'lucide-react';
import { COLOR_MAP, ITEM_MAP } from '../data/customizerData';
import type { SavedCustomLook } from '../types/customizer';
import { AREA_LIST } from './PiecesPanel';

interface SavedLooksDrawerProps {
  open: boolean;
  savedLooks: SavedCustomLook[];
  onClose: () => void;
  onLoadLook: (look: SavedCustomLook) => void;
  onDeleteLook: (id: string) => void;
}

export const SavedLooksDrawer: React.FC<SavedLooksDrawerProps> = ({
  open,
  savedLooks,
  onClose,
  onLoadLook,
  onDeleteLook,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/30 backdrop-blur-[2px] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Saved Looks"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm h-full bg-white border-l border-[#141413]/10 flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#141413]/8 flex items-center justify-between shrink-0">
          <div>
            <h2 className="font-display text-sm font-bold text-[#141413]">Saved Looks</h2>
            <p className="text-[11px] text-[#6B6860] mt-0.5">
              {savedLooks.length} of 20 saved on this device
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Saved Looks"
            className="p-2 rounded-lg text-[#57544D] hover:text-[#141413] hover:bg-[#FAF9F7] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto studio-scroll p-4 space-y-2.5">
          {savedLooks.length === 0 ? (
            <div className="rounded-xl bg-[#FAF9F7] border border-dashed border-[#141413]/15 p-5 text-center">
              <p className="text-xs font-semibold text-[#141413]">No saved looks yet</p>
              <p className="text-[11px] text-[#6B6860] leading-relaxed mt-1">
                Tap Save Look in the top bar to bookmark your favorite outfit &amp; color pairings here.
              </p>
            </div>
          ) : (
            savedLooks.map((look) => {
              const swatches = AREA_LIST.flatMap((area) => {
                const slot = look.outfit[area];
                const item = ITEM_MAP[slot.itemId];
                const col = COLOR_MAP[slot.colorId];
                if (!item || item.isNoneOption || !col) return [];
                return [{ area, col }];
              });

              return (
                <div
                  key={look.id}
                  className="rounded-xl bg-[#FAF9F7] border border-[#141413]/10 hover:border-[#141413]/25 transition-colors p-3 flex items-center justify-between gap-2.5"
                >
                  <button
                    type="button"
                    onClick={() => onLoadLook(look)}
                    className="text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 rounded bg-[#141413]/8 text-[10px] font-semibold uppercase tracking-wide text-[#141413]">
                        {look.occasion}
                      </span>
                      <span className="text-[11px] font-mono font-semibold text-[#57544D] tabular-nums">
                        {look.score}/100
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[#141413] truncate mt-1.5">
                      {look.title}
                    </p>
                    {swatches.length > 0 && (
                      <div className="flex items-center gap-1.5 mt-2">
                        {swatches.map(({ area, col }) => (
                          <span
                            key={area}
                            title={`${col.name}`}
                            className={`w-3.5 h-3.5 rounded-full ${
                              col.needsBorder ? 'border border-[#141413]/25' : ''
                            }`}
                            style={{ backgroundColor: col.hex }}
                          />
                        ))}
                      </div>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteLook(look.id)}
                    aria-label={`Delete ${look.title}`}
                    className="p-2 rounded-lg text-[#6B6860] hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

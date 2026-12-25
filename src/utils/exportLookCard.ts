import {
  BASE_MODEL_ASSET,
  COLOR_MAP,
  ITEM_MAP,
  OCCASION_MAP,
  resolveOutfitAsset,
} from '../data/customizerData';
import type { OccasionTheme, OutfitArea, OutfitScoreResult, OutfitState } from '../types/customizer';

const EXPORT_LAYER_ORDER: OutfitArea[] = ['bottom', 'top', 'shoes', 'head', 'watch', 'bag'];

const CARD_BG_STOPS: Record<OccasionTheme, { top: string; mid: string; bot: string; isDark: boolean }> = {
  Office: { top: '#ECE8E1', mid: '#E3DDD3', bot: '#D6CFC3', isDark: false },
  Daily: { top: '#F5F4F0', mid: '#ECEAE4', bot: '#DFDCD4', isDark: false },
  Sport: { top: '#E8ECEF', mid: '#DCE2E8', bot: '#CBD2DA', isDark: false },
  Weekend: { top: '#F1EAE0', mid: '#E7DDD0', bot: '#D9CCBA', isDark: false },
  Travel: { top: '#EAEAE8', mid: '#DFDFDC', bot: '#CECECA', isDark: false },
  Special: { top: '#27282D', mid: '#1D1E22', bot: '#141518', isDark: true },
};

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

export async function exportOutfitLookCard(
  occasion: OccasionTheme,
  outfit: OutfitState,
  scoreResult: OutfitScoreResult,
): Promise<void> {
  const cardW = 1080;
  const cardH = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = cardW;
  canvas.height = cardH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const theme = CARD_BG_STOPS[occasion];
  const grad = ctx.createLinearGradient(0, 0, 0, cardH);
  grad.addColorStop(0, theme.top);
  grad.addColorStop(0.68, theme.mid);
  grad.addColorStop(1, theme.bot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, cardW, cardH);

  // Soft editorial spotlight behind model
  const spot = ctx.createRadialGradient(cardW / 2, cardH * 0.42, 40, cardW / 2, cardH * 0.42, 480);
  spot.addColorStop(0, theme.isDark ? 'rgba(255,248,236,0.16)' : 'rgba(255,255,255,0.75)');
  spot.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, cardW, cardH);

  // Ground contact shadow
  ctx.save();
  ctx.translate(cardW / 2, 1138);
  ctx.scale(1, 0.14);
  const sh = ctx.createRadialGradient(0, 0, 10, 0, 0, 175);
  sh.addColorStop(0, theme.isDark ? 'rgba(0,0,0,0.68)' : 'rgba(30,28,24,0.32)');
  sh.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.arc(0, 0, 175, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Collect layers sorted by zIndex
  const layerSpecs = EXPORT_LAYER_ORDER.map((area) => {
    const resolved = resolveOutfitAsset(area, outfit[area]);
    const item = ITEM_MAP[outfit[area].itemId];
    if (!resolved || !item || item.isNoneOption) return null;
    return { src: resolved.asset, zIndex: item.placement.zIndex };
  })
    .filter((v): v is NonNullable<typeof v> => v !== null)
    .sort((a, b) => a.zIndex - b.zIndex);

  const images = await Promise.all([
    loadImage(BASE_MODEL_ASSET),
    ...layerSpecs.map((l) => loadImage(l.src)),
  ]);

  // Draw model & garment layers centered in editorial frame (896x1200 -> 780x1045)
  const drawH = 1045;
  const drawW = Math.round((896 / 1200) * drawH);
  const drawX = Math.round((cardW - drawW) / 2);
  const drawY = 128;

  for (const img of images) {
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
  }

  // Editorial header text
  const fg = theme.isDark ? '#FFFFFF' : '#141413';
  const muted = theme.isDark ? 'rgba(255,255,255,0.65)' : '#57544D';

  ctx.fillStyle = fg;
  ctx.font = '700 32px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('FitMatch', 64, 82);

  ctx.fillStyle = muted;
  ctx.font = '500 20px "DM Sans", system-ui, sans-serif';
  ctx.fillText(`${OCCASION_MAP[occasion].name.toUpperCase()} STUDIO`, 64, 114);

  // Score badge top right
  ctx.textAlign = 'right';
  ctx.fillStyle = fg;
  ctx.font = '700 42px "JetBrains Mono", monospace';
  ctx.fillText(`${scoreResult.score}/100`, cardW - 64, 86);
  ctx.fillStyle = muted;
  ctx.font = '600 18px "DM Sans", system-ui, sans-serif';
  ctx.fillText(scoreResult.label.toUpperCase(), cardW - 64, 114);
  ctx.textAlign = 'left';

  // Bottom palette footer strip
  const footerY = cardH - 132;
  ctx.fillStyle = theme.isDark ? 'rgba(0,0,0,0.34)' : 'rgba(255,255,255,0.68)';
  ctx.fillRect(0, footerY, cardW, 132);

  const entries = (['head', 'top', 'bottom', 'shoes', 'watch', 'bag'] as OutfitArea[])
    .map((area) => {
      const item = ITEM_MAP[outfit[area].itemId];
      const color = COLOR_MAP[outfit[area].colorId];
      if (!item || item.isNoneOption || !color) return null;
      return { item, color };
    })
    .filter((v): v is NonNullable<typeof v> => v !== null);

  let cursorX = 64;
  ctx.font = '600 20px "DM Sans", system-ui, sans-serif';
  for (const { item, color } of entries.slice(0, 6)) {
    ctx.beginPath();
    ctx.arc(cursorX + 10, footerY + 52, 10, 0, Math.PI * 2);
    ctx.fillStyle = color.hex;
    ctx.fill();
    ctx.strokeStyle = theme.isDark ? 'rgba(255,255,255,0.35)' : 'rgba(20,20,19,0.22)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = fg;
    const text = `${color.name} ${item.category}`;
    ctx.fillText(text, cursorX + 28, footerY + 59);
    const width = ctx.measureText(text).width + 58;
    cursorX += width;
    if (cursorX > cardW - 220) break;
  }

  ctx.fillStyle = muted;
  ctx.font = '400 18px "DM Sans", system-ui, sans-serif';
  ctx.fillText(scoreResult.summary, 64, footerY + 100);

  // Trigger download
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = `fitmatch-${occasion.toLowerCase()}-look.png`;
  link.href = dataUrl;
  link.click();
}

#!/usr/bin/env python3
"""
FitMatch Studio V5 — High-Precision Computer Vision Asset Pipeline
Extracts photorealistic, defringed, anti-aliased WebP garment layers from aligned studio plates.
Uses OpenCV GrabCut + quadratic cyclorama modeling + Lab color-space fabric recoloring +
seamless waistband synthesis so every top x bottom combination fits cleanly with zero halos.
"""

import argparse
import os
import sys
import cv2
import numpy as np
from scipy import ndimage
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_DIR = os.path.join(ROOT, "src", "assets", "images")
OUT_DIR = os.path.join(ROOT, "public", "assets")

W, H = 896, 1200

PALETTE = {
    "white": "#F4F4F1",
    "off-white": "#EFEBE2",
    "cream": "#EAE2D1",
    "beige": "#D2BFA4",
    "grey": "#8A8E94",
    "silver": "#C2C6CC",
    "charcoal": "#393C42",
    "black": "#1E2023",
    "light-blue": "#9DC0DE",
    "navy": "#1E2F4C",
    "royal-blue": "#2751A5",
    "olive": "#55603E",
    "sage": "#889D84",
    "forest-green": "#234332",
    "tan": "#C6986B",
    "khaki": "#B4A078",
    "camel": "#BD9464",
    "brown": "#764829",
    "dark-brown": "#3F2618",
    "burgundy": "#63202B",
    "maroon": "#4D161F",
}

GARMENT_COLORS = {
    ("head", "cap"): ["black", "navy", "beige", "olive", "white", "off-white", "charcoal", "grey", "tan"],
    ("head", "beanie"): ["charcoal", "black", "camel", "olive", "navy", "grey", "sage", "burgundy"],
    ("top", "tshirt"): ["white", "off-white", "cream", "beige", "grey", "charcoal", "black", "light-blue", "navy", "royal-blue", "olive", "sage", "forest-green", "burgundy", "maroon"],
    ("top", "polo"): ["white", "off-white", "cream", "navy", "royal-blue", "black", "olive", "sage", "forest-green", "burgundy", "maroon"],
    ("top", "shirt"): ["white", "off-white", "cream", "beige", "grey", "charcoal", "light-blue", "navy", "sage"],
    ("top", "overshirt"): ["olive", "sage", "forest-green", "navy", "camel", "tan", "charcoal", "khaki", "brown", "cream"],
    ("top", "jacket"): ["navy", "charcoal", "black", "dark-brown", "grey", "olive", "burgundy"],
    ("bottom", "jeans"): ["navy", "black", "charcoal", "grey", "light-blue", "off-white"],
    ("bottom", "chino"): ["beige", "khaki", "tan", "navy", "charcoal", "olive", "sage", "forest-green", "cream", "black", "grey", "brown"],
    ("bottom", "formal-pants"): ["navy", "charcoal", "black", "grey", "beige", "khaki", "dark-brown", "brown"],
    ("bottom", "shorts"): ["beige", "khaki", "tan", "navy", "olive", "sage", "grey", "charcoal", "black"],
    ("shoes", "sneakers"): ["white", "off-white", "cream", "beige", "grey", "black", "navy", "brown", "tan"],
    ("shoes", "loafers"): ["dark-brown", "black", "brown", "tan", "burgundy", "maroon", "camel"],
    ("shoes", "formal-shoes"): ["dark-brown", "brown", "black", "tan", "burgundy"],
    ("watch", "metal-watch"): ["silver", "grey", "black", "navy", "charcoal"],
    ("watch", "leather-watch"): ["dark-brown", "brown", "tan", "black"],
    ("bag", "backpack"): ["black", "charcoal", "olive", "forest-green", "navy", "grey", "brown", "tan"],
    ("bag", "tote"): ["beige", "cream", "off-white", "tan", "black", "olive", "sage", "navy"],
    ("bag", "briefcase"): ["dark-brown", "black", "brown", "tan", "camel"],
}


def load_rgb(filename: str) -> np.ndarray:
    path = os.path.join(SRC_DIR, filename)
    bgr = cv2.imread(path, cv2.IMREAD_COLOR)
    if bgr is None:
        raise FileNotFoundError(path)
    return cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)


def align_to_base(plate: np.ndarray, base: np.ndarray, max_shift: float = 2.5) -> np.ndarray:
    """Sub-pixel ECC translation alignment on face ROI so all plates share exact head/body alignment."""
    roi = (slice(130, 215), slice(405, 490))
    base_g = cv2.cvtColor(base[roi], cv2.COLOR_RGB2GRAY).astype(np.float32)
    plate_g = cv2.cvtColor(plate[roi], cv2.COLOR_RGB2GRAY).astype(np.float32)
    warp = np.eye(2, 3, dtype=np.float32)
    try:
        cc, warp = cv2.findTransformECC(
            base_g, plate_g, warp, cv2.MOTION_TRANSLATION,
            criteria=(cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 80, 1e-4),
        )
        dx, dy = float(warp[0, 2]), float(warp[1, 2])
        if cc > 0.85 and abs(dx) <= max_shift and abs(dy) <= max_shift:
            # Warp plate inversely into base coordinate frame
            M = np.array([[1.0, 0.0, -dx], [0.0, 1.0, -dy]], dtype=np.float32)
            return cv2.warpAffine(plate, M, (W, H), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE)
    except cv2.error:
        pass
    return plate


def load_ai_matte(key: str, raw_plate: np.ndarray, base: np.ndarray, max_shift: float = 2.5) -> np.ndarray | None:
    """Loads precomputed IS-Net AI alpha matte (0..255) and aligns it with the exact ECC warp as the plate."""
    matte_path = os.path.join(ROOT, "scripts", "ai_mattes", f"{key}_alpha.png")
    if not os.path.exists(matte_path):
        return None
    matte = np.array(Image.open(matte_path).convert("L"))
    if key == "base":
        return matte
    roi = (slice(130, 215), slice(405, 490))
    base_g = cv2.cvtColor(base[roi], cv2.COLOR_RGB2GRAY).astype(np.float32)
    plate_g = cv2.cvtColor(raw_plate[roi], cv2.COLOR_RGB2GRAY).astype(np.float32)
    warp = np.eye(2, 3, dtype=np.float32)
    try:
        cc, warp = cv2.findTransformECC(
            base_g, plate_g, warp, cv2.MOTION_TRANSLATION,
            criteria=(cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 80, 1e-4),
        )
        dx, dy = float(warp[0, 2]), float(warp[1, 2])
        if cc > 0.85 and abs(dx) <= max_shift and abs(dy) <= max_shift:
            M = np.array([[1.0, 0.0, -dx], [0.0, 1.0, -dy]], dtype=np.float32)
            return cv2.warpAffine(matte, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    except cv2.error:
        pass
    return matte


def fit_cyclorama_bg(rgb: np.ndarray) -> np.ndarray:
    """Fits a smooth quadratic background studio gradient per row using clean left & right margins."""
    xs = np.array([30, 90, 155, 740, 805, 865], dtype=np.float64)
    us = (xs - W / 2.0) / (W / 2.0)
    A = np.stack([np.ones_like(us), us, us ** 2], axis=1)  # (6, 3)
    pinv = np.linalg.pinv(A)  # (3, 6)

    # Sample horizontal median around each x to suppress noise
    samples = np.zeros((H, len(xs), 3), dtype=np.float64)
    for idx, x in enumerate(xs.astype(int)):
        samples[:, idx, :] = np.median(rgb[:, x - 12 : x + 13, :], axis=1)

    # Smooth vertically along rows
    for idx in range(len(xs)):
        for ch in range(3):
            samples[:, idx, ch] = ndimage.gaussian_filter1d(samples[:, idx, ch], sigma=5.0)

    # Compute quadratic coefficients for every row & channel: (H, 3_coeffs, 3_ch)
    coeffs = np.einsum("ij,hjc->hic", pinv, samples)
    all_u = (np.arange(W, dtype=np.float64) - W / 2.0) / (W / 2.0)
    basis = np.stack([np.ones(W), all_u, all_u ** 2], axis=0)  # (3, W)
    bg = np.einsum("hic,iw->hwc", coeffs, basis)
    return np.clip(bg, 0, 255).astype(np.float32)


def skin_mask_rgb(rgb: np.ndarray) -> np.ndarray:
    """Robust warm human skin detector in RGB + YCrCb."""
    r = rgb[:, :, 0].astype(np.float32)
    g = rgb[:, :, 1].astype(np.float32)
    b = rgb[:, :, 2].astype(np.float32)
    ycrcb = cv2.cvtColor(rgb, cv2.COLOR_RGB2YCrCb)
    cr = ycrcb[:, :, 1]
    cb = ycrcb[:, :, 2]
    warm = (r > 78) & (r > g + 6) & (g >= b) & ((r - b) >= 20)
    ycrcb_ok = (cr >= 133) & (cr <= 178) & (cb >= 82) & (cb <= 130)
    return warm & ycrcb_ok


def bg_distance_lab(rgb: np.ndarray, bg: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Returns perceptual Lab distance from cyclorama bg and chroma."""
    lab_img = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
    lab_bg = cv2.cvtColor(np.clip(bg, 0, 255).astype(np.uint8), cv2.COLOR_RGB2LAB).astype(np.float32)
    # Weight chromaticity a,b slightly higher since studio wall is neutral gray
    dL = lab_img[:, :, 0] - lab_bg[:, :, 0]
    da = (lab_img[:, :, 1] - lab_bg[:, :, 1]) * 1.45
    db = (lab_img[:, :, 2] - lab_bg[:, :, 2]) * 1.45
    dist = np.sqrt(dL ** 2 + da ** 2 + db ** 2)
    chroma = np.max(rgb, axis=2).astype(np.float32) - np.min(rgb, axis=2).astype(np.float32)
    return dist, chroma


def keep_largest_components(mask: np.ndarray, min_area: int = 300, max_keep: int | None = None) -> np.ndarray:
    num, labels, stats, _ = cv2.connectedComponentsWithStats(mask.astype(np.uint8), connectivity=8)
    if num <= 1:
        return np.zeros_like(mask, dtype=np.uint8)
    areas = [(stats[i, cv2.CC_STAT_AREA], i) for i in range(1, num) if stats[i, cv2.CC_STAT_AREA] >= min_area]
    areas.sort(reverse=True)
    if max_keep is not None:
        areas = areas[:max_keep]
    out = np.zeros_like(mask, dtype=np.uint8)
    for _, idx in areas:
        out[labels == idx] = 255
    return out


def segment_full_person_grabcut(
    rgb: np.ndarray,
    extra_fg_box: tuple[int, int, int, int] | None = None,
    body_lock_mask: np.ndarray | None = None,
) -> np.ndarray:
    """
    High-precision GrabCut full-body foreground segmentation on studio cyclorama.
    When body_lock_mask (the clean bare-model silhouette) is supplied, interior body
    pixels are locked as definite foreground so neutral-grey garments (blazer, grey
    trousers, shadowed shirt folds) can NEVER be misclassified as studio wall!
    """
    bg = fit_cyclorama_bg(rgb)
    dist, chroma = bg_distance_lab(rgb, bg)
    skin = skin_mask_rgb(rgb)

    gc_mask = np.full((H, W), cv2.GC_PR_BGD, dtype=np.uint8)

    # Outer margins are definite background
    gc_mask[:, :200] = cv2.GC_BGD
    gc_mask[:, 695:] = cv2.GC_BGD
    gc_mask[:52, :] = cv2.GC_BGD
    gc_mask[1168:, :] = cv2.GC_BGD

    # Very close to cyclorama & low chroma => definite BG (unless inside locked body)
    near_bg = (dist < 6.5) & (chroma < 10)
    gc_mask[near_bg] = cv2.GC_BGD

    # Definite foreground: strong diff or skin inside person corridor
    person_corridor = np.zeros((H, W), dtype=bool)
    person_corridor[60:1162, 225:670] = True

    strong_fg = person_corridor & ((dist > 22.0) | (chroma > 22.0) | skin)

    # Reject studio floor horizon shadow band below y=940 (outside shoes/legs)
    floor_zone = np.zeros((H, W), dtype=bool)
    floor_zone[940:, :] = True
    floor_shadow = floor_zone & (~skin) & (chroma < 13) & (dist < 42)
    strong_fg[floor_shadow] = False
    gc_mask[floor_shadow & (dist < 26)] = cv2.GC_BGD

    # Probable FG for moderate diff inside corridor
    prob_fg = person_corridor & (~floor_shadow) & ((dist > 9.5) | (chroma > 12.5))
    gc_mask[prob_fg] = cv2.GC_PR_FGD
    gc_mask[strong_fg] = cv2.GC_FGD

    # Keep central spine / head definitely FG
    gc_mask[120:210, 420:476] = cv2.GC_FGD

    if extra_fg_box is not None:
        x0, y0, x1, y1 = extra_fg_box
        sub_strong = (dist[y0:y1, x0:x1] > 14.0) | (chroma[y0:y1, x0:x1] > 14.0)
        gc_mask[y0:y1, x0:x1][sub_strong] = cv2.GC_PR_FGD

    # Arm-torso gap seeds: pixels close to cyclorama between arms and torso should be BGD
    arm_gap_zone = np.zeros((H, W), dtype=bool)
    arm_gap_zone[355:685, 326:386] = True
    arm_gap_zone[355:685, 510:570] = True
    gc_mask[arm_gap_zone & (dist < 13.5) & (chroma < 11.5) & (~skin)] = cv2.GC_BGD

    # Inner leg gap seeds: neutral cyclorama between thighs/calves/ankles
    leg_gap_zone = np.zeros((H, W), dtype=bool)
    leg_gap_zone[645:1165, 420:476] = True
    gc_mask[leg_gap_zone & (dist < 16.0) & (chroma < 12.0) & (~skin)] = cv2.GC_BGD

    # CRITICAL: Lock eroded base-body silhouette as definite FG on garment plates
    # so grey blazers, grey formal pants, and shaded shirt areas are 100% solid!
    if body_lock_mask is not None:
        ke = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
        locked = cv2.erode((body_lock_mask > 127).astype(np.uint8), ke) > 0
        # Don't force-lock inside true arm gaps or leg gaps if the plate shows cyclorama there
        clear_bg_gap = (arm_gap_zone | leg_gap_zone) & (dist < 8.5) & (chroma < 9.5)
        gc_mask[locked & (~clear_bg_gap)] = cv2.GC_FGD

    # Run GrabCut
    bgd_model = np.zeros((1, 65), np.float64)
    fgd_model = np.zeros((1, 65), np.float64)
    bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
    cv2.grabCut(bgr, gc_mask, None, bgd_model, fgd_model, 4, cv2.GC_INIT_WITH_MASK)

    fg = np.where((gc_mask == cv2.GC_FGD) | (gc_mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)

    # Guarantee locked interior body remains 100% solid
    if body_lock_mask is not None:
        ke = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
        locked_inner = cv2.erode((body_lock_mask > 127).astype(np.uint8), ke) > 0
        fg[locked_inner] = 255

    # Remove tiny specks, keep largest body (+ bag if slightly disconnected)
    fg = keep_largest_components(fg, min_area=1200)
    # Fill tiny interior pinholes only (not arm-torso or leg gaps!)
    inv = 255 - fg
    num, labels, stats, _ = cv2.connectedComponentsWithStats(inv, connectivity=4)
    for i in range(1, num):
        if stats[i, cv2.CC_STAT_AREA] < 240:
            fg[labels == i] = 255

    return fg


def smooth_and_defringe(
    rgb: np.ndarray,
    binary_mask: np.ndarray,
    erode_px: int = 1,
    feather_sigma: float = 0.75,
    defringe_radius: int = 3,
    dark_halo_cleanup: bool = True,
) -> np.ndarray:
    """
    Produces a buttery-smooth anti-aliased RGBA image with edge color decontamination (defringing).
    Eliminates jagged edges and bright gray studio halos on dark backgrounds.
    """
    m = (binary_mask > 127).astype(np.uint8) * 255

    # Slight morphological opening/closing to smooth 1px pixel stairs
    k3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, k3)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, k3)

    if erode_px > 0:
        ke = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (erode_px * 2 + 1, erode_px * 2 + 1))
        m_core = cv2.erode(m, ke)
    else:
        m_core = m.copy()

    # Smooth anti-aliased alpha along the silhouette edge
    alpha_f = cv2.GaussianBlur(m_core.astype(np.float32), (0, 0), sigmaX=feather_sigma, sigmaY=feather_sigma)
    # Tighten S-curve slightly so interior stays 255 and outer fade is crisp (~1.5px anti-aliased band)
    alpha_f = np.clip((alpha_f - 28.0) * (255.0 / 205.0), 0.0, 255.0)
    alpha = alpha_f.astype(np.uint8)

    # Color decontamination (defringing): replace boundary pixel RGB with nearest safe interior pixel RGB
    if defringe_radius > 0:
        kd = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (defringe_radius * 2 + 1, defringe_radius * 2 + 1))
        safe_interior = cv2.erode((alpha >= 245).astype(np.uint8), kd) > 0
        if np.any(safe_interior):
            # Nearest safe interior pixel index for every pixel in the image
            _, (ny, nx) = ndimage.distance_transform_edt(~safe_interior, return_indices=True)
            border_band = (alpha > 0) & (~safe_interior)
            clean_rgb = rgb.copy()
            if dark_halo_cleanup:
                # Blend 85% interior color on semi-transparent / outer halo ring to kill gray studio bleed
                edge_weight = np.where(alpha < 245, 0.92, 0.65).astype(np.float32)
                ew = edge_weight[border_band, None]
                interior_colors = rgb[ny[border_band], nx[border_band]].astype(np.float32)
                orig_colors = rgb[border_band].astype(np.float32)
                clean_rgb[border_band] = np.clip(interior_colors * ew + orig_colors * (1.0 - ew), 0, 255).astype(np.uint8)
            else:
                clean_rgb[border_band] = rgb[ny[border_band], nx[border_band]]
        else:
            clean_rgb = rgb.copy()
    else:
        clean_rgb = rgb.copy()

    rgba = np.zeros((H, W, 4), dtype=np.uint8)
    rgba[:, :, :3] = clean_rgb
    rgba[:, :, 3] = alpha
    # Zero RGB where alpha == 0 for cleaner compression
    rgba[alpha == 0, :3] = 0
    return rgba


def hex_to_rgb_tuple(hex_str: str) -> tuple[int, int, int]:
    h = hex_str.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def recolor_garment_lab(
    master_rgba: np.ndarray,
    target_hex: str,
    preserve_mask: np.ndarray | None = None,
    contrast_boost: float = 1.0,
) -> np.ndarray:
    """
    Photorealistic perceptual CIELAB fabric recoloring.
    Preserves real garment creases, folds, seams, highlights, and directional studio lighting
    while accurately shifting hue & value to target_hex.
    """
    out = master_rgba.copy()
    alpha = master_rgba[:, :, 3]
    active = alpha > 0
    if preserve_mask is not None:
        active = active & (~preserve_mask)

    if not np.any(active):
        return out

    # Target color in OpenCV Lab (L: 0..255, a: 0..255 centered at 128, b: 0..255 centered at 128)
    tr, tg, tb = hex_to_rgb_tuple(target_hex)
    target_px = np.array([[[tr, tg, tb]]], dtype=np.uint8)
    target_lab = cv2.cvtColor(target_px, cv2.COLOR_RGB2LAB)[0, 0].astype(np.float32)
    tL, ta, tb_lab = float(target_lab[0]), float(target_lab[1]), float(target_lab[2])

    src_lab = cv2.cvtColor(master_rgba[:, :, :3], cv2.COLOR_RGB2LAB).astype(np.float32)
    opaque_active = (alpha >= 200) & active
    if not np.any(opaque_active):
        opaque_active = active

    src_L = src_lab[:, :, 0]
    # Use robust percentile mean/std so bright buttons or dark pockets don't skew fabric midpoint
    med_L = float(np.median(src_L[opaque_active]))
    std_L = float(np.std(src_L[opaque_active])) + 1e-5

    # Adaptive luminance contrast curve depending on target fabric darkness/lightness
    if tL < 52.0:
        # Very dark fabrics (Black, Navy, Charcoal, Dark Brown, Maroon):
        # keep visible folds & subtle studio highlight so fabric never looks like a flat black cutout
        gain = 0.62 * contrast_boost
        floor_L = max(8.0, tL * 0.35)
        ceil_L = min(135.0, tL + 48.0)
    elif tL > 215.0:
        # Very light fabrics (White, Off-White, Cream):
        # preserve soft gray crease shading without clipping highlights
        gain = 0.58 * contrast_boost
        floor_L = max(145.0, tL - 65.0)
        ceil_L = 250.0
    else:
        # Mid-tones (Olive, Beige, Grey, Camel, Burgundy, Royal Blue, etc.)
        gain = 0.88 * contrast_boost
        floor_L = max(16.0, tL - 78.0)
        ceil_L = min(246.0, tL + 62.0)

    # Normalize source fold detail relative to source standard deviation (clamped so flat/noisy sources stay natural)
    norm_scale = np.clip(18.0 / max(std_L, 9.0), 0.72, 1.35)
    delta_L = (src_L - med_L) * gain * norm_scale
    new_L = np.clip(tL + delta_L, floor_L, ceil_L)

    # Subtle natural chromaticity rolloff in deep shadows and bright specular highlights
    # (real studio cloth loses slight saturation in specular highlights and deepens slightly in shadows)
    da_t = ta - 128.0
    db_t = tb_lab - 128.0
    highlight_desat = np.clip(1.0 - np.maximum(0.0, (new_L - 210.0) / 70.0) * 0.45, 0.55, 1.0)
    shadow_desat = np.clip(0.82 + 0.18 * (new_L / max(tL, 35.0)), 0.72, 1.05)
    sat_mod = highlight_desat * shadow_desat

    new_lab = src_lab.copy()
    new_lab[:, :, 0] = np.where(active, new_L, src_lab[:, :, 0])
    new_lab[:, :, 1] = np.where(active, np.clip(128.0 + da_t * sat_mod, 0, 255), src_lab[:, :, 1])
    new_lab[:, :, 2] = np.where(active, np.clip(128.0 + db_t * sat_mod, 0, 255), src_lab[:, :, 2])

    recolored_rgb = cv2.cvtColor(np.clip(new_lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2RGB)
    out[:, :, :3] = np.where(active[:, :, None], recolored_rgb, master_rgba[:, :, :3])
    out[alpha == 0, :3] = 0
    return out


def save_webp(rgba: np.ndarray, path: str, quality: int = 90):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im = Image.fromarray(rgba, mode="RGBA")
    im.save(path, format="WEBP", quality=quality, method=6)


def synthesize_waistband_on_bottom(
    bottom_rgba: np.ndarray,
    formal_rgba: np.ndarray,
    real_start_y: int,
    blend_height: int = 24,
) -> np.ndarray:
    """
    Ensures every bottom (chino, jeans, shorts) has a real photographic tailored waistband
    starting cleanly at y=516 (matching tucked Oxford Shirt hem), seamlessly blended into
    the garment's actual fabric below real_start_y!
    """
    out = bottom_rgba.copy()
    # Measure bottom's median Lab color just below real_start_y so waistband matches fabric tone seamlessly
    sample_zone = (bottom_rgba[real_start_y + 8 : real_start_y + 45, 375:520, 3] >= 220)
    if not np.any(sample_zone):
        return out

    sample_rgb = bottom_rgba[real_start_y + 8 : real_start_y + 45, 375:520, :3][sample_zone]
    med_rgb = np.median(sample_rgb, axis=0).astype(np.uint8)
    target_hex = "#{:02x}{:02x}{:02x}".format(int(med_rgb[0]), int(med_rgb[1]), int(med_rgb[2]))

    # Recolor formal trousers waistband zone to match this bottom's exact tone
    matched_formal = recolor_garment_lab(formal_rgba, target_hex, contrast_boost=0.85)

    # Zero out any junk captured from original plate's shirt above real_start_y
    out[:real_start_y, :, :] = 0

    # Copy waistband from y=514..real_start_y + blend_height with smooth vertical crossfade
    y_top = 514
    y_blend_end = min(H, real_start_y + blend_height)

    # Pure waistband above real_start_y
    out[y_top:real_start_y] = matched_formal[y_top:real_start_y]

    # Feathered crossfade band [real_start_y .. y_blend_end]
    for y in range(real_start_y, y_blend_end):
        t = (y - real_start_y) / float(max(1, blend_height))  # 0 at top -> 1 at bottom
        f_row = matched_formal[y].astype(np.float32)
        b_row = bottom_rgba[y].astype(np.float32)
        f_a = f_row[:, 3:4] / 255.0
        b_a = b_row[:, 3:4] / 255.0
        # Alpha union weighted smoothly
        out_a = np.clip(f_a * (1.0 - t) + b_a * t + np.minimum(f_a, b_a) * 0.5, 0.0, 1.0)
        # Color blend where both exist, else whichever exists
        w_b = b_a * t
        w_f = f_a * (1.0 - t)
        denom = np.maximum(w_b + w_f, 1e-5)
        out_rgb = (f_row[:, :3] * w_f + b_row[:, :3] * w_b) / denom
        out[y, :, :3] = np.clip(out_rgb, 0, 255).astype(np.uint8)
        out[y, :, 3] = np.clip(out_a[:, 0] * 255.0, 0, 255).astype(np.uint8)

    out[out[:, :, 3] == 0, :3] = 0
    return out


def cyclorama_outer_fg(rgb: np.ndarray, bg_thresh: float = 10.5, chroma_thresh: float = 11.0) -> np.ndarray:
    """
    Flood-fills outer studio cyclorama strictly from image borders + arm/leg gaps.
    Unlike GrabCut GMM, this NEVER leaks into neutral-grey garments (grey blazer,
    grey trousers, shadowed white shirts) because their outer silhouette edge stops flood-fill.
    """
    bg = fit_cyclorama_bg(rgb)
    dist, chroma = bg_distance_lab(rgb, bg)
    skin = skin_mask_rgb(rgb)

    is_bg_like = ((dist < bg_thresh) & (chroma < chroma_thresh) & (~skin)).astype(np.uint8)
    padded = np.pad(is_bg_like, ((1, 1), (1, 1)), mode="constant", constant_values=1)
    ff_mask = np.zeros((H + 4, W + 4), dtype=np.uint8)
    cv2.floodFill(padded, ff_mask, (0, 0), 2)

    # Also seed clean arm-torso gaps & leg gaps if they closely match the cyclorama
    for (sx, sy) in [
        (345, 510), (550, 510),
        (355, 580), (540, 580),
        (448, 720), (448, 860), (448, 990), (448, 1100),
    ]:
        if padded[sy + 1, sx + 1] == 1:
            cv2.floodFill(padded, ff_mask, (sx + 1, sy + 1), 2)

    outer_bg = padded[1:-1, 1:-1] == 2
    return np.where(outer_bg, 0, 255).astype(np.uint8)


def extract_all_masters():
    print("1/4 Loading and sub-pixel aligning studio plates...")
    base = load_rgb("base_mannequin_body_1796870432985.jpg")
    raw_office = load_rgb("plate_office_tailored_1796870432295.jpg")
    raw_smart = load_rgb("plate_smart_jacket_jeans_1796870433278.jpg")
    raw_casual = load_rgb("plate_casual_cap_shorts_1796870434055.jpg")
    raw_weekend = load_rgb("plate_weekend_overshirt_beanie_1796870434070.jpg")
    raw_polo = load_rgb("plate_polo_knit_1796870436714.jpg")

    office = align_to_base(raw_office, base)
    smart = align_to_base(raw_smart, base)
    casual = align_to_base(raw_casual, base)
    weekend = align_to_base(raw_weekend, base)
    polo = align_to_base(raw_polo, base)

    ai_base = load_ai_matte("base", base, base)
    ai_office = load_ai_matte("office", raw_office, base)
    ai_smart = load_ai_matte("smart", raw_smart, base)
    ai_casual = load_ai_matte("casual", raw_casual, base)
    ai_weekend = load_ai_matte("weekend", raw_weekend, base)
    ai_polo = load_ai_matte("polo", raw_polo, base)

    print("2/4 Running AI alpha-matte + body-locked segmentation on all 6 plates...")
    fg_base = np.where(ai_base > 120, 255, 0).astype(np.uint8) if ai_base is not None else segment_full_person_grabcut(base)

    # Base model cleanup: below y=940, bare model has ONLY warm-skin calves/ankles/feet (zero grey floor puddle!)
    base_skin = skin_mask_rgb(base)
    fg_base_clean = fg_base.copy()
    lower_roi = fg_base_clean[940:, :].copy()
    skin_lower = base_skin[940:, :]
    br = base[940:, :, 0].astype(np.float32)
    bg_c = base[940:, :, 1].astype(np.float32)
    bb = base[940:, :, 2].astype(np.float32)
    b_chroma_low = np.max(base[940:], axis=2).astype(np.float32) - np.min(base[940:], axis=2).astype(np.float32)
    warm_foot_shadow = (br > bg_c + 4) & (bg_c >= bb) & ((br - bb) >= 16) & (b_chroma_low >= 16) & (br > 58)
    lower_keep = (lower_roi > 127) & (skin_lower | warm_foot_shadow)
    # Remove any inner-heel neutral studio shadow between feet (y >= 1095, x in 430..488)
    ys_low = np.arange(940, H)[:, None]
    xs_low = np.arange(0, W)[None, :]
    inner_heel_shadow = (ys_low >= 1095) & (xs_low >= 430) & (xs_low <= 488) & (b_chroma_low < 24)
    lower_keep[inner_heel_shadow] = False
    lower_clean = (lower_keep.astype(np.uint8) * 255)
    lower_clean = cv2.morphologyEx(lower_clean, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    lower_clean = keep_largest_components(lower_clean, min_area=500, max_keep=2)
    fg_base_clean[940:, :] = lower_clean

    # Clean arm-torso gaps strictly on base model down to fingertips (y=350..685)
    base_bg = fit_cyclorama_bg(base)
    base_dist, base_chroma = bg_distance_lab(base, base_bg)
    arm_gap = np.zeros((H, W), dtype=bool)
    arm_gap[350:685, 326:384] = True
    arm_gap[350:685, 512:570] = True
    fg_base_clean[arm_gap & (base_dist < 22.0) & (base_chroma < 15.0) & (~base_skin)] = 0
    fg_base_clean = keep_largest_components(fg_base_clean, min_area=2000, max_keep=1)

    base_model_rgba = smooth_and_defringe(base, fg_base_clean, erode_px=1, feather_sigma=0.75, defringe_radius=3)

    # Use AI alpha matte when available; fallback to body-locked GrabCut + outer cyclorama flood-fill
    def build_plate_fg(plate: np.ndarray, extra_fg_box=None, bg_thresh: float = 10.5, ai_alpha: np.ndarray | None = None) -> np.ndarray:
        if ai_alpha is not None:
            ai_fg = np.where(ai_alpha > 120, 255, 0).astype(np.uint8)
            return keep_largest_components(ai_fg, min_area=1200)
        gc_fg = segment_full_person_grabcut(plate, extra_fg_box=extra_fg_box, body_lock_mask=fg_base_clean)
        outer_fg = cyclorama_outer_fg(plate, bg_thresh=bg_thresh, chroma_thresh=11.0)
        corridor = np.zeros((H, W), dtype=bool)
        corridor[58:1066, 235:660] = True
        if extra_fg_box is not None:
            x0, y0, x1, y1 = extra_fg_box
            corridor[y0:y1, x0:x1] = True
        combined = np.where((gc_fg > 127) | ((outer_fg > 127) & corridor), 255, 0).astype(np.uint8)
        return keep_largest_components(combined, min_area=1200)

    fg_office = build_plate_fg(office, extra_fg_box=(250, 620, 375, 920), bg_thresh=10.5, ai_alpha=ai_office)
    fg_smart = build_plate_fg(smart, bg_thresh=11.0, ai_alpha=ai_smart)
    fg_casual = build_plate_fg(casual, extra_fg_box=(230, 620, 390, 1015), bg_thresh=10.5, ai_alpha=ai_casual)
    fg_weekend = build_plate_fg(weekend, bg_thresh=10.5, ai_alpha=ai_weekend)
    fg_polo = build_plate_fg(polo, bg_thresh=10.5, ai_alpha=ai_polo)

    # Foot cover mask (dilated so shoes completely cover bare toes!)
    foot_cover = np.zeros((H, W), dtype=bool)
    foot_cover[1050:1155, 340:560] = cv2.dilate(
        (fg_base_clean[1050:1155, 340:560] > 127).astype(np.uint8),
        cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)),
    ) > 0

    masters = {"base_model": base_model_rgba}
    preserve_masks = {}

    print("3/4 Extracting clean individual garment layers...")

    def diff_from_base(plate: np.ndarray) -> np.ndarray:
        p_lab = cv2.cvtColor(plate, cv2.COLOR_RGB2LAB).astype(np.float32)
        b_lab = cv2.cvtColor(base, cv2.COLOR_RGB2LAB).astype(np.float32)
        return np.sqrt(np.sum((p_lab - b_lab) ** 2, axis=2))

    # Helper to cleanly strip neutral cyclorama/floor shadow between trouser legs & ankles
    def clean_leg_center_gap(sub_mask: np.ndarray, plate: np.ndarray, y0: int, y1: int, x0: int, x1: int) -> np.ndarray:
        bg_p = fit_cyclorama_bg(plate)
        p_dist, p_chroma = bg_distance_lab(plate, bg_p)
        ys = np.arange(y0, y1)[:, None]
        xs = np.arange(x0, x1)[None, :]
        # Strictly center gap between knees/calves/ankles (x: 428..468) so inner trouser fabric is never notched
        center_corridor = (ys >= 725) & (xs >= 428) & (xs <= 468)
        ankle_corridor = (ys >= 955) & (xs >= 420) & (xs <= 476)
        p_lum = cv2.cvtColor(plate[y0:y1, x0:x1], cv2.COLOR_RGB2GRAY).astype(np.float32)
        bg_gap = center_corridor & (p_chroma[y0:y1, x0:x1] < 12.5) & (p_dist[y0:y1, x0:x1] < 20.0)
        ankle_bg = ankle_corridor & (p_chroma[y0:y1, x0:x1] < 15.0) & ((p_dist[y0:y1, x0:x1] < 44.0) | (p_lum > 120))
        out = sub_mask.copy()
        out[bg_gap | ankle_bg] = 0
        # Reject outer floor shadow outside trouser leg width (studio floor is bright & achromatic)
        outer_floor = (
            ((ys >= 975) & ((xs < 354) | (xs > 542)) & (p_chroma[y0:y1, x0:x1] < 14.0))
            | ((ys >= 880) & ((xs < 362) | (xs > 534)) & (p_chroma[y0:y1, x0:x1] < 10.0) & (p_lum > 162))
        )
        out[outer_floor] = 0
        return out

    # Helper: smoothly extend garment edge by up to `radius` px ONLY where bare base-model peeks out (never into empty bg!)
    def seal_base_peek(
        garment_mask: np.ndarray,
        plate: np.ndarray,
        y0: int,
        y1: int,
        x0: int,
        x1: int,
        radius: int = 4,
        exclude_mask: np.ndarray | None = None,
    ) -> tuple[np.ndarray, np.ndarray]:
        """
        Covers 1-4px bare base-model shoulder/hip slivers using nearest valid garment pixels
        strictly inside fg_base_clean, without ever expanding into background air.
        Returns (sealed_mask, sealed_rgb).
        """
        m = (garment_mask > 127).astype(np.uint8) * 255
        roi = (slice(y0, y1), slice(x0, x1))
        k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (radius * 2 + 1, radius * 2 + 1))
        dil = cv2.dilate(m[roi], k) > 127
        base_fg = fg_base_clean[roi] > 127
        orig = m[roi] > 127
        add = dil & base_fg & (~orig)
        if exclude_mask is not None:
            add = add & (~exclude_mask[roi])
        if not np.any(add):
            return m, plate
        out_m = m.copy()
        out_m[roi] = np.where(orig | add, 255, 0).astype(np.uint8)
        out_rgb = plate.copy()
        if np.any(orig):
            _, (ny, nx) = ndimage.distance_transform_edt(~orig, return_indices=True)
            sub_rgb = out_rgb[roi].copy()
            sub_rgb[add] = plate[roi][ny[add], nx[add]]
            out_rgb[roi] = sub_rgb
        return out_m, out_rgb

    # --- HEAD: Baseball Cap (casual) ---
    cap_mask = np.zeros((H, W), dtype=np.uint8)
    cas_skin = skin_mask_rgb(casual)
    cas_diff = diff_from_base(casual)
    roi_c = (slice(60, 136), slice(384, 514))
    c_fg = fg_casual[roi_c] > 127
    c_lum = cv2.cvtColor(casual[roi_c], cv2.COLOR_RGB2GRAY)
    is_cap = c_fg & (~cas_skin[roi_c]) & (c_lum > 92) & (cas_diff[roi_c] > 20)
    cap_sub = (is_cap.astype(np.uint8) * 255)
    cap_sub = cv2.morphologyEx(cap_sub, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    cap_sub = keep_largest_components(cap_sub, min_area=600, max_keep=1)
    ys_c = np.arange(60, 136)[:, None]
    cap_sub[(ys_c > 113) & cas_skin[roi_c]] = 0
    cap_mask[roi_c] = cap_sub
    masters[("head", "cap")] = smooth_and_defringe(casual, cap_mask, erode_px=0, feather_sigma=0.65, defringe_radius=2)

    # --- HEAD: Ribbed Beanie (weekend) ---
    beanie_mask = np.zeros((H, W), dtype=np.uint8)
    wk_skin = skin_mask_rgb(weekend)
    wk_diff = diff_from_base(weekend)
    roi_b = (slice(56, 136), slice(384, 516))
    b_fg = fg_weekend[roi_b] > 127
    b_lum = cv2.cvtColor(weekend[roi_b], cv2.COLOR_RGB2GRAY)
    is_beanie = b_fg & (~wk_skin[roi_b]) & (b_lum > 82) & (wk_diff[roi_b] > 18)
    b_sub = (is_beanie.astype(np.uint8) * 255)
    b_sub = cv2.morphologyEx(b_sub, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    b_sub = keep_largest_components(b_sub, min_area=600, max_keep=1)
    ys_b = np.arange(56, 136)[:, None]
    b_sub[(ys_b > 113) & wk_skin[roi_b]] = 0
    beanie_mask[roi_b] = b_sub
    masters[("head", "beanie")] = smooth_and_defringe(weekend, beanie_mask, erode_px=0, feather_sigma=0.65, defringe_radius=2)

    # Neck exclusion mask shared for shoulder sealing
    neck_excl = np.zeros((H, W), dtype=bool)
    neck_excl[200:280, 405:492] = True

    # --- TOP: Basic T-Shirt (casual) ---
    ts_mask = np.zeros((H, W), dtype=np.uint8)
    cas_chroma = np.max(casual, axis=2).astype(np.float32) - np.min(casual, axis=2).astype(np.float32)
    cas_lum = cv2.cvtColor(casual, cv2.COLOR_RGB2GRAY).astype(np.float32)
    roi_ts = (slice(216, 618), slice(278, 618))
    ts_fg = fg_casual[roi_ts] > 127
    ys_ts = np.arange(216, 618)[:, None]
    xs_ts = np.arange(278, 618)[None, :]
    is_ts = ts_fg & (~cas_skin[roi_ts]) & (cas_lum[roi_ts] > 95) & (cas_chroma[roi_ts] < 30)
    is_ts[(ys_ts > 410) & ((xs_ts < 354) | (xs_ts > 542))] = False
    ts_sub = (is_ts.astype(np.uint8) * 255)
    ts_sub = cv2.morphologyEx(ts_sub, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    ts_sub = keep_largest_components(ts_sub, min_area=5000, max_keep=1)
    ts_sub[cas_skin[roi_ts]] = 0
    ts_mask[roi_ts] = ts_sub
    ts_mask, ts_rgb = seal_base_peek(ts_mask, casual, 225, 345, 290, 606, radius=4, exclude_mask=neck_excl)
    masters[("top", "tshirt")] = smooth_and_defringe(ts_rgb, ts_mask, erode_px=0, feather_sigma=0.7, defringe_radius=3)

    # --- TOP: Knit Polo (polo) ---
    pl_mask = np.zeros((H, W), dtype=np.uint8)
    pl_skin = skin_mask_rgb(polo)
    pl_chroma = np.max(polo, axis=2).astype(np.float32) - np.min(polo, axis=2).astype(np.float32)
    pl_lum = cv2.cvtColor(polo, cv2.COLOR_RGB2GRAY).astype(np.float32)
    roi_pl = (slice(208, 619), slice(278, 618))
    pl_fg = fg_polo[roi_pl] > 127
    ys_pl = np.arange(208, 619)[:, None]
    xs_pl = np.arange(278, 618)[None, :]
    is_pl = pl_fg & (~pl_skin[roi_pl]) & (pl_lum[roi_pl] > 95) & (pl_chroma[roi_pl] < 38)
    is_pl[(ys_pl > 415) & ((xs_pl < 354) | (xs_pl > 542))] = False
    pl_sub = (is_pl.astype(np.uint8) * 255)
    pl_sub = cv2.morphologyEx(pl_sub, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    pl_sub = keep_largest_components(pl_sub, min_area=5000, max_keep=1)
    pl_sub[pl_skin[roi_pl]] = 0
    pl_mask[roi_pl] = pl_sub
    pl_mask, pl_rgb = seal_base_peek(pl_mask, polo, 225, 345, 290, 606, radius=4, exclude_mask=neck_excl)
    masters[("top", "polo")] = smooth_and_defringe(pl_rgb, pl_mask, erode_px=0, feather_sigma=0.7, defringe_radius=3)

    # --- TOP: Oxford Dress Shirt (office) ---
    sh_mask = np.zeros((H, W), dtype=np.uint8)
    off_skin = skin_mask_rgb(office)
    off_chroma = np.max(office, axis=2).astype(np.float32) - np.min(office, axis=2).astype(np.float32)
    off_lum = cv2.cvtColor(office, cv2.COLOR_RGB2GRAY).astype(np.float32)
    roi_sh = (slice(206, 598), slice(275, 622))
    sh_fg = fg_office[roi_sh] > 127
    ys_sh = np.arange(206, 598)[:, None]
    xs_sh = np.arange(275, 622)[None, :]
    # Below tucked waistband (y >= 518), exclude the ENTIRE trouser waist/hip span (x: 344..552) so zero hanging white sliver appears beside hips!
    in_trouser_center = (ys_sh >= 518) & (xs_sh >= 344) & (xs_sh <= 552)
    is_sh = sh_fg & (~off_skin[roi_sh]) & (~in_trouser_center) & (off_lum[roi_sh] > 88) & (off_chroma[roi_sh] < 24)
    # Also ensure outer sleeves below y=518 only keep bright crisp white cuff fabric (lum > 148), never grey trouser edge
    is_sh[(ys_sh >= 518) & (off_lum[roi_sh] < 148)] = False
    is_sh[(ys_sh >= 584) & (xs_sh > 540) & (off_lum[roi_sh] < 182)] = False
    is_sh[ys_sh[:, 0] > 591, :] = False
    sh_sub = (is_sh.astype(np.uint8) * 255)
    sh_sub = cv2.morphologyEx(sh_sub, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    sh_sub = keep_largest_components(sh_sub, min_area=1200)
    neck_or_hands_sh = ((ys_sh < 268) & (xs_sh >= 400) & (xs_sh <= 496)) | (ys_sh > 576)
    sh_sub[neck_or_hands_sh & off_skin[roi_sh]] = 0
    sh_sub[in_trouser_center] = 0
    sh_mask[roi_sh] = sh_sub
    # Seal any 1-4px bare shoulder sliver of base model on shoulders without touching cuffs or trousers
    sh_mask, sh_rgb = seal_base_peek(sh_mask, office, 225, 355, 290, 606, radius=4, exclude_mask=neck_excl)
    masters[("top", "shirt")] = smooth_and_defringe(sh_rgb, sh_mask, erode_px=0, feather_sigma=0.7, defringe_radius=3)

    # --- BAG: Backpack Straps & TOP: Utility Overshirt (weekend) ---
    wk_lum = cv2.cvtColor(weekend, cv2.COLOR_RGB2GRAY).astype(np.float32)
    wk_r = weekend[:, :, 0].astype(np.float32)
    wk_b = weekend[:, :, 2].astype(np.float32)
    strap_raw = np.zeros((H, W), dtype=np.uint8)
    l_fg = fg_weekend[222:472, 344:398] > 127
    l_lum = wk_lum[222:472, 344:398]
    l_warm = wk_r[222:472, 344:398] - wk_b[222:472, 344:398]
    l_st = ((l_fg & (l_lum < 198) & (l_warm < 15.0)).astype(np.uint8) * 255)
    l_st = cv2.morphologyEx(l_st, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 19)))
    l_st = cv2.morphologyEx(l_st, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    # Smooth strap outline via Gaussian threshold so backpack edges are sleek, never lumpy
    l_st = (cv2.GaussianBlur(l_st, (9, 9), 2.4) > 125).astype(np.uint8) * 255
    l_st = keep_largest_components(l_st, min_area=700, max_keep=1)
    strap_raw[222:472, 344:398] = l_st

    r_mirrored = l_st[:, ::-1]
    r_fg = fg_weekend[222:472, 498:552] > 127
    strap_raw[222:472, 498:552] = np.where(r_fg, r_mirrored, 0).astype(np.uint8)

    strap_rgb = weekend.copy()
    strap_rgb[222:472, 498:552] = weekend[222:472, 344:398][:, ::-1, :]
    masters[("bag", "backpack")] = smooth_and_defringe(strap_rgb, strap_raw, erode_px=0, feather_sigma=0.85, defringe_radius=2)

    # Cleanly inpaint backpack straps OFF the weekend overshirt
    inpaint_mask = cv2.dilate(strap_raw, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
    weekend_clean = cv2.inpaint(
        cv2.cvtColor(weekend, cv2.COLOR_RGB2BGR), inpaint_mask, inpaintRadius=8, flags=cv2.INPAINT_TELEA
    )
    weekend_clean = cv2.cvtColor(weekend_clean, cv2.COLOR_BGR2RGB)

    ov_mask = np.zeros((H, W), dtype=np.uint8)
    roi_ov = (slice(206, 628), slice(272, 624))
    ov_fg = fg_weekend[roi_ov] > 127
    ys_ov = np.arange(206, 628)[:, None]
    xs_ov = np.arange(272, 624)[None, :]
    neck_or_hands_ov = ((ys_ov < 268) & (xs_ov >= 402) & (xs_ov <= 496)) | (ys_ov > 586)
    ov_sub = ((ov_fg & (~(neck_or_hands_ov & wk_skin[roi_ov]))).astype(np.uint8) * 255)
    ov_sub[(ys_ov > 602) & ((xs_ov < 352) | (xs_ov > 544))] = 0
    ov_sub = cv2.morphologyEx(ov_sub, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    ov_sub = keep_largest_components(ov_sub, min_area=5000, max_keep=1)
    ov_sub[neck_or_hands_ov & wk_skin[roi_ov]] = 0
    ov_mask[roi_ov] = ov_sub
    ov_mask, ov_rgb = seal_base_peek(ov_mask, weekend_clean, 225, 355, 290, 606, radius=4, exclude_mask=neck_excl)
    masters[("top", "overshirt")] = smooth_and_defringe(ov_rgb, ov_mask, erode_px=0, feather_sigma=0.75, defringe_radius=3)

    # --- TOP: Structured Blazer (smart) ---
    sm_skin = skin_mask_rgb(smart)
    sm_lum = cv2.cvtColor(smart, cv2.COLOR_RGB2GRAY).astype(np.float32)
    sm_chroma = np.max(smart, axis=2).astype(np.float32) - np.min(smart, axis=2).astype(np.float32)
    sm_warmth = smart[:, :, 0].astype(np.float32) - smart[:, :, 2].astype(np.float32)

    jk_mask = np.zeros((H, W), dtype=np.uint8)
    roi_jk = (slice(206, 646), slice(272, 624))
    jk_fg = fg_smart[roi_jk] > 127
    ys_jk = np.arange(206, 646)[:, None]
    xs_jk = np.arange(272, 624)[None, :]

    # Follow the REAL curved blazer hem naturally (warm off-white jeans have lum > 180 & warmth > 4.5, whereas grey blazer has lum < 178 & warmth < 5)
    is_jeans_below = (ys_jk >= 596) & (xs_jk >= 358) & (xs_jk <= 538) & ((sm_lum[roi_jk] > 182) | ((ys_jk >= 604) & (sm_warmth[roi_jk] > 5.5) & (sm_lum[roi_jk] > 160)))
    is_wrist_zone = (ys_jk >= 584) & ((xs_jk < 350) | (xs_jk > 542))
    is_watch_glare = (ys_jk >= 578) & (xs_jk > 546) & (sm_lum[roi_jk] > 185)
    neck_or_hands_jk = ((ys_jk < 268) & (xs_jk >= 400) & (xs_jk <= 496)) | (ys_jk > 576)

    is_jk = jk_fg & (~(neck_or_hands_jk & sm_skin[roi_jk])) & (~is_jeans_below) & (~is_wrist_zone) & (~is_watch_glare)
    # Keep blazer right side/pocket flap 100% solid where cyclorama arm-gap seed touched inner lapel shadow
    pocket_solid = (ys_jk >= 415) & (ys_jk <= 590) & (xs_jk >= 510) & (xs_jk <= 548) & (sm_lum[roi_jk] < 175) & (sm_chroma[roi_jk] < 16)
    is_jk = is_jk | pocket_solid
    jk_sub = (is_jk.astype(np.uint8) * 255)
    jk_sub = cv2.morphologyEx(jk_sub, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    # Fill any tiny interior pocket holes inside blazer body
    jk_sub = (ndimage.binary_fill_holes(jk_sub > 127).astype(np.uint8) * 255)
    jk_sub[is_jeans_below] = 0
    jk_sub[neck_or_hands_jk & sm_skin[roi_jk]] = 0
    jk_sub = keep_largest_components(jk_sub, min_area=5000, max_keep=1)
    jk_mask[roi_jk] = jk_sub

    jk_mask, jk_rgb = seal_base_peek(jk_mask, smart, 225, 355, 290, 606, radius=4, exclude_mask=neck_excl)
    jacket_rgba = smooth_and_defringe(jk_rgb, jk_mask, erode_px=0, feather_sigma=0.75, defringe_radius=3)
    masters[("top", "jacket")] = jacket_rgba

    # Pure white inner crew-neck tee inside blazer V-opening (including shadowed collar rib at y=230..268!)
    white_tee_mask = np.zeros((H, W), dtype=np.uint8)
    upper_box = (slice(230, 412), slice(412, 482))
    ys_u = np.arange(230, 412)[:, None]
    xs_u = np.arange(412, 482)[None, :]
    in_collar_rib = (ys_u <= 268) & (xs_u >= 418) & (xs_u <= 478)
    wt_upper = (
        (jacket_rgba[upper_box][:, :, 3] > 0)
        & (sm_chroma[upper_box] < 18)
        & ((sm_lum[upper_box] > 200) | (in_collar_rib & (sm_lum[upper_box] > 128)))
    ).astype(np.uint8) * 255
    wt_upper = cv2.morphologyEx(wt_upper, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    wt_upper = keep_largest_components(wt_upper, min_area=500, max_keep=1)
    white_tee_mask[upper_box] = wt_upper

    lower_box = (slice(506, 604), slice(426, 468))
    wt_lower = (
        (jacket_rgba[lower_box][:, :, 3] > 0)
        & (sm_lum[lower_box] > 186)
        & (sm_chroma[lower_box] < 15)
    ).astype(np.uint8) * 255
    wt_lower = cv2.morphologyEx(wt_lower, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    wt_lower = keep_largest_components(wt_lower, min_area=200, max_keep=1)
    white_tee_mask[lower_box] = np.maximum(white_tee_mask[lower_box], wt_lower)
    preserve_masks[("top", "jacket")] = white_tee_mask > 127

    # Anatomical waist-to-hip outer boundary (tapers cleanly at waistband y=515..565, flares naturally at hips y>=595)
    def outside_waist_hip(ys: np.ndarray, xs: np.ndarray) -> np.ndarray:
        t = np.clip((ys.astype(np.float32) - 525.0) / 70.0, 0.0, 1.0)
        left_lim = 359.0 - 11.0 * t   # 359 at waist -> 348 at hips
        right_lim = 537.0 + 11.0 * t  # 537 at waist -> 548 at hips
        return (ys < 720) & ((xs < left_lim) | (xs > right_lim))

    # Shared hand/arm/waist-gap exclusion mask for hip sealing (never cover hands or create waistband wings!)
    base_hands_excl = np.zeros((H, W), dtype=bool)
    ys_all = np.arange(0, H)[:, None]
    xs_all = np.arange(0, W)[None, :]
    base_hands_excl[(ys_all >= 555) & (ys_all <= 720) & ((xs_all < 354) | (xs_all > 542)) & base_skin] = True
    base_hands_excl[outside_waist_hip(ys_all, xs_all)] = True
    base_hands_excl[:, (xs_all[0, :] < 346) | (xs_all[0, :] > 550)] = True

    # --- BOTTOM: Formal Trousers (office) ---
    fp_mask = np.zeros((H, W), dtype=np.uint8)
    roi_fp = (slice(515, 1068), slice(338, 560))
    fp_fg = fg_office[roi_fp] > 127
    ys_fp = np.arange(515, 1068)[:, None]
    xs_fp = np.arange(338, 560)[None, :]
    outside_hips = outside_waist_hip(ys_fp, xs_fp)
    hands_zone_fp = (ys_fp >= 575) & (ys_fp < 718) & ((xs_fp < 362) | (xs_fp > 534))
    is_shirt_sleeve = (ys_fp < 595) & (off_lum[roi_fp] > 192) & (off_chroma[roi_fp] < 16) & ((xs_fp < 362) | (xs_fp > 534))
    is_briefcase_brown = (xs_fp < 364) & (ys_fp > 620) & ((office[roi_fp][:, :, 0].astype(np.float32) - office[roi_fp][:, :, 2].astype(np.float32)) > 16)
    is_fp = fp_fg & (~(hands_zone_fp & off_skin[roi_fp])) & (~outside_hips) & (~is_shirt_sleeve) & (~is_briefcase_brown)
    fp_sub = (is_fp.astype(np.uint8) * 255)
    fp_sub = clean_leg_center_gap(fp_sub, office, 515, 1068, 338, 560)
    fp_sub = cv2.morphologyEx(fp_sub, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    fp_sub = keep_largest_components(fp_sub, min_area=5000, max_keep=1)
    fp_sub[hands_zone_fp & off_skin[roi_fp]] = 0
    fp_mask[roi_fp] = fp_sub
    fp_mask, fp_rgb = seal_base_peek(fp_mask, office, 516, 920, 340, 558, radius=5, exclude_mask=base_hands_excl)
    formal_pants_rgba = smooth_and_defringe(fp_rgb, fp_mask, erode_px=0, feather_sigma=0.75, defringe_radius=3)
    masters[("bottom", "formal-pants")] = formal_pants_rgba

    # --- BOTTOM: Tailored Chinos (weekend) ---
    ch_mask = np.zeros((H, W), dtype=np.uint8)
    roi_ch = (slice(620, 1068), slice(338, 560))
    ch_fg = fg_weekend[roi_ch] > 127
    ys_ch = np.arange(620, 1068)[:, None]
    xs_ch = np.arange(338, 560)[None, :]
    outside_ch = outside_waist_hip(ys_ch, xs_ch)
    hands_zone_ch = (ys_ch < 718) & ((xs_ch < 362) | (xs_ch > 534))
    is_ch = ch_fg & (~(hands_zone_ch & wk_skin[roi_ch])) & (~outside_ch)
    ch_sub = (is_ch.astype(np.uint8) * 255)
    ch_sub = clean_leg_center_gap(ch_sub, weekend, 620, 1068, 338, 560)
    ch_sub = cv2.morphologyEx(ch_sub, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    ch_sub = keep_largest_components(ch_sub, min_area=5000, max_keep=1)
    ch_mask[roi_ch] = ch_sub
    ch_mask, ch_rgb = seal_base_peek(ch_mask, weekend, 620, 940, 340, 558, radius=5, exclude_mask=base_hands_excl)
    chino_raw_rgba = smooth_and_defringe(ch_rgb, ch_mask, erode_px=0, feather_sigma=0.75, defringe_radius=3)
    masters[("bottom", "chino")] = synthesize_waistband_on_bottom(chino_raw_rgba, formal_pants_rgba, real_start_y=624, blend_height=22)

    # --- BOTTOM: Selvedge Jeans (smart) ---
    jn_mask = np.zeros((H, W), dtype=np.uint8)
    roi_jn = (slice(606, 1068), slice(338, 560))
    jn_fg = fg_smart[roi_jn] > 127
    ys_jn = np.arange(606, 1068)[:, None]
    xs_jn = np.arange(338, 560)[None, :]
    outside_jn = outside_waist_hip(ys_jn, xs_jn)
    hands_zone_jn = (ys_jn < 718) & ((xs_jn < 362) | (xs_jn > 534))
    is_blazer_hem = (ys_jn < 646) & (sm_lum[roi_jn] < 182)
    is_jn = jn_fg & (~(hands_zone_jn & sm_skin[roi_jn])) & (~outside_jn) & (~is_blazer_hem)
    jn_sub = (is_jn.astype(np.uint8) * 255)
    jn_sub = clean_leg_center_gap(jn_sub, smart, 606, 1068, 338, 560)
    jn_sub = cv2.morphologyEx(jn_sub, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    jn_sub = keep_largest_components(jn_sub, min_area=5000, max_keep=1)
    jn_mask[roi_jn] = jn_sub
    jn_mask, jn_rgb = seal_base_peek(jn_mask, smart, 636, 940, 340, 558, radius=5, exclude_mask=base_hands_excl)
    jeans_raw_rgba = smooth_and_defringe(jn_rgb, jn_mask, erode_px=0, feather_sigma=0.75, defringe_radius=3)
    masters[("bottom", "jeans")] = synthesize_waistband_on_bottom(jeans_raw_rgba, formal_pants_rgba, real_start_y=638, blend_height=24)

    # --- BOTTOM: Chino Shorts (casual) ---
    sr_mask = np.zeros((H, W), dtype=np.uint8)
    roi_sr = (slice(614, 770), slice(338, 560))
    sr_fg = fg_casual[roi_sr] > 127
    ys_sr = np.arange(614, 770)[:, None]
    xs_sr = np.arange(338, 560)[None, :]
    outside_sr = outside_waist_hip(ys_sr, xs_sr)
    is_sr = sr_fg & (~outside_sr)
    is_sr[(ys_sr > 760) & cas_skin[roi_sr]] = False
    is_sr[(ys_sr < 718) & ((xs_sr < 362) | (xs_sr > 534)) & cas_skin[roi_sr]] = False
    cas_bg = fit_cyclorama_bg(casual)
    cas_dist, cas_chr = bg_distance_lab(casual, cas_bg)
    is_sr[(ys_sr > 705) & (xs_sr >= 434) & (xs_sr <= 462) & (cas_chr[roi_sr] < 13) & (cas_dist[roi_sr] < 22)] = False
    sr_sub = (is_sr.astype(np.uint8) * 255)
    sr_sub = cv2.morphologyEx(sr_sub, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    sr_sub = keep_largest_components(sr_sub, min_area=3000, max_keep=1)
    sr_mask[roi_sr] = sr_sub
    sr_mask, sr_rgb = seal_base_peek(sr_mask, casual, 616, 756, 340, 558, radius=5, exclude_mask=base_hands_excl)
    shorts_raw_rgba = smooth_and_defringe(sr_rgb, sr_mask, erode_px=0, feather_sigma=0.75, defringe_radius=3)
    masters[("bottom", "shorts")] = synthesize_waistband_on_bottom(shorts_raw_rgba, formal_pants_rgba, real_start_y=618, blend_height=20)

    # --- SHOES Helper ---
    def extract_shoes(plate: np.ndarray, fg_plate: np.ndarray, plate_skin: np.ndarray, is_white_sneaker: bool) -> np.ndarray:
        bg_p = fit_cyclorama_bg(plate)
        p_dist, p_chroma = bg_distance_lab(plate, bg_p)
        p_lum = cv2.cvtColor(plate, cv2.COLOR_RGB2GRAY).astype(np.float32)

        roi_s = (slice(1056, 1168), slice(346, 550))
        s_fg = fg_plate[roi_s] > 127
        s_fc = foot_cover[roi_s]
        xs_s = np.arange(346, 550)[None, :]
        center_gap = (xs_s >= 416) & (xs_s <= 480)

        if is_white_sneaker:
            is_floor_sh = (~s_fc) & (p_chroma[roi_s] < 14) & (p_lum[roi_s] < 186)
            is_shoe = (s_fg | (s_fc & (p_lum[roi_s] > 165))) & (~plate_skin[roi_s]) & (~center_gap) & (~is_floor_sh)
        else:
            is_floor_sh = (~s_fc) & (p_chroma[roi_s] < 14) & (p_lum[roi_s] > 118)
            is_shoe = (s_fg | (s_fc & (p_lum[roi_s] < 145))) & (~plate_skin[roi_s]) & (~center_gap) & (~is_floor_sh) & (p_dist[roi_s] > 14)

        sub = (is_shoe.astype(np.uint8) * 255)
        sub = cv2.morphologyEx(sub, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
        sub = cv2.morphologyEx(sub, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
        sub = (ndimage.binary_fill_holes(sub > 127).astype(np.uint8) * 255)
        sub = keep_largest_components(sub, min_area=500, max_keep=2)

        full_mask = np.zeros((H, W), dtype=np.uint8)
        full_mask[roi_s] = sub
        rgba = smooth_and_defringe(plate, full_mask, erode_px=0, feather_sigma=0.7, defringe_radius=3)

        peeking_toes = foot_cover & (rgba[:, :, 3] < 240)
        peeking_toes[:1095, :] = False
        if np.any(peeking_toes):
            opaque_shoe = rgba[:, :, 3] >= 220
            if np.any(opaque_shoe):
                dist_to_shoe, (ny, nx) = ndimage.distance_transform_edt(~opaque_shoe, return_indices=True)
                cover_px = peeking_toes & (dist_to_shoe <= 8.0)
                rgba[cover_px, :3] = rgba[ny[cover_px], nx[cover_px], :3]
                rgba[cover_px, 3] = 255
        return rgba

    sneakers_rgba = extract_shoes(casual, fg_casual, cas_skin, is_white_sneaker=True)
    masters[("shoes", "sneakers")] = sneakers_rgba
    sn_lum = cv2.cvtColor(sneakers_rgba[:, :, :3], cv2.COLOR_RGB2GRAY)
    sn_sole = np.zeros((H, W), dtype=bool)
    sn_sole[1140:1168, 346:550] = (sneakers_rgba[1140:1168, 346:550, 3] > 0) & (sn_lum[1140:1168, 346:550] > 175)
    preserve_masks[("shoes", "sneakers")] = sn_sole

    masters[("shoes", "loafers")] = extract_shoes(office, fg_office, off_skin, is_white_sneaker=False)
    masters[("shoes", "formal-shoes")] = extract_shoes(smart, fg_smart, sm_skin, is_white_sneaker=False)

    # --- WATCHES (solid filled dial + strap, zero skin-pinhole bites!) ---
    def extract_watch(plate: np.ndarray, plate_skin: np.ndarray, y0: int, y1: int, max_lum: float) -> np.ndarray:
        w_mask = np.zeros((H, W), dtype=np.uint8)
        roi_w = (slice(y0, y1), slice(552, 588))
        p_lum = cv2.cvtColor(plate[roi_w], cv2.COLOR_RGB2GRAY).astype(np.float32)
        p_diff = diff_from_base(plate)[roi_w]
        is_w = (p_diff > 20) & (~plate_skin[roi_w]) & (p_lum < max_lum)
        sub = (is_w.astype(np.uint8) * 255)
        # Close + fill interior holes so specular watch dials & links are 100% solid
        sub = cv2.morphologyEx(sub, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
        sub = (ndimage.binary_fill_holes(sub > 127).astype(np.uint8) * 255)
        sub = keep_largest_components(sub, min_area=90, max_keep=1)
        w_mask[roi_w] = sub
        return smooth_and_defringe(plate, w_mask, erode_px=0, feather_sigma=0.6, defringe_radius=1)

    masters[("watch", "metal-watch")] = extract_watch(smart, sm_skin, y0=600, y1=617, max_lum=210)
    masters[("watch", "leather-watch")] = extract_watch(office, off_skin, y0=600, y1=617, max_lum=185)

    # --- BAGS: Briefcase (office) & Canvas Tote (casual) ---
    bf_mask = np.zeros((H, W), dtype=np.uint8)
    roi_bf = (slice(632, 918), slice(250, 366))
    bf_fg = fg_office[roi_bf] > 127
    bf_r = office[roi_bf][:, :, 0].astype(np.float32)
    bf_b = office[roi_bf][:, :, 2].astype(np.float32)
    bf_warm = (bf_r - bf_b) > 18
    bf_lum = off_lum[roi_bf]
    ys_bf = np.arange(632, 918)[:, None]
    xs_bf = np.arange(250, 366)[None, :]
    # Clean finger grip over handle top & reject stray shadow pixels between hand and right thigh (x > 340 above y=714)
    hand_grip = (ys_bf < 712) & (xs_bf > 292) & off_skin[roi_bf]
    right_stray = (ys_bf < 714) & (xs_bf > 340)
    trouser_touch = (xs_bf > 356) & (~bf_warm)
    is_bf = bf_fg & (~hand_grip) & (~right_stray) & (~trouser_touch) & ((bf_warm & (bf_lum < 165)) | (ys_bf >= 715))
    bf_sub = (is_bf.astype(np.uint8) * 255)
    bf_sub = cv2.morphologyEx(bf_sub, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    bf_sub = cv2.morphologyEx(bf_sub, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
    bf_sub = keep_largest_components(bf_sub, min_area=1200, max_keep=1)
    bf_sub[hand_grip] = 0
    bf_mask[roi_bf] = bf_sub
    bf_rgba = smooth_and_defringe(office, bf_mask, erode_px=1, feather_sigma=0.75, defringe_radius=3)
    masters[("bag", "briefcase")] = bf_rgba
    bf_c = np.max(bf_rgba[:, :, :3], axis=2).astype(np.float32) - np.min(bf_rgba[:, :, :3], axis=2).astype(np.float32)
    bf_l = cv2.cvtColor(bf_rgba[:, :, :3], cv2.COLOR_RGB2GRAY)
    preserve_masks[("bag", "briefcase")] = (bf_rgba[:, :, 3] > 0) & (bf_l > 175) & (bf_c < 14)

    tt_mask = np.zeros((H, W), dtype=np.uint8)
    roi_tt = (slice(632, 1008), slice(230, 384))
    tt_fg = fg_casual[roi_tt] > 127
    ys_tt = np.arange(632, 1008)[:, None]
    xs_tt = np.arange(230, 384)[None, :]
    hand_grip_t = (ys_tt < 710) & (xs_tt > 292) & cas_skin[roi_tt]
    leg_touch_t = (xs_tt > 350) & (ys_tt > 700) & cas_skin[roi_tt]
    is_tt = tt_fg & (~hand_grip_t) & (~leg_touch_t)
    tt_sub = (is_tt.astype(np.uint8) * 255)
    tt_sub = cv2.morphologyEx(tt_sub, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    tt_sub = cv2.morphologyEx(tt_sub, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
    tt_sub = keep_largest_components(tt_sub, min_area=1200, max_keep=1)
    tt_sub[hand_grip_t] = 0
    tt_sub[leg_touch_t] = 0
    tt_mask[roi_tt] = tt_sub
    masters[("bag", "tote")] = smooth_and_defringe(casual, tt_mask, erode_px=1, feather_sigma=0.75, defringe_radius=3)

    return masters, preserve_masks


def export_all_webp(masters, preserve_masks):
    print("4/4 Exporting 156 photorealistic WebP assets...")
    save_webp(masters["base_model"], os.path.join(OUT_DIR, "model", "base-model.webp"), quality=92)
    count = 1
    for (area, item_type), colors in GARMENT_COLORS.items():
        master = masters[(area, item_type)]
        pmask = preserve_masks.get((area, item_type))
        c_boost = 1.08 if area in ("top", "bottom") else 1.0
        for cid in colors:
            hex_col = PALETTE[cid]
            recolored = recolor_garment_lab(master, hex_col, preserve_mask=pmask, contrast_boost=c_boost)
            out_path = os.path.join(OUT_DIR, area, item_type, f"{cid}.webp")
            save_webp(recolored, out_path, quality=90)
            count += 1
        print(f"  Exported {area}/{item_type} ({len(colors)} colors)")
    print(f"Done! Total WebP assets exported: {count}")


def render_preview_sheet(masters, preserve_masks, out_dir: str):
    os.makedirs(out_dir, exist_ok=True)
    base = Image.fromarray(masters["base_model"], mode="RGBA")

    def layer(area, item_type, cid):
        rgba = recolor_garment_lab(
            masters[(area, item_type)],
            PALETTE[cid],
            preserve_mask=preserve_masks.get((area, item_type)),
            contrast_boost=1.08 if area in ("top", "bottom") else 1.0,
        )
        return Image.fromarray(rgba, mode="RGBA")

    def comp(bg_rgb, items):
        canvas = Image.new("RGBA", (W, H), (*bg_rgb, 255))
        canvas.alpha_composite(base)
        for im in items:
            canvas.alpha_composite(im)
        return canvas.convert("RGB")

    combos = [
        ("Office (Light)", (236, 232, 225), [
            layer("bottom", "formal-pants", "navy"),
            layer("top", "shirt", "white"),
            layer("shoes", "loafers", "dark-brown"),
            layer("watch", "leather-watch", "dark-brown"),
            layer("bag", "briefcase", "dark-brown"),
        ]),
        ("Daily (Light)", (245, 244, 240), [
            layer("bottom", "chino", "beige"),
            layer("top", "tshirt", "olive"),
            layer("shoes", "sneakers", "white"),
            layer("head", "cap", "black"),
            layer("bag", "tote", "beige"),
        ]),
        ("Sport (Light)", (232, 236, 239), [
            layer("bottom", "shorts", "navy"),
            layer("top", "polo", "cream"),
            layer("shoes", "sneakers", "white"),
            layer("head", "cap", "navy"),
            layer("watch", "metal-watch", "black"),
            layer("bag", "backpack", "black"),
        ]),
        ("Weekend (Light)", (241, 234, 224), [
            layer("bottom", "chino", "cream"),
            layer("top", "overshirt", "olive"),
            layer("shoes", "sneakers", "grey"),
            layer("head", "beanie", "charcoal"),
            layer("watch", "leather-watch", "brown"),
            layer("bag", "backpack", "black"),
        ]),
        ("Special (Dark)", (29, 30, 34), [
            layer("bottom", "jeans", "charcoal"),
            layer("top", "jacket", "navy"),
            layer("shoes", "formal-shoes", "dark-brown"),
            layer("watch", "metal-watch", "silver"),
        ]),
        ("Stress: Shirt+Shorts+Oxfords (Dark)", (29, 30, 34), [
            layer("bottom", "shorts", "beige"),
            layer("top", "shirt", "light-blue"),
            layer("shoes", "formal-shoes", "black"),
            layer("head", "beanie", "burgundy"),
            layer("watch", "metal-watch", "silver"),
            layer("bag", "briefcase", "tan"),
        ]),
    ]

    from PIL import ImageDraw
    grid = Image.new("RGB", (448 * 3, 600 * 2), (24, 24, 24))
    draw = ImageDraw.Draw(grid)
    for idx, (label, bg_rgb, items) in enumerate(combos):
        im = comp(bg_rgb, items)
        if label == "Special (Dark)":
            im.save(os.path.join(out_dir, "v5_special_full.png"))
        elif label == "Stress: Shirt+Shorts+Oxfords (Dark)":
            im.save(os.path.join(out_dir, "v5_stress_full.png"))
        elif label == "Daily (Light)":
            comp((29, 30, 34), items).save(os.path.join(out_dir, "v5_daily_dark.png"))
        im_r = im.resize((448, 600), Image.Resampling.LANCZOS)
        x = (idx % 3) * 448
        y = (idx // 3) * 600
        grid.paste(im_r, (x, y))
        draw.rectangle([x, y, x + 360, y + 26], fill=(18, 18, 18))
        draw.text((x + 8, y + 6), label, fill=(255, 255, 255))

    grid.save(os.path.join(out_dir, "v5_preview_combos.jpg"), quality=92)
    # Also save bare model on dark bg to inspect cutout quality
    comp((29, 30, 34), []).save(os.path.join(out_dir, "v5_base_dark.png"))
    print("Saved V5 visual previews to", out_dir)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--preview", type=str, default=None, help="Directory to save visual preview checks")
    parser.add_argument("--export", action="store_true", help="Export all 156 WebP assets to public/assets")
    args = parser.parse_args()

    masters, preserve_masks = extract_all_masters()
    if args.preview:
        render_preview_sheet(masters, preserve_masks, args.preview)
    if args.export:
        export_all_webp(masters, preserve_masks)

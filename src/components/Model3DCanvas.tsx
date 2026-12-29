import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RotateCw } from 'lucide-react';
import { COLOR_MAP, ITEM_MAP } from '../data/customizerData';
import type { OccasionTheme, OutfitArea, OutfitState, StudioZoomView } from '../types/customizer';
import { STUDIO_THEMES } from './ModelCanvas';

interface Model3DCanvasProps {
  occasion: OccasionTheme;
  outfit: OutfitState;
  zoomView: StudioZoomView;
  onSelectArea: (area: OutfitArea) => void;
}

type GlbManifest = Partial<Record<string, string>>;

const ZOOM_CAMERA_PRESETS: Record<StudioZoomView, { targetY: number; distance: number }> = {
  full: { targetY: 0.9, distance: 3.65 },
  upper: { targetY: 1.32, distance: 1.8 },
  lower: { targetY: 0.48, distance: 1.9 },
};

function getColorHex(colorId: string, fallback = '#2D3748'): string {
  return COLOR_MAP[colorId]?.hex ?? fallback;
}

function makeFabricMaterial(hex: string, category: string): THREE.MeshStandardMaterial {
  const isLeather =
    category === 'loafers' ||
    category === 'formal-shoes' ||
    category === 'briefcase' ||
    category === 'leather-watch';
  const isMetal = category === 'metal-watch';
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    roughness: isMetal ? 0.22 : isLeather ? 0.42 : 0.82,
    metalness: isMetal ? 0.88 : isLeather ? 0.08 : 0.04,
  });
}

function tagArea(obj: THREE.Object3D, area: OutfitArea) {
  obj.traverse((child) => {
    child.userData.outfitArea = area;
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function buildMannequinGroup(): THREE.Group {
  const group = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#D3A07E'),
    roughness: 0.62,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1B1A19'),
    roughness: 0.72,
    metalness: 0.04,
  });
  const briefMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#E2DDD4'),
    roughness: 0.85,
    metalness: 0.02,
  });

  // Head & hair
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 28, 24), skinMat);
  head.scale.set(0.92, 1.12, 0.98);
  head.position.set(0, 1.69, 0);
  group.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.118, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  hair.scale.set(0.94, 1.08, 1.0);
  hair.position.set(0, 1.705, -0.008);
  hair.rotation.x = -0.14;
  group.add(hair);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.11, 20), skinMat);
  neck.position.set(0, 1.54, 0);
  group.add(neck);

  // Torso (upper chest -> waist)
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.155, 0.34, 24), skinMat);
  chest.scale.set(1.05, 1, 0.66);
  chest.position.set(0, 1.32, 0);
  group.add(chest);

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.16, 0.22, 24), briefMat);
  pelvis.scale.set(1.02, 1, 0.68);
  pelvis.position.set(0, 1.04, 0);
  group.add(pelvis);

  // Arms & hands
  for (const side of [-1, 1] as const) {
    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.3, 16), skinMat);
    upperArm.position.set(side * 0.235, 1.31, 0);
    upperArm.rotation.z = side * -0.08;
    group.add(upperArm);

    const foreArm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.032, 0.28, 16), skinMat);
    foreArm.position.set(side * 0.255, 1.04, 0.015);
    foreArm.rotation.z = side * -0.03;
    group.add(foreArm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 14), skinMat);
    hand.scale.set(0.82, 1.35, 0.62);
    hand.position.set(side * 0.26, 0.87, 0.02);
    group.add(hand);

    // Legs (thigh + calf + bare foot)
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.065, 0.44, 18), skinMat);
    thigh.position.set(side * 0.095, 0.74, 0);
    group.add(thigh);

    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.044, 0.44, 18), skinMat);
    calf.position.set(side * 0.095, 0.31, 0);
    group.add(calf);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.055, 0.19), skinMat);
    foot.position.set(side * 0.095, 0.032, 0.045);
    group.add(foot);
  }

  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  return group;
}

function buildProceduralGarment(area: OutfitArea, itemId: string, colorId: string): THREE.Group {
  const group = new THREE.Group();
  const mat = makeFabricMaterial(getColorHex(colorId), itemId);

  if (area === 'head') {
    if (itemId === 'cap') {
      const crown = new THREE.Mesh(
        new THREE.SphereGeometry(0.124, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
        mat,
      );
      crown.scale.set(0.95, 0.98, 1.02);
      crown.position.set(0, 1.725, -0.005);
      group.add(crown);

      const brim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.125, 0.014, 24, 1, false, -Math.PI * 0.36, Math.PI * 0.72),
        mat,
      );
      brim.position.set(0, 1.72, 0.085);
      brim.rotation.x = 0.12;
      group.add(brim);
    } else {
      const beanie = new THREE.Mesh(
        new THREE.SphereGeometry(0.126, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.58),
        mat,
      );
      beanie.scale.set(0.97, 1.1, 1.03);
      beanie.position.set(0, 1.73, -0.005);
      group.add(beanie);

      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.02, 12, 28), mat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.set(0, 1.715, 0);
      group.add(cuff);
    }
  } else if (area === 'top') {
    const isShortSleeve = itemId === 'tshirt' || itemId === 'polo';
    const isJacket = itemId === 'jacket';
    const isOvershirt = itemId === 'overshirt';
    const isCollared = itemId === 'polo' || itemId === 'shirt' || isOvershirt || isJacket;

    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(isJacket ? 0.205 : 0.194, isJacket ? 0.18 : 0.168, 0.48, 24),
      mat,
    );
    torso.scale.set(1.06, 1, 0.69);
    torso.position.set(0, 1.25, 0);
    group.add(torso);

    // Sleeves + rounded shoulder caps
    for (const side of [-1, 1] as const) {
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.064, 16, 14), mat);
      shoulder.scale.set(1.0, 0.9, 0.85);
      shoulder.position.set(side * 0.215, 1.445, 0.004);
      group.add(shoulder);

      const sleeveLen = isShortSleeve ? 0.22 : 0.51;
      const sleeveY = isShortSleeve ? 1.34 : 1.2;
      const sleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.058, isShortSleeve ? 0.054 : 0.044, sleeveLen, 16),
        mat,
      );
      sleeve.position.set(side * 0.24, sleeveY, 0.005);
      sleeve.rotation.z = side * -0.06;
      group.add(sleeve);
    }

    // Collar or Jacket Lapels + inner tee
    if (isCollared) {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.016, 10, 24), mat);
      collar.rotation.x = Math.PI / 2 + 0.15;
      collar.position.set(0, 1.495, 0.008);
      group.add(collar);
    }
    if (isJacket) {
      const innerTeeMat = makeFabricMaterial('#F4F4F1', 'tshirt');
      const innerFront = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.38, 0.04), innerTeeMat);
      innerFront.position.set(0, 1.27, 0.118);
      group.add(innerFront);
    }
  } else if (area === 'bottom') {
    const isShorts = itemId === 'shorts';
    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.168, 0.2, 24), mat);
    waist.scale.set(1.03, 1, 0.7);
    waist.position.set(0, 1.01, 0);
    group.add(waist);

    for (const side of [-1, 1] as const) {
      if (isShorts) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.082, 0.34, 18), mat);
        leg.position.set(side * 0.095, 0.79, 0);
        group.add(leg);
      } else {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.068, 0.86, 18), mat);
        leg.position.set(side * 0.095, 0.52, 0);
        group.add(leg);
      }
    }
  } else if (area === 'shoes') {
    const isSneaker = itemId === 'sneakers';
    const soleMat = makeFabricMaterial(isSneaker ? '#F2F0EB' : '#261D17', 'sole');
    for (const side of [-1, 1] as const) {
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.065, 0.21), mat);
      upper.position.set(side * 0.095, 0.042, 0.048);
      group.add(upper);

      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.022, 0.215), soleMat);
      sole.position.set(side * 0.095, 0.011, 0.048);
      group.add(sole);
    }
  } else if (area === 'watch') {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 10, 20), mat);
    strap.rotation.x = Math.PI / 2;
    strap.position.set(0.258, 0.925, 0.018);
    group.add(strap);

    const dialMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#E5E7EB'),
      roughness: 0.2,
      metalness: 0.85,
    });
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 16), dialMat);
    dial.rotation.z = Math.PI / 2;
    dial.position.set(0.292, 0.925, 0.022);
    group.add(dial);
  } else if (area === 'bag') {
    if (itemId === 'backpack') {
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.13), mat);
      pack.position.set(0, 1.24, -0.175);
      group.add(pack);
      for (const side of [-1, 1] as const) {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.32, 0.02), mat);
        strap.position.set(side * 0.085, 1.32, -0.115);
        group.add(strap);
      }
    } else {
      const isTote = itemId === 'tote';
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(isTote ? 0.09 : 0.08, isTote ? 0.3 : 0.24, isTote ? 0.28 : 0.32),
        mat,
      );
      body.position.set(-0.31, 0.68, 0.03);
      group.add(body);

      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.008, 8, 18, Math.PI), mat);
      handle.rotation.y = Math.PI / 2;
      handle.position.set(-0.29, 0.82, 0.03);
      group.add(handle);
    }
  }

  tagArea(group, area);
  return group;
}

export const Model3DCanvas: React.FC<Model3DCanvasProps> = ({
  occasion,
  outfit,
  zoomView,
  onSelectArea,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const outfitGroupRef = useRef<THREE.Group | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const glbManifestRef = useRef<GlbManifest | null>(null);
  const gltfLoaderRef = useRef<GLTFLoader | null>(null);
  const onSelectAreaRef = useRef(onSelectArea);
  onSelectAreaRef.current = onSelectArea;

  const [autoRotate, setAutoRotate] = useState(false);
  const [webglError, setWebglError] = useState(false);

  const theme = STUDIO_THEMES[occasion];

  // Initialize Three.js Scene + Renderer + OrbitControls
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      34,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      20,
    );
    camera.position.set(0, 1.05, 3.65);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 1.25;
    controls.maxDistance = 5.0;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI * 0.52;
    controls.target.set(0, 0.9, 0);
    controls.update();
    controlsRef.current = controls;

    // Studio 3-point lighting
    const hemi = new THREE.HemisphereLight(0xfffaf2, 0x8a8278, 0.95);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff8ee, 1.65);
    keyLight.position.set(2.2, 3.6, 2.8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 10;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xeef4ff, 0.65);
    fillLight.position.set(-2.4, 2.0, 1.8);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xfff3e0, 0.85);
    rimLight.position.set(0, 2.4, -2.6);
    scene.add(rimLight);

    // Shadow-catching floor + subtle turntable ring
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(1.4, 48),
      new THREE.ShadowMaterial({ opacity: 0.24 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.46, 0.475, 64),
      new THREE.MeshBasicMaterial({
        color: 0x88847c,
        transparent: true,
        opacity: 0.25,
        side: THREE.DoubleSide,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.002;
    scene.add(ring);

    const mannequin = buildMannequinGroup();
    scene.add(mannequin);

    const outfitGroup = new THREE.Group();
    scene.add(outfitGroup);
    outfitGroupRef.current = outfitGroup;

    gltfLoaderRef.current = new GLTFLoader();

    // Optional drop-in GLB manifest check (silent if absent)
    fetch('/models/manifest.json')
      .then((res) => (res.ok ? (res.json() as Promise<GlbManifest>) : null))
      .then((manifest) => {
        if (manifest) glbManifestRef.current = manifest;
      })
      .catch(() => {
        // Procedural 3D garments remain active
      });

    // Click-to-select body zone via raycaster (ignoring drag gestures)
    const raycaster = new THREE.Raycaster();
    const pointerDownPos = { x: 0, y: 0 };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos.x = e.clientX;
      pointerDownPos.y = e.clientY;
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6 || !outfitGroupRef.current) return;
      const rect = renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(outfitGroupRef.current.children, true);
      for (const hit of hits) {
        const area = hit.object.userData.outfitArea as OutfitArea | undefined;
        if (area) {
          onSelectAreaRef.current(area);
          break;
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Sync autoRotate toggle
  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
      controlsRef.current.autoRotateSpeed = 2.2;
    }
  }, [autoRotate]);

  // Sync zoomView (Full / Upper / Lower)
  useEffect(() => {
    const controls = controlsRef.current;
    const camera = cameraRef.current;
    if (!controls || !camera) return;
    const preset = ZOOM_CAMERA_PRESETS[zoomView];
    const dir = camera.position.clone().sub(controls.target).normalize();
    if (dir.lengthSq() < 0.001) dir.set(0, 0.08, 1).normalize();
    controls.target.set(0, preset.targetY, 0);
    camera.position.copy(controls.target).addScaledVector(dir, preset.distance);
    controls.update();
  }, [zoomView]);

  // Rebuild 3D garment meshes whenever outfit changes
  useEffect(() => {
    const group = outfitGroupRef.current;
    if (!group) return;

    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
    }

    const areas: OutfitArea[] = ['bottom', 'top', 'shoes', 'head', 'watch', 'bag'];
    const manifest = glbManifestRef.current;
    const loader = gltfLoaderRef.current;

    for (const area of areas) {
      const sel = outfit[area];
      const item = ITEM_MAP[sel.itemId];
      if (!item || item.isNoneOption) continue;

      const glbPath = manifest?.[`${area}/${sel.itemId}`];
      if (glbPath && loader) {
        loader.load(
          glbPath,
          (gltf) => {
            const model = gltf.scene;
            const mat = makeFabricMaterial(getColorHex(sel.colorId), sel.itemId);
            model.traverse((obj) => {
              if ((obj as THREE.Mesh).isMesh) {
                (obj as THREE.Mesh).material = mat;
              }
            });
            tagArea(model, area);
            group.add(model);
          },
          undefined,
          () => {
            group.add(buildProceduralGarment(area, sel.itemId, sel.colorId));
          },
        );
      } else {
        group.add(buildProceduralGarment(area, sel.itemId, sel.colorId));
      }
    }
  }, [outfit]);

  const setCameraAngle = (azimuthDeg: number) => {
    const controls = controlsRef.current;
    const camera = cameraRef.current;
    if (!controls || !camera) return;
    setAutoRotate(false);
    const preset = ZOOM_CAMERA_PRESETS[zoomView];
    const rad = (azimuthDeg * Math.PI) / 180;
    controls.target.set(0, preset.targetY, 0);
    camera.position.set(
      Math.sin(rad) * preset.distance,
      preset.targetY + 0.14,
      Math.cos(rad) * preset.distance,
    );
    controls.update();
  };

  return (
    <div className="relative w-full h-full flex items-center justify-center select-none overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none transition-all duration-500"
        style={{ background: theme.spotlight }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[25%] pointer-events-none transition-all duration-500"
        style={{ background: theme.floorBg }}
      />

      {!webglError ? (
        <div
          ref={containerRef}
          className="relative w-full h-full cursor-grab active:cursor-grabbing z-10"
          aria-label="Interactive 360 degree 3D outfit viewer"
        />
      ) : (
        <div
          className={`relative z-10 text-center p-6 text-xs ${
            theme.isDark ? 'text-white/75' : 'text-[#57544D]'
          }`}
        >
          <p className="font-semibold">3D WebGL is unavailable on this browser.</p>
          <p className="mt-1">Switch back to 2D Studio mode above to continue styling.</p>
        </div>
      )}

      {/* 360° Angle Quick Controls */}
      <div
        className={`absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 px-2 py-1 rounded-full border backdrop-blur-md text-[10px] font-semibold shadow-xs ${
          theme.isDark
            ? 'bg-black/45 border-white/15 text-white'
            : 'bg-white/80 border-[#141413]/10 text-[#141413]'
        }`}
      >
        <button
          type="button"
          onClick={() => setCameraAngle(0)}
          className="px-2 py-0.5 rounded-full hover:bg-black/10 dark:hover:bg-white/15 transition-colors cursor-pointer"
        >
          Front
        </button>
        <button
          type="button"
          onClick={() => setCameraAngle(90)}
          className="px-2 py-0.5 rounded-full hover:bg-black/10 dark:hover:bg-white/15 transition-colors cursor-pointer"
        >
          Side
        </button>
        <button
          type="button"
          onClick={() => setCameraAngle(180)}
          className="px-2 py-0.5 rounded-full hover:bg-black/10 dark:hover:bg-white/15 transition-colors cursor-pointer"
        >
          Back
        </button>
        <span className="w-px h-3 bg-current opacity-20 mx-0.5" />
        <button
          type="button"
          onClick={() => setAutoRotate((v) => !v)}
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full transition-colors cursor-pointer ${
            autoRotate
              ? theme.isDark
                ? 'bg-white text-[#141413]'
                : 'bg-[#141413] text-white'
              : 'hover:bg-black/10'
          }`}
        >
          <RotateCw className={`w-3 h-3 ${autoRotate ? 'animate-spin' : ''}`} />
          360°
        </button>
      </div>
    </div>
  );
};

export default Model3DCanvas;

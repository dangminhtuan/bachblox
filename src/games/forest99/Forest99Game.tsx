import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Flame, Flashlight, Hammer, Heart, Home, Moon, RotateCcw, Shield, Sun, Trees } from 'lucide-react';
import { animateAvatar, AvatarRig, createBlockyAvatar } from '../../engine/avatar3d';
import { createNameplateSprite, createParticleSystem, createStudTexture } from '../../engine/threeUtils';
import { soundEngine } from '../../audio/soundEngine';
import { useTouchMode } from '../../hooks/useTouchMode';
import { TouchActionButton, VirtualJoystick } from '../../components/TouchControls';
import { AvatarConfig, ForestSaveData, GameComponentProps } from '../../types/platform';

const FOREST_RADIUS = 56;
const DAY_DURATION = 40;
const DUSK_DURATION = 10;
const NIGHT_DURATION = 32;

interface TreeNode {
  mesh: THREE.Group;
  pos: THREE.Vector3;
  hp: number;
  alive: boolean;
  materials: THREE.MeshStandardMaterial[];
  occluded: boolean;
}

interface PickupNode {
  mesh: THREE.Group;
  pos: THREE.Vector3;
  kind: 'berry' | 'scrap';
  alive: boolean;
}

interface SurvivorNode {
  rig: AvatarRig;
  pos: THREE.Vector3;
  rescued: boolean;
  campAngle: number;
}

interface HudState {
  phase: 'intro' | 'playing' | 'gameover' | 'victory';
  night: number;
  dayStage: 'day' | 'dusk' | 'night';
  stageTimer: number;
  hp: number;
  hunger: number;
  battery: number;
  flashlightOn: boolean;
  campfireLevel: number;
  campfireFuel: number;
  wood: number;
  berries: number;
  cookedFood: number;
  scrap: number;
  hasIronAxe: boolean;
  hasSuperFlashlight: boolean;
  hasFence: boolean;
  rescuedCount: number;
  interactPrompt: string | null;
  toastBanner: string | null;
  craftingOpen: boolean;
  deerAlert: boolean;
}

const DEFAULT_RUN: ForestSaveData = {
  night: 1,
  campfireLevel: 1,
  campfireFuel: 75,
  wood: 3,
  berries: 2,
  cookedFood: 1,
  scrap: 0,
  hasIronAxe: false,
  hasSuperFlashlight: false,
  hasFence: false,
  rescuedCount: 0,
};

export const Forest99Game: React.FC<GameComponentProps & { isPaused: boolean }> = ({
  avatar,
  settings,
  forestSave,
  onAddCoins,
  onUpdateStats,
  onSaveForest,
  onExitToHub,
  isPaused,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(isPaused);
  pausedRef.current = isPaused;
  const { showTouchControls, isCompactViewport } = useTouchMode(settings.touchControls);
  const touchInputRef = useRef({ moveX: 0, moveZ: 0, sprint: false });

  const [runSeed, setRunSeed] = useState(0);
  const [startData, setStartData] = useState<ForestSaveData | null>(null);
  const [hud, setHud] = useState<HudState>(() => {
    const base = forestSave && forestSave.night > 1 ? forestSave : DEFAULT_RUN;
    return {
      phase: 'intro',
      night: base.night,
      dayStage: 'day',
      stageTimer: DAY_DURATION,
      hp: 100,
      hunger: 100,
      battery: 100,
      flashlightOn: false,
      campfireLevel: base.campfireLevel,
      campfireFuel: base.campfireFuel,
      wood: base.wood,
      berries: base.berries,
      cookedFood: base.cookedFood,
      scrap: base.scrap,
      hasIronAxe: base.hasIronAxe,
      hasSuperFlashlight: base.hasSuperFlashlight,
      hasFence: base.hasFence,
      rescuedCount: base.rescuedCount,
      interactPrompt: null,
      toastBanner: null,
      craftingOpen: false,
      deerAlert: false,
    };
  });

  // Action bridge from React UI buttons -> active Three.js simulation
  const actionRef = useRef<{
    craft: (recipe: 'axe' | 'flashlight' | 'fence' | 'cook') => void;
    eat: (kind: 'berry' | 'cooked') => void;
    toggleCrafting: () => void;
    interact: () => void;
    toggleFlashlight: () => void;
    jump: () => void;
  }>({
    craft: () => {},
    eat: () => {},
    toggleCrafting: () => {},
    interact: () => {},
    toggleFlashlight: () => {},
    jump: () => {},
  });

  const onAddCoinsRef = useRef(onAddCoins);
  onAddCoinsRef.current = onAddCoins;
  const onUpdateStatsRef = useRef(onUpdateStats);
  onUpdateStatsRef.current = onUpdateStats;
  const onSaveForestRef = useRef(onSaveForest);
  onSaveForestRef.current = onSaveForest;

  const beginRun = useCallback((initial: ForestSaveData) => {
    soundEngine.playFireFeed();
    setStartData({ ...initial });
    setRunSeed((s) => s + 1);
    setHud((h) => ({
      ...h,
      phase: 'playing',
      night: initial.night,
      dayStage: 'day',
      stageTimer: DAY_DURATION,
      hp: 100,
      hunger: 100,
      battery: 100,
      flashlightOn: false,
      campfireLevel: initial.campfireLevel,
      campfireFuel: initial.campfireFuel,
      wood: initial.wood,
      berries: initial.berries,
      cookedFood: initial.cookedFood,
      scrap: initial.scrap,
      hasIronAxe: initial.hasIronAxe,
      hasSuperFlashlight: initial.hasSuperFlashlight,
      hasFence: initial.hasFence,
      rescuedCount: initial.rescuedCount,
      craftingOpen: false,
      toastBanner: `🌲 Ngày ${initial.night}: Chặt cây lấy gỗ nuôi Lửa Trại!`,
    }));
  }, []);

  useEffect(() => {
    if (!startData) return;
    const host = hostRef.current;
    if (!host) return;
    while (host.firstChild) host.removeChild(host.firstChild);

    const isHigh = settings.graphicsQuality === 'high';
    const scene = new THREE.Scene();
    const skyDay = new THREE.Color('#386685');
    const skyDusk = new THREE.Color('#7c3a2d');
    const skyNight = new THREE.Color('#050811');
    scene.background = skyDay.clone();
    const fog = new THREE.FogExp2('#1e3a4c', 0.012);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(
      58,
      (host.clientWidth || 1280) / (host.clientHeight || 720),
      0.1,
      160
    );

    const renderer = new THREE.WebGLRenderer({ antialias: isHigh });
    renderer.setSize(host.clientWidth || window.innerWidth, host.clientHeight || window.innerHeight);
    renderer.setPixelRatio(isHigh ? Math.min(window.devicePixelRatio, 2) : 1);
    renderer.shadowMap.enabled = isHigh;
    host.appendChild(renderer.domElement);

    // Lighting
    const hemi = new THREE.HemisphereLight('#bae6fd', '#1a2e1a', 0.9);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fff7ed', 1.15);
    sun.position.set(22, 35, 16);
    sun.castShadow = isHigh;
    if (isHigh) {
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.left = -45;
      sun.shadow.camera.right = 45;
      sun.shadow.camera.top = 45;
      sun.shadow.camera.bottom = -45;
    }
    scene.add(sun);

    const particles = createParticleSystem(scene);

    // Ground
    const groundTex = createStudTexture('#224729', 36, 36);
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(FOREST_RADIUS + 8, 48),
      new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.95 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Outer Dark Boundary Trees Ring (visual wall)
    const wallMat = new THREE.MeshStandardMaterial({ color: '#0f2618', roughness: 0.95 });
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * Math.PI * 2;
      const wallTree = new THREE.Mesh(new THREE.ConeGeometry(3.4, 13, 6), wallMat);
      wallTree.position.set(Math.cos(a) * (FOREST_RADIUS + 2), 6.5, Math.sin(a) * (FOREST_RADIUS + 2));
      scene.add(wallTree);
    }

    // Central Campfire
    const campGroup = new THREE.Group();
    const logMat = new THREE.MeshStandardMaterial({ color: '#5c3419', roughness: 0.9 });
    for (let i = 0; i < 6; i++) {
      const log = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.28, 0.3), logMat);
      log.position.y = 0.14;
      log.rotation.y = (i / 6) * Math.PI;
      campGroup.add(log);
    }
    const flameOuter = new THREE.Mesh(
      new THREE.ConeGeometry(0.62, 1.55, 6),
      new THREE.MeshBasicMaterial({ color: '#f97316' })
    );
    flameOuter.position.y = 0.85;
    const flameInner = new THREE.Mesh(
      new THREE.ConeGeometry(0.36, 1.05, 6),
      new THREE.MeshBasicMaterial({ color: '#fde047' })
    );
    flameInner.position.y = 0.68;
    campGroup.add(flameOuter, flameInner);

    const campLight = new THREE.PointLight('#fb923c', 26, 28, 1.4);
    campLight.position.set(0, 2.2, 0);
    campGroup.add(campLight);
    scene.add(campGroup);

    const safeRingMat = new THREE.MeshBasicMaterial({
      color: '#f97316',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45,
    });
    const safeRing = new THREE.Mesh(new THREE.RingGeometry(0.96, 1.0, 48), safeRingMat);
    safeRing.rotation.x = -Math.PI / 2;
    safeRing.position.y = 0.03;
    scene.add(safeRing);

    // Crafting Bench
    const benchGroup = new THREE.Group();
    benchGroup.position.set(-4.3, 0, -3.2);
    const benchTop = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.25, 1.1),
      new THREE.MeshStandardMaterial({ color: '#854d0e', roughness: 0.8 })
    );
    benchTop.position.y = 0.85;
    const benchLeg = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.8, 0.8),
      new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.9 })
    );
    benchLeg.position.y = 0.4;
    const benchLabel = createNameplateSprite('🔨 Bàn Chế Tạo [C]', 'rgba(13,17,24,0.82)', '#fde047');
    benchLabel.position.set(0, 2.0, 0);
    benchGroup.add(benchTop, benchLeg, benchLabel);
    scene.add(benchGroup);

    // Wooden Fence Palisade (unlocked via craft)
    const fenceGroup = new THREE.Group();
    const fencePostMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.85 });
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      // Leave 4 clear cardinal gates
      if (Math.abs(Math.sin(a)) < 0.16 || Math.abs(Math.cos(a)) < 0.16) continue;
      const post = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.7, 0.35), fencePostMat);
      post.position.set(Math.cos(a) * 10.6, 0.85, Math.sin(a) * 10.6);
      post.rotation.y = -a + Math.PI / 2;
      fenceGroup.add(post);
    }
    fenceGroup.visible = startData.hasFence;
    scene.add(fenceGroup);

    // Trees (each tree holds its own materials so trees between camera & player can fade cleanly)
    const trees: TreeNode[] = [];
    const baseTrunkMat = new THREE.MeshStandardMaterial({ color: '#6b3e26', roughness: 0.9 });
    const baseLeafMat1 = new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.85 });
    const baseLeafMat2 = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.85 });

    for (let i = 0; i < 36; i++) {
      const r = 14.5 + Math.random() * 37;
      const a = (i / 36) * Math.PI * 2 + Math.random() * 0.25;
      const px = Math.cos(a) * r;
      const pz = Math.sin(a) * r;

      const tTrunkMat = baseTrunkMat.clone();
      const tLeafMat1 = baseLeafMat1.clone();
      const tLeafMat2 = baseLeafMat2.clone();

      const tg = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.6, 0.85), tTrunkMat);
      trunk.position.y = 1.3;
      trunk.castShadow = isHigh;
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.1, 3.2, 6), tLeafMat1);
      c1.position.y = 3.4;
      c1.castShadow = isHigh;
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.55, 2.7, 6), tLeafMat2);
      c2.position.y = 5.1;
      tg.add(trunk, c1, c2);
      tg.position.set(px, 0, pz);
      scene.add(tg);

      trees.push({
        mesh: tg,
        pos: new THREE.Vector3(px, 0, pz),
        hp: 3,
        alive: true,
        materials: [tTrunkMat, tLeafMat1, tLeafMat2],
        occluded: false,
      });
    }
    baseTrunkMat.dispose();
    baseLeafMat1.dispose();
    baseLeafMat2.dispose();

    // Berry Bushes & Scrap Piles
    const pickups: PickupNode[] = [];
    const bushMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.8 });
    const berryMat = new THREE.MeshBasicMaterial({ color: '#ec4899' });
    const scrapMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.7, roughness: 0.35 });

    for (let i = 0; i < 14; i++) {
      const r = 12 + Math.random() * 34;
      const a = Math.random() * Math.PI * 2;
      const px = Math.cos(a) * r;
      const pz = Math.sin(a) * r;
      const bg = new THREE.Group();
      const bush = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.85, 1.25), bushMat);
      bush.position.y = 0.42;
      bg.add(bush);
      for (let b = 0; b < 4; b++) {
        const dot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), berryMat);
        dot.position.set((b % 2 === 0 ? 1 : -1) * 0.45, 0.55 + (b > 1 ? 0.2 : 0), (b < 2 ? 1 : -1) * 0.45);
        bg.add(dot);
      }
      bg.position.set(px, 0, pz);
      scene.add(bg);
      pickups.push({ mesh: bg, pos: new THREE.Vector3(px, 0, pz), kind: 'berry', alive: true });
    }

    for (let i = 0; i < 14; i++) {
      const r = 18 + Math.random() * 33;
      const a = Math.random() * Math.PI * 2;
      const px = Math.cos(a) * r;
      const pz = Math.sin(a) * r;
      const sg = new THREE.Group();
      const gear1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.45, 0.75), scrapMat);
      gear1.position.y = 0.22;
      const gear2 = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.55, 8), scrapMat);
      gear2.position.set(0.2, 0.45, 0);
      gear2.rotation.z = 0.5;
      sg.add(gear1, gear2);
      sg.position.set(px, 0, pz);
      scene.add(sg);
      pickups.push({ mesh: sg, pos: new THREE.Vector3(px, 0, pz), kind: 'scrap', alive: true });
    }

    // 4 Lost Survivors in outer corners
    const survivorSpots: [number, number][] = [
      [34, 34],
      [-35, 32],
      [35, -33],
      [-34, -35],
    ];
    const survivorColors = ['#22c55e', '#a855f7', '#06b6d4', '#f43f5e'];
    const survivors: SurvivorNode[] = survivorSpots.map(([sx, sz], idx) => {
      const cfg: AvatarConfig = {
        name: `Bạn #${idx + 1}`,
        skinColor: '#f6c492',
        shirtColor: survivorColors[idx],
        pantsColor: '#1e293b',
        hat: idx % 2 === 0 ? 'cap' : 'none',
        backAccessory: 'none',
        pet: 'none',
      };
      const alreadyRescued = idx < startData.rescuedCount;
      const campAngle = (idx / 4) * Math.PI * 2 + 0.4;
      const pos = alreadyRescued
        ? new THREE.Vector3(Math.cos(campAngle) * 3.4, 0, Math.sin(campAngle) * 3.4)
        : new THREE.Vector3(sx, 0, sz);
      const rig = createBlockyAvatar(cfg, {
        nameColor: alreadyRescued ? '#86efac' : '#fde047',
      });
      rig.root.position.copy(pos);
      scene.add(rig.root);
      return { rig, pos, rescued: alreadyRescued, campAngle };
    });

    // Player Avatar + Flashlight SpotLight
    const playerRig = createBlockyAvatar(avatar, { showNameplate: false });
    const playerPos = new THREE.Vector3(0, 0, 4.2);
    let playerYaw = 0;
    let playerVy = 0;
    let playerGrounded = true;
    let chopAnimTimer = 0;
    playerRig.root.position.copy(playerPos);
    scene.add(playerRig.root);

    const flashLight = new THREE.SpotLight('#fef08a', 0, 26, Math.PI / 5.5, 0.45, 1.1);
    flashLight.position.set(0, 1.8, 0);
    const flashTarget = new THREE.Object3D();
    scene.add(flashLight, flashTarget);
    flashLight.target = flashTarget;

    // The Deer Monster
    const deerGroup = new THREE.Group();
    const deerMat = new THREE.MeshStandardMaterial({ color: '#2b1b17', roughness: 0.9 });
    const deerBody = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.2, 0.8), deerMat);
    deerBody.position.y = 2.1;
    const deerHead = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.95, 0.95), deerMat);
    deerHead.position.set(0, 3.65, 0.15);
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.35, 0.35), deerMat);
    legL.position.set(-0.34, 0.67, 0);
    const legR = legL.clone();
    legR.position.x = 0.34;
    // Glowing red eyes
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#ff1e1e' });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), eyeMat);
    eyeL.position.set(-0.21, 3.72, 0.64);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.21;
    const deerRedGlow = new THREE.PointLight('#ef4444', 5, 9);
    deerRedGlow.position.set(0, 3.7, 0.9);
    // Antlers
    const antMat = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.8 });
    const buildAntler = (side: -1 | 1) => {
      const ag = new THREE.Group();
      const stem = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, 0.12), antMat);
      stem.position.set(side * 0.45, 4.4, 0);
      stem.rotation.z = -side * 0.45;
      const fork = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.65, 0.1), antMat);
      fork.position.set(side * 0.72, 4.75, 0.15);
      fork.rotation.z = -side * 0.1;
      ag.add(stem, fork);
      return ag;
    };
    deerGroup.add(deerBody, deerHead, legL, legR, eyeL, eyeR, deerRedGlow, buildAntler(-1), buildAntler(1));
    const deerPos = new THREE.Vector3(38, 0, -24);
    deerGroup.position.copy(deerPos);
    deerGroup.visible = false;
    scene.add(deerGroup);

    // Simulation state
    let night = startData.night;
    let dayStage: 'day' | 'dusk' | 'night' = 'day';
    let stageTimer = DAY_DURATION;
    let hp = 100;
    let hunger = 100;
    let battery = 100;
    let flashlightOn = false;
    let campfireLevel = startData.campfireLevel;
    let campfireFuel = startData.campfireFuel;
    let feedsToNextLevel = 4;
    let wood = startData.wood;
    let berries = startData.berries;
    let cookedFood = startData.cookedFood;
    let scrap = startData.scrap;
    let hasIronAxe = startData.hasIronAxe;
    let hasSuperFlashlight = startData.hasSuperFlashlight;
    let hasFence = startData.hasFence;
    let rescuedCount = startData.rescuedCount;
    let deerStunMeter = 0;
    let deerFleeTimer = 0;
    let deerHitCooldown = 0;
    let craftingOpen = false;
    let ended = false;
    let toastBanner: string | null = `🌲 Ngày ${night}: Chặt cây lấy gỗ giữ Lửa Trại!`;
    let toastTimer = 3.2;

    const showToast = (msg: string, dur = 2.8) => {
      toastBanner = msg;
      toastTimer = dur;
    };

    const persistNow = () => {
      onSaveForestRef.current({
        night,
        campfireLevel,
        campfireFuel: Math.round(campfireFuel),
        wood,
        berries,
        cookedFood,
        scrap,
        hasIronAxe,
        hasSuperFlashlight,
        hasFence,
        rescuedCount,
      });
    };

    actionRef.current.craft = (recipe) => {
      if (ended || pausedRef.current) return;
      if (recipe === 'axe') {
        if (hasIronAxe || wood < 6 || scrap < 3) return;
        wood -= 6;
        scrap -= 3;
        hasIronAxe = true;
        soundEngine.playCoin();
        showToast('🪓 Đã chế tạo Rìu Sắt! Chặt cây x2 tốc độ!');
      } else if (recipe === 'flashlight') {
        if (hasSuperFlashlight || wood < 4 || scrap < 4) return;
        wood -= 4;
        scrap -= 4;
        hasSuperFlashlight = true;
        battery = 100;
        soundEngine.playCoin();
        showToast('🔦 Đã chế tạo Đèn Pin Siêu Sáng!');
      } else if (recipe === 'fence') {
        if (hasFence || wood < 8) return;
        wood -= 8;
        hasFence = true;
        fenceGroup.visible = true;
        soundEngine.playFireFeed();
        showToast('🛡️ Đã dựng Hàng Rào Gỗ bảo vệ trại!');
      } else if (recipe === 'cook') {
        if (berries < 2) return;
        berries -= 2;
        cookedFood += 1;
        soundEngine.playFireFeed();
        showToast('🍖 Đã nướng +1 Đồ Ăn Thơm Ngon!');
      }
      persistNow();
    };

    actionRef.current.eat = (kind) => {
      if (ended || pausedRef.current) return;
      if (kind === 'berry' && berries > 0) {
        berries -= 1;
        hunger = Math.min(100, hunger + 18);
        soundEngine.playClick();
        showToast('🍓 Ăn Quả Mọng (+18 No)', 1.5);
      } else if (kind === 'cooked' && cookedFood > 0) {
        cookedFood -= 1;
        hunger = Math.min(100, hunger + 45);
        hp = Math.min(100, hp + 22);
        soundEngine.playFireFeed();
        showToast('🍖 Ăn Đồ Nướng (+45 No, +22 Máu)', 1.7);
      }
    };

    actionRef.current.toggleCrafting = () => {
      if (ended || pausedRef.current) return;
      craftingOpen = !craftingOpen;
    };

    // Camera & Input
    let camYaw = 0;
    let camPointerId: number | null = null;
    let lastMouseX = 0;
    const keys = new Set<string>();

    const handleInteract = () => {
      if (ended || pausedRef.current) return;

      // 1. Feed campfire if close
      if (playerPos.length() < 3.8 && wood > 0) {
        wood -= 1;
        campfireFuel = Math.min(100, campfireFuel + 26);
        feedsToNextLevel -= 1;
        if (feedsToNextLevel <= 0 && campfireLevel < 5) {
          campfireLevel += 1;
          feedsToNextLevel = 4;
          showToast(`🔥 Lửa Trại Lên Cấp ${campfireLevel}! Vòng an toàn mở rộng!`);
        } else {
          showToast('🔥 Đã thêm Gỗ vào Lửa Trại (+26%)', 1.4);
        }
        soundEngine.playFireFeed();
        particles.spawnBurst(new THREE.Vector3(0, 1.1, 0), 0xf97316, 14, 6, 0.55, 2, 0.16);
        return;
      }

      // 2. Rescue lost survivor
      for (const s of survivors) {
        if (!s.rescued && playerPos.distanceTo(s.pos) < 3.4) {
          s.rescued = true;
          rescuedCount += 1;
          s.pos.set(Math.cos(s.campAngle) * 3.4, 0, Math.sin(s.campAngle) * 3.4);
          s.rig.root.position.copy(s.pos);
          soundEngine.playNightSurvived();
          onAddCoinsRef.current(50, 'Giải cứu bạn lạc trong rừng!');
          showToast(`🎉 Đã giải cứu! Tốc độ qua đêm giờ là x${1 + rescuedCount}!`);
          persistNow();
          return;
        }
      }

      // 3. Harvest Berry or Scrap
      for (const p of pickups) {
        if (p.alive && playerPos.distanceTo(p.pos) < 3.0) {
          p.alive = false;
          p.mesh.visible = false;
          if (p.kind === 'berry') {
            berries += 2;
            showToast('🍓 Hái được +2 Quả Mọng!', 1.5);
          } else {
            scrap += 2;
            showToast('⚙️ Nhặt được +2 Sắt Vụn!', 1.5);
          }
          soundEngine.playClick();
          particles.spawnBurst(p.pos.clone().setY(0.6), p.kind === 'berry' ? 0xec4899 : 0x94a3b8, 8, 4, 0.4);
          return;
        }
      }

      // 4. Chop nearest tree
      let nearestTree: TreeNode | null = null;
      let bestDist = 3.5;
      for (const t of trees) {
        if (!t.alive) continue;
        const d = playerPos.distanceTo(t.pos);
        if (d < bestDist) {
          bestDist = d;
          nearestTree = t;
        }
      }
      if (nearestTree) {
        chopAnimTimer = 0.26;
        nearestTree.hp -= hasIronAxe ? 2 : 1;
        soundEngine.playChop();
        particles.spawnBurst(nearestTree.pos.clone().setY(1.4), 0x854d0e, 8, 5, 0.45, 10, 0.14);
        if (nearestTree.hp <= 0) {
          nearestTree.alive = false;
          nearestTree.mesh.visible = false;
          const gained = hasIronAxe ? 4 : 2;
          wood += gained;
          showToast(`🪵 Đã chặt cây! +${gained} Gỗ`, 1.4);
        }
        return;
      }

      // 5. Open Crafting bench if near
      if (playerPos.distanceTo(benchGroup.position) < 3.5) {
        craftingOpen = !craftingOpen;
      }
    };

    actionRef.current.interact = handleInteract;
    actionRef.current.toggleFlashlight = () => {
      if (ended || pausedRef.current) return;
      if (battery > 2) {
        flashlightOn = !flashlightOn;
        soundEngine.playFlashlightClick();
      } else {
        flashlightOn = false;
      }
    };
    actionRef.current.jump = () => {
      if (ended || pausedRef.current || !playerGrounded) return;
      playerVy = 8.2;
      playerGrounded = false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (pausedRef.current) return;
      keys.add(e.code);
      if (e.code === 'Space' && playerGrounded && !ended) {
        e.preventDefault();
        playerVy = 8.2;
        playerGrounded = false;
      }
      if (e.code === 'KeyE') {
        handleInteract();
      }
      if (e.code === 'KeyF' && !ended) {
        actionRef.current.toggleFlashlight();
      }
      if (e.code === 'KeyC' && !ended) {
        craftingOpen = !craftingOpen;
      }
      if (e.code === 'Digit1') {
        actionRef.current.eat('berry');
      }
      if (e.code === 'Digit2') {
        actionRef.current.eat('cooked');
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (camPointerId !== null) return;
      camPointerId = e.pointerId;
      lastMouseX = e.clientX;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerId !== camPointerId || pausedRef.current) return;
      const dx = e.clientX - lastMouseX;
      lastMouseX = e.clientX;
      camYaw -= dx * 0.006 * settings.cameraSensitivity;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerId === camPointerId) {
        camPointerId = null;
      }
    };
    const onResize = () => {
      if (!host) return;
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    let rafId = 0;
    let prev = performance.now();
    let elapsed = 0;
    let lastHudSync = 0;

    const respawnResources = () => {
      trees.forEach((t) => {
        if (!t.alive && Math.random() < 0.7) {
          t.alive = true;
          t.hp = 3;
          t.mesh.visible = true;
        }
      });
      pickups.forEach((p) => {
        if (!p.alive && Math.random() < 0.75) {
          p.alive = true;
          p.mesh.visible = true;
        }
      });
    };

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const rawDt = (now - prev) / 1000;
      prev = now;
      if (pausedRef.current) return;

      const dt = Math.min(rawDt, 0.05);
      elapsed += dt;

      if (toastTimer > 0) {
        toastTimer -= dt;
        if (toastTimer <= 0) toastBanner = null;
      }

      const safeRadius = campfireFuel > 0 ? 6.5 + campfireLevel * 2.2 : 0;

      if (!ended) {
        // Day/Dusk/Night Cycle
        stageTimer -= dt;
        if (stageTimer <= 0) {
          if (dayStage === 'day') {
            dayStage = 'dusk';
            stageTimer = DUSK_DURATION;
            showToast('🌆 Trời sắp tối! Quay về Lửa Trại hoặc bật Đèn Pin [F]!', 3.6);
          } else if (dayStage === 'dusk') {
            dayStage = 'night';
            stageTimer = NIGHT_DURATION;
            deerGroup.visible = true;
            deerFleeTimer = 0;
            deerStunMeter = 0;
            const spawnAngle = Math.random() * Math.PI * 2;
            deerPos.set(Math.cos(spawnAngle) * 32, 0, Math.sin(spawnAngle) * 32);
            soundEngine.playMonsterGrowl();
            showToast('👁️ ĐÊM ĐÃ XUỐNG! Quái Vật Hươu đang rình rập!', 3.6);
          } else {
            // Dawn! Night survived!
            const step = 1 + rescuedCount;
            const prevNight = night;
            night = Math.min(99, night + step);
            const nightsGained = Math.max(1, night - prevNight);
            const bonusCoins = 30 * nightsGained;
            onAddCoinsRef.current(bonusCoins, `Sống sót qua Đêm ${prevNight}!`);
            onUpdateStatsRef.current((st) => ({
              ...st,
              forestBestNight: Math.max(st.forestBestNight, night),
            }));

            if (night >= 99) {
              ended = true;
              soundEngine.playFinish(1);
              onAddCoinsRef.current(500, 'HOÀN THÀNH 99 ĐÊM TRONG RỪNG!');
              onSaveForestRef.current(null);
              setHud((h) => ({ ...h, phase: 'victory', night: 99 }));
            } else {
              dayStage = 'day';
              stageTimer = DAY_DURATION;
              deerGroup.visible = false;
              soundEngine.playNightSurvived();
              respawnResources();
              persistNow();
              showToast(`☀️ ĐÊM ${prevNight} HOÀN THÀNH! Chào ngày ${night} (+${bonusCoins} Xu)`, 3.8);
            }
          }
        }

        // Camera arrow rotation support
        if (keys.has('KeyQ') || keys.has('ArrowLeft')) camYaw += dt * 2.1 * settings.cameraSensitivity;
        if (keys.has('ArrowRight')) camYaw -= dt * 2.1 * settings.cameraSensitivity;

        // Movement relative to camera yaw (Keyboard + Touch Joystick)
        let forwardIn = -touchInputRef.current.moveZ;
        let rightIn = touchInputRef.current.moveX;
        if (keys.has('KeyW') || keys.has('ArrowUp')) forwardIn += 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) forwardIn -= 1;
        if (keys.has('KeyD')) rightIn += 1;
        if (keys.has('KeyA')) rightIn -= 1;

        const moveLen = Math.hypot(forwardIn, rightIn);
        const hasMove = moveLen > 0.08;
        const sprinting =
          (keys.has('ShiftLeft') || keys.has('ShiftRight') || touchInputRef.current.sprint) &&
          hunger > 8 &&
          hasMove;
        const moveSpeed = sprinting ? 11.4 : 7.8;

        let curSpeed = 0;
        if (hasMove) {
          const forwardVec = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw));
          const rightVec = new THREE.Vector3(Math.cos(camYaw), 0, -Math.sin(camYaw));
          const dir = new THREE.Vector3()
            .addScaledVector(forwardVec, forwardIn)
            .addScaledVector(rightVec, rightIn)
            .normalize();
          const throttle = Math.min(1, moveLen);
          playerPos.addScaledVector(dir, moveSpeed * throttle * dt);
          const distFromOrigin = Math.hypot(playerPos.x, playerPos.z);
          if (distFromOrigin > FOREST_RADIUS - 1.5) {
            const scale = (FOREST_RADIUS - 1.5) / distFromOrigin;
            playerPos.x *= scale;
            playerPos.z *= scale;
          }
          const targetYaw = Math.atan2(dir.x, dir.z);
          let diff = targetYaw - playerYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          playerYaw += diff * Math.min(1, dt * 13);
          curSpeed = moveSpeed * throttle;
        }

        if (!playerGrounded) {
          playerVy -= 21 * dt;
          playerPos.y += playerVy * dt;
          if (playerPos.y <= 0) {
            playerPos.y = 0;
            playerVy = 0;
            playerGrounded = true;
          }
        }

        chopAnimTimer = Math.max(0, chopAnimTimer - dt);
        playerRig.root.position.copy(playerPos);
        playerRig.root.rotation.y = playerYaw;
        animateAvatar(playerRig, dt, {
          speed: curSpeed,
          isGrounded: playerGrounded,
          isSprinting: sprinting,
          action: chopAnimTimer > 0 ? 'chop' : 'idle',
          actionProgress: chopAnimTimer > 0 ? 1 - chopAnimTimer / 0.26 : 0,
          time: elapsed,
        });

        // Campfire fuel & Hunger & Battery
        const fuelDrain = dayStage === 'night' ? 1.85 : 0.95;
        campfireFuel = Math.max(0, campfireFuel - fuelDrain * dt);

        hunger = Math.max(0, hunger - (sprinting ? 2.1 : 1.05) * dt);
        if (hunger <= 0) {
          hp = Math.max(0, hp - 3.2 * dt);
        } else if (playerPos.length() < safeRadius && campfireFuel > 0 && hunger > 30) {
          hp = Math.min(100, hp + 2.4 * dt);
        }

        if (flashlightOn) {
          const drainRate = hasSuperFlashlight ? 4.8 : 9.2;
          battery = Math.max(0, battery - drainRate * dt);
          if (battery <= 0) {
            flashlightOn = false;
            showToast('🔋 Hết pin Đèn Pin! Tắt để tự sạc lại.', 2.2);
          }
        } else {
          const rechargeRate = playerPos.length() < safeRadius ? 14 : 6;
          battery = Math.min(100, battery + rechargeRate * dt);
        }

        // Deer Monster AI
        deerHitCooldown = Math.max(0, deerHitCooldown - dt);
        if (dayStage === 'night' || campfireFuel <= 0) {
          deerGroup.visible = true;
          if (deerFleeTimer > 0) {
            deerFleeTimer -= dt;
            const away = new THREE.Vector3().subVectors(deerPos, playerPos).setY(0).normalize();
            deerPos.addScaledVector(away, 13 * dt);
            deerGroup.rotation.y = Math.atan2(away.x, away.z);
          } else {
            const playerSafe = playerPos.length() < safeRadius && campfireFuel > 0;
            const targetPos = playerSafe
              ? new THREE.Vector3(
                  Math.cos(elapsed * 0.45) * (safeRadius + 3.2),
                  0,
                  Math.sin(elapsed * 0.45) * (safeRadius + 3.2)
                )
              : playerPos;

            const toTarget = new THREE.Vector3().subVectors(targetPos, deerPos).setY(0);
            const dLen = toTarget.length();
            if (dLen > 0.2) {
              toTarget.normalize();
              let deerSpd = playerSafe ? 5.6 : 7.0 + Math.min(2.0, night * 0.03);
              if (hasFence && deerPos.length() < 12.2 && deerPos.length() > 9.2) {
                deerSpd *= 0.48;
              }
              const nextPos = deerPos.clone().addScaledVector(toTarget, deerSpd * dt);
              // Safe zone repels deer if campfire lit
              if (campfireFuel > 0 && nextPos.length() < safeRadius + 0.6) {
                nextPos.setLength(safeRadius + 0.6);
              }
              deerPos.copy(nextPos);
              deerGroup.rotation.y = Math.atan2(toTarget.x, toTarget.z);
            }

            // Flashlight stun check
            if (flashlightOn) {
              const toDeer = new THREE.Vector3().subVectors(deerPos, playerPos).setY(0);
              const distToDeer = toDeer.length();
              const lookDir = new THREE.Vector3(Math.sin(playerYaw), 0, Math.cos(playerYaw));
              if (distToDeer < 16.5 && distToDeer > 0.5) {
                const dot = lookDir.dot(toDeer.normalize());
                if (dot > 0.72) {
                  deerStunMeter += (hasSuperFlashlight ? 130 : 80) * dt;
                  particles.spawnBurst(deerPos.clone().setY(3.4), 0xfef08a, 2, 3, 0.25, 0, 0.14);
                  if (deerStunMeter >= 100) {
                    deerStunMeter = 0;
                    deerFleeTimer = 8.0;
                    soundEngine.playMonsterGrowl();
                    showToast('⚡ Quái vật bị Đèn Pin làm chói mắt bỏ chạy!', 2.6);
                  }
                }
              }
            } else {
              deerStunMeter = Math.max(0, deerStunMeter - 25 * dt);
            }

            // Attack player if close
            if (deerPos.distanceTo(playerPos) < 1.95 && deerHitCooldown <= 0) {
              deerHitCooldown = 1.25;
              hp = Math.max(0, hp - 24);
              soundEngine.playMonsterGrowl();
              particles.spawnBurst(playerPos.clone().setY(1.4), 0xef4444, 12, 6, 0.45);
              showToast('🩸 Bị Quái Vật Hươu tấn công! Chạy vào Lửa Trại hoặc bật [F]!', 2.2);
            }
          }

          deerGroup.position.set(deerPos.x, Math.abs(Math.sin(elapsed * 8)) * 0.12, deerPos.z);
        } else {
          deerGroup.visible = false;
        }

        if (hp <= 0 && !ended) {
          ended = true;
          soundEngine.playMonsterGrowl();
          onUpdateStatsRef.current((st) => ({
            ...st,
            gamesPlayed: st.gamesPlayed + 1,
            forestBestNight: Math.max(st.forestBestNight, night),
          }));
          persistNow();
          setHud((h) => ({ ...h, phase: 'gameover', hp: 0 }));
        }
      }

      // Survivors idle animation around camp
      survivors.forEach((s) => {
        if (s.rescued) {
          s.rig.root.lookAt(0, 0, 0);
        }
        animateAvatar(s.rig, dt, { speed: 0, time: elapsed + s.campAngle });
      });

      // Visuals: Sky, Fog, Campfire scale, Flashlight beam
      const targetSky = dayStage === 'day' ? skyDay : dayStage === 'dusk' ? skyDusk : skyNight;
      (scene.background as THREE.Color).lerp(targetSky, dt * 1.4);
      fog.color.copy(scene.background as THREE.Color);
      fog.density = THREE.MathUtils.lerp(
        fog.density,
        dayStage === 'day' ? 0.011 : dayStage === 'dusk' ? 0.022 : 0.042,
        dt * 1.4
      );
      sun.intensity = THREE.MathUtils.lerp(
        sun.intensity,
        dayStage === 'day' ? 1.15 : dayStage === 'dusk' ? 0.55 : 0.14,
        dt * 1.4
      );
      hemi.intensity = THREE.MathUtils.lerp(
        hemi.intensity,
        dayStage === 'day' ? 0.9 : dayStage === 'dusk' ? 0.5 : 0.2,
        dt * 1.4
      );

      const fireScale = campfireFuel > 0 ? 0.45 + (campfireFuel / 100) * 0.85 : 0.01;
      const flicker = 1 + Math.sin(elapsed * 16) * 0.12;
      flameOuter.scale.set(fireScale, fireScale * flicker, fireScale);
      flameInner.scale.set(fireScale, fireScale * (1.15 - flicker * 0.12), fireScale);
      campLight.intensity = campfireFuel > 0 ? (18 + campfireLevel * 5) * flicker : 0;
      campLight.distance = safeRadius * 2.2;
      if (safeRadius > 0) {
        safeRing.visible = true;
        safeRing.scale.setScalar(safeRadius);
      } else {
        safeRing.visible = false;
      }

      // Flashlight orientation
      flashLight.intensity = flashlightOn ? (hasSuperFlashlight ? 65 : 40) : 0;
      flashLight.position.set(playerPos.x, playerPos.y + 1.85, playerPos.z);
      flashTarget.position.set(
        playerPos.x + Math.sin(playerYaw) * 12,
        playerPos.y + 1.2,
        playerPos.z + Math.cos(playerYaw) * 12
      );

      // Camera orbit behind player
      const camDist = 11.5;
      const camX = playerPos.x + Math.sin(camYaw) * camDist;
      const camZ = playerPos.z + Math.cos(camYaw) * camDist;
      camera.position.lerp(new THREE.Vector3(camX, playerPos.y + 6.8, camZ), Math.min(1, dt * 10));
      camera.lookAt(playerPos.x, playerPos.y + 1.7, playerPos.z);

      // Fade trees sitting directly between camera and player so view stays clear
      const segDx = playerPos.x - camera.position.x;
      const segDz = playerPos.z - camera.position.z;
      const segLenSq = segDx * segDx + segDz * segDz;
      for (const t of trees) {
        let shouldFade = false;
        if (t.alive && segLenSq > 0.1) {
          const vx = t.pos.x - camera.position.x;
          const vz = t.pos.z - camera.position.z;
          const proj = (vx * segDx + vz * segDz) / segLenSq;
          if (proj > 0.05 && proj < 0.95) {
            const cx = camera.position.x + segDx * proj;
            const cz = camera.position.z + segDz * proj;
            const perpSq = (t.pos.x - cx) ** 2 + (t.pos.z - cz) ** 2;
            if (perpSq < 2.8 * 2.8) {
              shouldFade = true;
            }
          }
        }
        if (shouldFade !== t.occluded) {
          t.occluded = shouldFade;
          for (const mat of t.materials) {
            mat.transparent = shouldFade;
            mat.opacity = shouldFade ? 0.2 : 1.0;
            mat.depthWrite = !shouldFade;
            mat.needsUpdate = true;
          }
        }
      }

      // Compute nearby prompt
      let prompt: string | null = null;
      if (playerPos.length() < 3.8) {
        prompt = wood > 0 ? '[E] Thêm 1 Gỗ vào Lửa Trại (+26%)' : 'Cần Gỗ để giữ Lửa Trại!';
      } else if (survivors.some((s) => !s.rescued && playerPos.distanceTo(s.pos) < 3.4)) {
        prompt = '[E] Giải cứu người bạn lạc!';
      } else if (pickups.some((p) => p.alive && playerPos.distanceTo(p.pos) < 3.0)) {
        const hit = pickups.find((p) => p.alive && playerPos.distanceTo(p.pos) < 3.0);
        prompt = hit?.kind === 'berry' ? '[E] Hái Quả Mọng' : '[E] Nhặt Sắt Vụn';
      } else if (trees.some((t) => t.alive && playerPos.distanceTo(t.pos) < 3.5)) {
        prompt = '[E] Chặt Cây lấy Gỗ';
      } else if (playerPos.distanceTo(benchGroup.position) < 3.5) {
        prompt = '[C] Mở Bàn Chế Tạo';
      }

      particles.update(dt);
      renderer.render(scene, camera);

      if (elapsed - lastHudSync > 0.08) {
        lastHudSync = elapsed;
        setHud((prevHud) => ({
          ...prevHud,
          night,
          dayStage,
          stageTimer: Math.ceil(stageTimer),
          hp: Math.round(hp),
          hunger: Math.round(hunger),
          battery: Math.round(battery),
          flashlightOn,
          campfireLevel,
          campfireFuel: Math.round(campfireFuel),
          wood,
          berries,
          cookedFood,
          scrap,
          hasIronAxe,
          hasSuperFlashlight,
          hasFence,
          rescuedCount,
          interactPrompt: prompt,
          toastBanner,
          craftingOpen,
          deerAlert: dayStage === 'night' && deerFleeTimer <= 0 && deerPos.distanceTo(playerPos) < 16,
        }));
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      for (const t of trees) {
        for (const m of t.materials) m.dispose();
      }
      particles.dispose();
      groundTex.dispose();
      renderer.dispose();
      while (host.firstChild) host.removeChild(host.firstChild);
    };
  }, [avatar, runSeed, settings.cameraSensitivity, settings.graphicsQuality, startData]);

  const savedPreview = forestSave && forestSave.night > 1 ? forestSave : null;

  const getTouchInteractMeta = (prompt: string | null) => {
    if (!prompt) return { label: 'DÙNG', icon: '✋', active: false };
    if (prompt.includes('Chặt')) return { label: 'CHẶT', icon: '🪵', active: true };
    if (prompt.includes('Lửa')) return { label: 'THÊM GỖ', icon: '🔥', active: true };
    if (prompt.includes('Quả')) return { label: 'HÁI', icon: '🍓', active: true };
    if (prompt.includes('Sắt')) return { label: 'NHẶT', icon: '⚙️', active: true };
    if (prompt.includes('Giải cứu')) return { label: 'CỨU', icon: '🆘', active: true };
    if (prompt.includes('Chế Tạo')) return { label: 'CHẾ TẠO', icon: '🔨', active: true };
    return { label: 'DÙNG', icon: '✋', active: true };
  };
  const interactMeta = getTouchInteractMeta(hud.interactPrompt);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div ref={hostRef} className="ingame-canvas-host" />

      {/* Top-Center Night & Time Indicator */}
      {hud.phase === 'playing' && (
        <div
          style={{
            position: 'absolute',
            top: isCompactViewport ? 54 : 12,
            left: isCompactViewport ? 12 : '50%',
            transform: isCompactViewport ? 'none' : 'translateX(-50%)',
            zIndex: 40,
            display: 'flex',
            alignItems: 'center',
            gap: isCompactViewport ? 7 : 11,
            background: 'rgba(13, 17, 24, 0.85)',
            backdropFilter: 'blur(10px)',
            border: hud.deerAlert
              ? '1px solid rgba(239,68,68,0.85)'
              : '1px solid rgba(255,255,255,0.16)',
            borderRadius: 12,
            padding: isCompactViewport ? '5px 10px' : '7px 14px',
            whiteSpace: 'nowrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 900, fontSize: isCompactViewport ? 12.5 : 14.5 }}>
            {hud.dayStage === 'day' ? (
              <Sun size={16} color="#facc15" />
            ) : hud.dayStage === 'dusk' ? (
              <Sun size={16} color="#f97316" />
            ) : (
              <Moon size={16} color="#93c5fd" />
            )}
            <span>ĐÊM {hud.night}/99</span>
          </div>
          <span style={{ color: 'var(--text-secondary)', fontSize: isCompactViewport ? 11.5 : 12.5, fontWeight: 700 }}>
            {hud.dayStage === 'day' ? 'Ngày' : hud.dayStage === 'dusk' ? 'Chiều' : 'Đêm'} • {hud.stageTimer}s
          </span>
          <span
            style={{
              fontSize: isCompactViewport ? 11 : 11.5,
              fontWeight: 800,
              padding: '2px 7px',
              borderRadius: 99,
              background: 'rgba(249,115,22,0.2)',
              color: '#fdba74',
            }}
          >
            🔥 {hud.campfireLevel} ({hud.campfireFuel}%)
          </span>
          {hud.rescuedCount > 0 && (
            <span style={{ fontSize: 11, fontWeight: 800, color: '#86efac' }}>
              ×{1 + hud.rescuedCount}
            </span>
          )}
        </div>
      )}

      {/* Top-Right Backpack / Resources */}
      {hud.phase === 'playing' && (
        <div
          style={{
            position: 'absolute',
            top: isCompactViewport ? 54 : 12,
            right: 12,
            zIndex: 40,
            display: 'flex',
            gap: 6,
            flexWrap: 'wrap',
            justifyContent: 'flex-end',
            maxWidth: isCompactViewport ? '48vw' : 'none',
          }}
        >
          <div className="hud-pill">🪵 {hud.wood}{isCompactViewport ? '' : ' Gỗ'}</div>
          <div className="hud-pill">⚙️ {hud.scrap}{isCompactViewport ? '' : ' Sắt'}</div>
          <button
            className="hud-pill"
            onClick={() => actionRef.current.eat('berry')}
            title="Ăn Quả Mọng (+18 No)"
          >
            🍓 {hud.berries} {!showTouchControls && <span className="key-cap">1</span>}
          </button>
          <button
            className="hud-pill"
            onClick={() => actionRef.current.eat('cooked')}
            title="Ăn Đồ Nướng (+45 No, +22 Máu)"
          >
            🍖 {hud.cookedFood} {!showTouchControls && <span className="key-cap">2</span>}
          </button>
          <button className="hud-pill" onClick={() => actionRef.current.toggleCrafting()}>
            <Hammer size={14} color="#fde047" /> {isCompactViewport ? '' : 'Chế tạo '}
            {!showTouchControls && <span className="key-cap">C</span>}
          </button>
        </div>
      )}

      {/* Toast Banner */}
      {hud.toastBanner && hud.phase === 'playing' && (
        <div
          style={{
            position: 'absolute',
            top: isCompactViewport ? 98 : 66,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 45,
            background: 'rgba(15, 23, 42, 0.9)',
            border: '1px solid rgba(250, 204, 21, 0.45)',
            borderRadius: 12,
            padding: '8px 14px',
            fontSize: isCompactViewport ? 12 : 13.5,
            fontWeight: 800,
            color: '#fef08a',
            boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
            maxWidth: '90vw',
            textAlign: 'center',
          }}
        >
          {hud.toastBanner}
        </div>
      )}

      {/* Deer Danger Warning */}
      {hud.deerAlert && hud.phase === 'playing' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            boxShadow: 'inset 0 0 85px rgba(239, 68, 68, 0.48)',
            zIndex: 30,
          }}
        />
      )}

      {/* Crafting Drawer */}
      {hud.craftingOpen && hud.phase === 'playing' && (
        <div
          style={{
            position: 'absolute',
            right: 14,
            top: isCompactViewport ? 98 : 64,
            zIndex: 48,
            width: 280,
            background: 'rgba(18, 24, 36, 0.94)',
            backdropFilter: 'blur(12px)',
            border: '1px solid rgba(255,255,255,0.18)',
            borderRadius: 14,
            padding: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: 14 }}>🔨 Bàn Chế Tạo</strong>
            <button
              style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}
              onClick={() => actionRef.current.toggleCrafting()}
            >
              Đóng [C]
            </button>
          </div>

          <button
            className="btn-secondary"
            style={{ justifyContent: 'space-between', width: '100%' }}
            disabled={hud.hasIronAxe || hud.wood < 6 || hud.scrap < 3}
            onClick={() => actionRef.current.craft('axe')}
          >
            <span>🪓 Rìu Sắt (Chặt x2)</span>
            <span style={{ fontSize: 11, color: '#fde047' }}>
              {hud.hasIronAxe ? 'Đã có ✓' : '6🪵 3⚙️'}
            </span>
          </button>

          <button
            className="btn-secondary"
            style={{ justifyContent: 'space-between', width: '100%' }}
            disabled={hud.hasSuperFlashlight || hud.wood < 4 || hud.scrap < 4}
            onClick={() => actionRef.current.craft('flashlight')}
          >
            <span>🔦 Đèn Pin Siêu Sáng</span>
            <span style={{ fontSize: 11, color: '#fde047' }}>
              {hud.hasSuperFlashlight ? 'Đã có ✓' : '4🪵 4⚙️'}
            </span>
          </button>

          <button
            className="btn-secondary"
            style={{ justifyContent: 'space-between', width: '100%' }}
            disabled={hud.hasFence || hud.wood < 8}
            onClick={() => actionRef.current.craft('fence')}
          >
            <span>🛡️ Hàng Rào Gỗ</span>
            <span style={{ fontSize: 11, color: '#fde047' }}>
              {hud.hasFence ? 'Đã dựng ✓' : '8🪵'}
            </span>
          </button>

          <button
            className="btn-secondary"
            style={{ justifyContent: 'space-between', width: '100%' }}
            disabled={hud.berries < 2}
            onClick={() => actionRef.current.craft('cook')}
          >
            <span>🍖 Nướng Đồ Ăn</span>
            <span style={{ fontSize: 11, color: '#fde047' }}>2🍓 → +1🍖</span>
          </button>
        </div>
      )}

      {/* Bottom Survival Bars & Interact Prompt */}
      {hud.phase === 'playing' && (
        <div
          style={{
            position: 'absolute',
            bottom: 14,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 40,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 8,
            width: showTouchControls ? 'min(340px, 46vw)' : 'min(620px, 94vw)',
            pointerEvents: 'none',
          }}
        >
          {hud.interactPrompt && !showTouchControls && (
            <div
              className="animate-pulse-green"
              style={{
                background: 'rgba(0, 176, 111, 0.9)',
                color: '#fff',
                padding: '7px 16px',
                borderRadius: 99,
                fontSize: 13.5,
                fontWeight: 800,
              }}
            >
              {hud.interactPrompt}
            </div>
          )}

          <div
            style={{
              width: '100%',
              background: 'rgba(13, 17, 24, 0.84)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255,255,255,0.14)',
              borderRadius: 14,
              padding: showTouchControls ? '7px 10px' : '9px 14px',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              gap: showTouchControls ? 8 : 12,
            }}
          >
            <div>
              <div style={{ fontSize: 10.5, fontWeight: 700, color: '#fca5a5', display: 'flex', alignItems: 'center', gap: 4, marginBottom: 4 }}>
                <Heart size={11} /> {showTouchControls ? `${hud.hp}%` : `MÁU: ${hud.hp}%`}
              </div>
              <div style={{ height: 7, borderRadius: 99, background: 'rgba(255,255,255,0.12)', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${hud.hp}%`, background: '#ef4444' }} />
              </div>
            </div>

            <div>
              <div style={{ fontSize: 10.5, fontWeight: 700, color: '#fdba74', display: 'flex', alignItems: 'center', gap: 4, marginBottom: 4 }}>
                <Flame size={11} /> {showTouchControls ? `${hud.hunger}%` : `ĐỘ NO: ${hud.hunger}%`}
              </div>
              <div style={{ height: 7, borderRadius: 99, background: 'rgba(255,255,255,0.12)', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${hud.hunger}%`, background: '#f59e0b' }} />
              </div>
            </div>

            <div>
              <div style={{ fontSize: 10.5, fontWeight: 700, color: hud.flashlightOn ? '#fef08a' : '#94a3b8', display: 'flex', alignItems: 'center', gap: 4, marginBottom: 4 }}>
                <Flashlight size={11} /> {showTouchControls ? `${hud.battery}%` : `ĐÈN PIN [F]: ${hud.battery}%`}
              </div>
              <div style={{ height: 7, borderRadius: 99, background: 'rgba(255,255,255,0.12)', overflow: 'hidden' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${hud.battery}%`,
                    background: hud.flashlightOn ? '#facc15' : '#64748b',
                  }}
                />
              </div>
            </div>
          </div>

          {!showTouchControls && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, justifyContent: 'center', fontSize: 11 }}>
              <span className="hud-pill" style={{ padding: '3px 8px' }}>
                <span className="key-cap">WASD</span> Đi
              </span>
              <span className="hud-pill" style={{ padding: '3px 8px' }}>
                <span className="key-cap">Kéo chuột / Q</span> Xoay góc nhìn
              </span>
              <span className="hud-pill" style={{ padding: '3px 8px' }}>
                <span className="key-cap">E</span> Tương tác
              </span>
              <span className="hud-pill" style={{ padding: '3px 8px' }}>
                <span className="key-cap">F</span> Bật/Tắt Đèn Pin
              </span>
              <span className="hud-pill" style={{ padding: '3px 8px' }}>
                <span className="key-cap">C</span> Chế tạo
              </span>
            </div>
          )}
        </div>
      )}

      {/* Touch Controls for Phone & Tablet */}
      {showTouchControls && hud.phase === 'playing' && (
        <>
          <div style={{ position: 'absolute', left: 18, bottom: 22, zIndex: 45 }}>
            <VirtualJoystick
              disabled={isPaused}
              onMove={(x, y, sprint) => {
                touchInputRef.current.moveX = x;
                touchInputRef.current.moveZ = y;
                touchInputRef.current.sprint = sprint;
              }}
            />
          </div>

          <div
            style={{
              position: 'absolute',
              right: 16,
              bottom: 18,
              zIndex: 45,
              display: 'grid',
              gridTemplateColumns: 'auto auto',
              gap: 10,
              alignItems: 'end',
              justifyItems: 'center',
            }}
          >
            <TouchActionButton
              label="NHẢY"
              size="sm"
              color="rgba(59,130,246,0.45)"
              disabled={isPaused}
              onTap={() => actionRef.current.jump()}
            />

            <TouchActionButton
              label={hud.flashlightOn ? 'TẮT ĐÈN' : 'BẬT ĐÈN'}
              sublabel={`${hud.battery}%`}
              icon={<Flashlight size={15} />}
              size="md"
              color={hud.flashlightOn ? 'linear-gradient(135deg, #facc15, #f59e0b)' : 'rgba(250,204,21,0.45)'}
              activeGlow={hud.flashlightOn}
              disabled={isPaused}
              onTap={() => actionRef.current.toggleFlashlight()}
            />

            <div style={{ gridColumn: '1 / -1', justifySelf: 'end' }}>
              <TouchActionButton
                label={`${interactMeta.icon} ${interactMeta.label}`}
                size="lg"
                color={interactMeta.active ? 'rgba(0, 176, 111, 0.85)' : 'rgba(255,255,255,0.18)'}
                activeGlow={interactMeta.active}
                disabled={isPaused}
                onTap={() => actionRef.current.interact()}
              />
            </div>
          </div>
        </>
      )}

      {/* Intro Modal */}
      {hud.phase === 'intro' && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ textAlign: 'center' }}>
            <div style={{ display: 'grid', placeItems: 'center' }}>
              <Trees size={44} color="#22c55e" />
            </div>
            <h2 className="font-display" style={{ fontSize: 24, fontWeight: 900 }}>
              🌲 99 Đêm Trong Rừng
            </h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Ban ngày chặt cây giữ <strong>Lửa Trại</strong>, hái quả, chế tạo rìu &amp; giải cứu bạn bè để tăng tốc qua đêm. Ban đêm bật <strong>Đèn Pin [F]</strong> chiếu thẳng mặt Quái Vật Hươu để làm nó choáng!
            </p>

            {savedPreview ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <button className="btn-play" onClick={() => beginRun(savedPreview)}>
                  ▶ Tiếp tục từ Đêm {savedPreview.night} (Đã lưu)
                </button>
                <button className="btn-secondary" onClick={() => beginRun(DEFAULT_RUN)}>
                  Chơi mới từ Đêm 1
                </button>
              </div>
            ) : (
              <button className="btn-play" onClick={() => beginRun(DEFAULT_RUN)}>
                🌲 Bắt đầu Đêm 1
              </button>
            )}
          </div>
        </div>
      )}

      {/* Game Over / Victory Modal */}
      {(hud.phase === 'gameover' || hud.phase === 'victory') && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ textAlign: 'center' }}>
            <div style={{ display: 'grid', placeItems: 'center' }}>
              {hud.phase === 'victory' ? (
                <Shield size={46} color="#facc15" />
              ) : (
                <Moon size={46} color="#ef4444" />
              )}
            </div>
            <h2 className="font-display" style={{ fontSize: 24, fontWeight: 900 }}>
              {hud.phase === 'victory'
                ? '🏆 CHINH PHỤC 99 ĐÊM TRONG RỪNG!'
                : '💀 BẠN ĐÃ GỤC TRONG RỪNG ĐÊM'}
            </h2>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
              {hud.phase === 'victory'
                ? 'Huyền thoại sinh tồn! Bạn đã nhận +500 B-Coins!'
                : `Bạn đã trụ tới Đêm ${hud.night}. Tiến độ Đêm ${hud.night} đã được lưu để thử lại!`}
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button className="btn-play" onClick={() => beginRun(DEFAULT_RUN)}>
                <RotateCcw size={16} /> Chơi lại Đêm 1
              </button>
              <button className="btn-secondary" onClick={onExitToHub}>
                <Home size={16} /> Về Sảnh
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

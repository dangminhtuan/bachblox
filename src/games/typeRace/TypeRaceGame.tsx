import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Flame, Home, Keyboard, RotateCcw, Trophy, Zap } from 'lucide-react';
import { animateAvatar, AvatarRig, createBlockyAvatar } from '../../engine/avatar3d';
import { createParticleSystem } from '../../engine/threeUtils';
import { soundEngine } from '../../audio/soundEngine';
import { useTouchMode } from '../../hooks/useTouchMode';
import { AvatarConfig, GameComponentProps } from '../../types/platform';

type TypeMode = 'reflex' | 'vi' | 'en';
type BotDifficulty = 'easy' | 'medium' | 'pro';

const TRACK_LEN = 160;
const LANE_X = [-4.5, -1.5, 1.5, 4.5];

const WORD_POOLS: Record<TypeMode, string[]> = {
  reflex: [
    'ASDF', 'JKL', 'QWER', 'UIOP', 'ZXCV', 'BNM', '7410', '8520',
    'FGHJ', 'RTYU', 'VBNM', '1234', '5678', '90QW', 'PLOK', 'MNBV',
    'TYGH', 'CXZA', 'ERDF', 'IOPK', '3690', '2468', '1357', 'HJKL',
  ],
  vi: [
    'SIEU SUT', 'BONG DA', 'LUA TRAI', 'DEN PIN', 'VO DICH', 'TOC DO',
    'BACH BLOX', 'CHAY NHANH', 'QUA MONG', 'RIU SAT', 'THU MON', 'SAN CO',
    'GHI BAN', 'QUAI VAT', 'SINH TON', 'TUYET CHIEU', 'CAN DICH', 'VUOT MAT',
    'PHO HOA', 'NITRO XANH', 'PHAN XA', 'THAN TOC', 'CHINH XAC', 'CHIEN THANG',
  ],
  en: [
    'TURBO', 'STRIKER', 'VICTORY', 'KEYBOARD', 'NITRO BOOST', 'CHAMPION',
    'GOALKEEPER', 'FLASHLIGHT', 'SURVIVAL', 'BLOX WORLD', 'SPEED RUN',
    'HYPER SHOT', 'LIGHTNING', 'POWER UP', 'ROCKET', 'LEGEND', 'PRECISION',
    'RESCUE', 'CAMPFIRE', 'SPRINT', 'FINISH LINE', 'DIAMOND', 'AVATAR',
  ],
};

const BOT_PROFILES: Array<{
  name: string;
  shirtColor: string;
  hat: AvatarConfig['hat'];
  laneIdx: number;
  speedMult: number;
}> = [
  { name: 'TocDoBot', shirtColor: '#ef4444', hat: 'headphones', laneIdx: 0, speedMult: 1.04 },
  { name: 'FifaKing', shirtColor: '#f59e0b', hat: 'crown', laneIdx: 2, speedMult: 0.98 },
  { name: 'RungXanhAI', shirtColor: '#10b981', hat: 'viking', laneIdx: 3, speedMult: 0.92 },
];

const KEYBOARD_ROWS = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
];

function buildRaceTokens(mode: TypeMode): { tokens: string[]; totalChars: number } {
  const pool = [...WORD_POOLS[mode]];
  const tokens: string[] = [];
  let totalChars = 0;
  while (totalChars < 105) {
    const pick = pool[Math.floor(Math.random() * pool.length)];
    // Avoid immediate repeat
    if (tokens.length > 0 && tokens[tokens.length - 1] === pick) continue;
    tokens.push(pick);
    totalChars += pick.length;
  }
  return { tokens, totalChars };
}

interface RacerProgressHud {
  name: string;
  progress: number;
  isPlayer: boolean;
  color: string;
}

export const TypeRaceGame: React.FC<GameComponentProps & { isPaused: boolean }> = ({
  avatar,
  settings,
  stats,
  onAddCoins,
  onUpdateStats,
  onExitToHub,
  onToggleKeyboardHint,
  isPaused,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(isPaused);
  pausedRef.current = isPaused;

  const [mode, setMode] = useState<TypeMode>('vi');
  const [difficulty, setDifficulty] = useState<BotDifficulty>('medium');
  const { showTouchControls, isCompactViewport } = useTouchMode(settings.touchControls);
  const [phase, setPhase] = useState<'setup' | 'countdown' | 'racing' | 'finished'>('setup');
  const [countdownNum, setCountdownNum] = useState(3);
  const [raceSeed, setRaceSeed] = useState(0);

  const [tokens, setTokens] = useState<string[]>(() => buildRaceTokens('vi').tokens);
  const [tokenIdx, setTokenIdx] = useState(0);
  const [charIdx, setCharIdx] = useState(0);
  const [errorFlash, setErrorFlash] = useState(false);

  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [rank, setRank] = useState(1);
  const [rewardCoins, setRewardCoins] = useState(0);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [racersHud, setRacersHud] = useState<RacerProgressHud[]>([]);

  // Shared mutable simulation state accessed by Three.js render loop
  const simRef = useRef({
    playerProgress: 0,
    playerBoostTimer: 0,
    nitroActive: false,
    botProgress: [0, 0, 0],
    botBaseCps: [3.2, 3.0, 2.8],
    finishedOrder: [] as string[],
    phase: 'setup' as 'setup' | 'countdown' | 'racing' | 'finished',
    raceStartMs: 0,
    typedCorrect: 0,
    typedTotal: 0,
    totalTargetChars: 105,
    streak: 0,
    maxStreak: 0,
  });

  const onAddCoinsRef = useRef(onAddCoins);
  onAddCoinsRef.current = onAddCoins;
  const onUpdateStatsRef = useRef(onUpdateStats);
  onUpdateStatsRef.current = onUpdateStats;
  const onToggleKeyboardHintRef = useRef(onToggleKeyboardHint);
  onToggleKeyboardHintRef.current = onToggleKeyboardHint;

  const startRace = useCallback(
    (chosenMode = mode, chosenDiff = difficulty) => {
      const built = buildRaceTokens(chosenMode);
      const baseWpm = chosenDiff === 'easy' ? 24 : chosenDiff === 'medium' ? 45 : 68;
      const baseCps = (baseWpm * 5) / 60;

      simRef.current = {
        playerProgress: 0,
        playerBoostTimer: 0,
        nitroActive: false,
        botProgress: [0, 0, 0],
        botBaseCps: BOT_PROFILES.map((b) => baseCps * b.speedMult),
        finishedOrder: [],
        phase: 'countdown',
        raceStartMs: 0,
        typedCorrect: 0,
        typedTotal: 0,
        totalTargetChars: built.totalChars,
        streak: 0,
        maxStreak: 0,
      };

      setTokens(built.tokens);
      setTokenIdx(0);
      setCharIdx(0);
      setWpm(0);
      setAccuracy(100);
      setStreak(0);
      setMaxStreak(0);
      setRank(1);
      setRewardCoins(0);
      setIsNewRecord(false);
      setCountdownNum(3);
      setPhase('countdown');
      setRaceSeed((s) => s + 1);
      soundEngine.playCountdown(false);
    },
    [difficulty, mode]
  );

  // Countdown timer
  useEffect(() => {
    if (phase !== 'countdown') return;
    if (countdownNum <= 0) {
      simRef.current.phase = 'racing';
      simRef.current.raceStartMs = performance.now();
      setPhase('racing');
      soundEngine.playCountdown(true);
      return;
    }
    const t = window.setTimeout(() => {
      if (pausedRef.current) return;
      const next = countdownNum - 1;
      setCountdownNum(next);
      if (next > 0) soundEngine.playCountdown(false);
    }, 850);
    return () => window.clearTimeout(t);
  }, [countdownNum, phase]);

  // Complete race handler
  const finishRace = useCallback(
    (finalWpm: number, finalAcc: number, bestStreak: number) => {
      if (simRef.current.phase === 'finished') return;
      simRef.current.phase = 'finished';
      if (!simRef.current.finishedOrder.includes('player')) {
        simRef.current.finishedOrder.push('player');
      }
      const finalRank = simRef.current.finishedOrder.indexOf('player') + 1;
      const baseCoins = finalRank === 1 ? 120 : finalRank === 2 ? 80 : finalRank === 3 ? 55 : 35;
      const accBonus = finalAcc >= 95 ? 25 : 0;
      const totalReward = baseCoins + accBonus;

      const beatRecord = finalWpm > stats.typeBestWpm;
      setRank(finalRank);
      setWpm(finalWpm);
      setAccuracy(finalAcc);
      setMaxStreak(bestStreak);
      setRewardCoins(totalReward);
      setIsNewRecord(beatRecord);
      setPhase('finished');

      soundEngine.playFinish(finalRank);
      onAddCoinsRef.current(
        totalReward,
        finalRank === 1 ? 'Vô địch Đua Bàn Phím!' : `Về đích Hạng ${finalRank} Đua Bàn Phím`
      );
      onUpdateStatsRef.current((prev) => ({
        ...prev,
        gamesPlayed: prev.gamesPlayed + 1,
        typeBestWpm: Math.max(prev.typeBestWpm, finalWpm),
        typeWins: prev.typeWins + (finalRank === 1 ? 1 : 0),
      }));
    },
    [stats.typeBestWpm]
  );

  const handleCharInput = useCallback(
    (rawChar: string) => {
      if (pausedRef.current || phase !== 'racing') return;
      const currentWord = tokens[tokenIdx] ?? '';
      const expectedChar = currentWord[charIdx];
      if (!expectedChar) return;

      const sim = simRef.current;
      sim.typedTotal += 1;

      if (rawChar.toUpperCase() === expectedChar.toUpperCase()) {
        sim.typedCorrect += 1;
        sim.streak += 1;
        if (sim.streak > sim.maxStreak) sim.maxStreak = sim.streak;

        const wasNitro = sim.nitroActive;
        sim.nitroActive = sim.streak >= 20;
        if (!wasNitro && sim.nitroActive) {
          soundEngine.playNitro();
        } else {
          soundEngine.playKeyHit(sim.streak);
        }

        const nitroMult = sim.nitroActive ? 1.15 : 1.0;
        sim.playerProgress = Math.min(1, (sim.typedCorrect / sim.totalTargetChars) * nitroMult);
        const isLastToken = tokenIdx === tokens.length - 1;
        const isLastChar = charIdx + 1 >= currentWord.length;

        sim.playerBoostTimer = 0.25;

        const elapsedMin = Math.max(0.03, (performance.now() - sim.raceStartMs) / 60000);
        const curWpm = Math.round(sim.typedCorrect / 5 / elapsedMin);
        const curAcc = Math.round((sim.typedCorrect / Math.max(1, sim.typedTotal)) * 100);

        setWpm(curWpm);
        setAccuracy(curAcc);
        setStreak(sim.streak);
        setMaxStreak(sim.maxStreak);

        if (isLastChar) {
          if (isLastToken) {
            sim.playerProgress = 1;
            finishRace(curWpm, curAcc, sim.maxStreak);
          } else {
            setTokenIdx((t) => t + 1);
            setCharIdx(0);
          }
        } else {
          setCharIdx((c) => c + 1);
        }
      } else {
        sim.streak = 0;
        sim.nitroActive = false;
        soundEngine.playKeyError();
        setStreak(0);
        setErrorFlash(true);
        window.setTimeout(() => setErrorFlash(false), 220);
        const curAcc = Math.round((sim.typedCorrect / Math.max(1, sim.typedTotal)) * 100);
        setAccuracy(curAcc);
      }
    },
    [charIdx, finishRace, phase, tokenIdx, tokens]
  );

  // Keyboard listener for typing, Tab toggle, Enter quick-start
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (pausedRef.current) return;

      if (e.key === 'Tab') {
        e.preventDefault();
        onToggleKeyboardHintRef.current?.();
        soundEngine.playClick();
        return;
      }

      if (phase === 'setup' || phase === 'finished') {
        if (e.key === 'Enter') {
          e.preventDefault();
          startRace();
        }
        return;
      }

      if (phase !== 'racing') return;

      // Ignore non-character control keys
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.key.length !== 1
      ) {
        return;
      }
      if (e.key === ' ') e.preventDefault();
      handleCharInput(e.key);
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleCharInput, phase, startRace]);

  // Three.js 3D Track & Racers Loop
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    while (host.firstChild) host.removeChild(host.firstChild);

    const isHigh = settings.graphicsQuality === 'high';
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#090d1a');
    scene.fog = new THREE.Fog('#090d1a', 45, 135);

    const camera = new THREE.PerspectiveCamera(
      62,
      (host.clientWidth || 1280) / (host.clientHeight || 720),
      0.1,
      200
    );

    const renderer = new THREE.WebGLRenderer({ antialias: isHigh });
    renderer.setSize(host.clientWidth || window.innerWidth, host.clientHeight || window.innerHeight);
    renderer.setPixelRatio(isHigh ? Math.min(window.devicePixelRatio, 2) : 1);
    renderer.shadowMap.enabled = isHigh;
    host.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight('#93c5fd', '#1e1b4b', 1.15);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight('#ffffff', 1.35);
    sun.position.set(14, 28, 12);
    scene.add(sun);

    const particles = createParticleSystem(scene);

    // 4-Lane Track along -Z (from z=+6 to z=-TRACK_LEN-10)
    const trackGeo = new THREE.PlaneGeometry(14, TRACK_LEN + 26);
    const trackMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.75 });
    const track = new THREE.Mesh(trackGeo, trackMat);
    track.rotation.x = -Math.PI / 2;
    track.position.set(0, 0, -TRACK_LEN / 2 - 2);
    scene.add(track);

    // Neon lane dividers
    const divColors = ['#3b82f6', '#06b6d4', '#3b82f6', '#06b6d4', '#3b82f6'];
    const divX = [-6, -3, 0, 3, 6];
    divX.forEach((x, idx) => {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.06, TRACK_LEN + 20),
        new THREE.MeshBasicMaterial({ color: divColors[idx] })
      );
      rail.position.set(x, 0.03, -TRACK_LEN / 2);
      scene.add(rail);
    });

    // Side neon pillars & distance arches every 32m
    const pillarMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5 });
    const glowBlue = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
    for (let z = 0; z >= -TRACK_LEN; z -= 16) {
      for (const side of [-8.2, 8.2]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.8, 3.6, 0.8), pillarMat);
        p.position.set(side, 1.8, z);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.45, 0.95), glowBlue);
        cap.position.set(side, 3.7, z);
        scene.add(p, cap);
      }
      if (z !== 0 && z % 32 === 0 && z > -TRACK_LEN) {
        const arch = new THREE.Mesh(new THREE.BoxGeometry(17.2, 0.45, 0.45), glowBlue);
        arch.position.set(0, 4.4, z);
        scene.add(arch);
      }
    }

    // Finish Gate at z = -TRACK_LEN
    const finishMat = new THREE.MeshBasicMaterial({ color: '#facc15' });
    const gateL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 6, 0.9), finishMat);
    gateL.position.set(-7.2, 3, -TRACK_LEN);
    const gateR = gateL.clone();
    gateR.position.x = 7.2;
    const gateTop = new THREE.Mesh(new THREE.BoxGeometry(15.3, 1.1, 0.9), finishMat);
    gateTop.position.set(0, 5.6, -TRACK_LEN);
    const finishStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(13.5, 1.6),
      new THREE.MeshBasicMaterial({ color: '#fde047' })
    );
    finishStrip.rotation.x = -Math.PI / 2;
    finishStrip.position.set(0, 0.04, -TRACK_LEN);
    scene.add(gateL, gateR, gateTop, finishStrip);

    // Spawn Player + 3 AI Bots
    const playerRig = createBlockyAvatar(avatar, {
      teamRingColor: 0x38bdf8,
      nameColor: '#7dd3fc',
    });
    playerRig.root.position.set(LANE_X[1], 0, 0);
    playerRig.root.rotation.y = Math.PI;
    scene.add(playerRig.root);

    const botRigs: AvatarRig[] = BOT_PROFILES.map((bp) => {
      const rig = createBlockyAvatar(
        {
          name: bp.name,
          skinColor: '#f6c492',
          shirtColor: bp.shirtColor,
          pantsColor: '#1e293b',
          hat: bp.hat,
          backAccessory: 'none',
          pet: 'none',
        },
        { teamRingColor: 0xf43f5e, nameColor: '#fda4af' }
      );
      rig.root.position.set(LANE_X[bp.laneIdx], 0, 0);
      rig.root.rotation.y = Math.PI;
      scene.add(rig.root);
      return rig;
    });

    const onResize = () => {
      if (!host) return;
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let prev = performance.now();
    let elapsed = 0;
    let lastHudSync = 0;
    let visualPlayerZ = 0;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const rawDt = (now - prev) / 1000;
      prev = now;
      if (pausedRef.current) return;

      const dt = Math.min(rawDt, 0.05);
      elapsed += dt;
      const sim = simRef.current;

      if (sim.phase === 'racing') {
        sim.playerBoostTimer = Math.max(0, sim.playerBoostTimer - dt);

        // Advance Bots smoothly with gentle natural wave
        for (let i = 0; i < BOT_PROFILES.length; i++) {
          if (sim.botProgress[i] < 1) {
            const wave = 0.85 + Math.sin(elapsed * 2.1 + i * 2.2) * 0.18;
            const inc = (sim.botBaseCps[i] * wave * dt) / sim.totalTargetChars;
            sim.botProgress[i] = Math.min(1, sim.botProgress[i] + inc);
            if (sim.botProgress[i] >= 1 && !sim.finishedOrder.includes(BOT_PROFILES[i].name)) {
              sim.finishedOrder.push(BOT_PROFILES[i].name);
            }
          }
        }
      }

      // Smooth player Z toward progress target
      const targetPlayerZ = -sim.playerProgress * TRACK_LEN;
      const prevZ = visualPlayerZ;
      visualPlayerZ = THREE.MathUtils.lerp(visualPlayerZ, targetPlayerZ, Math.min(1, dt * 11));
      const playerSpeed = Math.abs(visualPlayerZ - prevZ) / Math.max(dt, 0.001);
      playerRig.root.position.set(LANE_X[1], 0, visualPlayerZ);

      if (sim.phase === 'racing' && sim.nitroActive && Math.random() < 0.55) {
        particles.spawnBurst(
          new THREE.Vector3(LANE_X[1], 0.55, visualPlayerZ + 0.6),
          0x38bdf8,
          2,
          3.5,
          0.32,
          1,
          0.16
        );
      }

      animateAvatar(playerRig, dt, {
        speed: sim.phase === 'finished' ? 0 : Math.max(playerSpeed, sim.playerBoostTimer > 0 ? 11 : 0),
        isSprinting: sim.nitroActive || sim.playerBoostTimer > 0,
        action: sim.phase === 'finished' ? 'cheer' : 'idle',
        time: elapsed,
      });

      botRigs.forEach((rig, i) => {
        const targetZ = -sim.botProgress[i] * TRACK_LEN;
        const curZ = rig.root.position.z;
        const spd = Math.abs(targetZ - curZ) / Math.max(dt, 0.001);
        rig.root.position.set(LANE_X[BOT_PROFILES[i].laneIdx], 0, targetZ);
        animateAvatar(rig, dt, {
          speed: sim.phase === 'racing' && sim.botProgress[i] < 1 ? Math.max(spd, 7.5) : 0,
          isSprinting: true,
          action: sim.botProgress[i] >= 1 ? 'cheer' : 'idle',
          time: elapsed + i,
        });
      });

      // Dynamic Chase Camera + Nitro FOV boost
      const targetFov = sim.nitroActive ? 74 : 62;
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, dt * 6);
      camera.updateProjectionMatrix();

      camera.position.lerp(new THREE.Vector3(0.4, 5.2, visualPlayerZ + 9.2), Math.min(1, dt * 9));
      camera.lookAt(0, 1.6, visualPlayerZ - 12);

      particles.update(dt);
      renderer.render(scene, camera);

      if (elapsed - lastHudSync > 0.09) {
        lastHudSync = elapsed;
        const list: RacerProgressHud[] = [
          { name: avatar.name, progress: sim.playerProgress, isPlayer: true, color: '#38bdf8' },
          ...BOT_PROFILES.map((b, i) => ({
            name: b.name,
            progress: sim.botProgress[i],
            isPlayer: false,
            color: b.shirtColor,
          })),
        ];
        const sorted = [...list].sort((a, b) => b.progress - a.progress);
        setRank(sorted.findIndex((r) => r.isPlayer) + 1);
        setRacersHud(list);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      particles.dispose();
      renderer.dispose();
      while (host.firstChild) host.removeChild(host.firstChild);
    };
  }, [avatar, raceSeed, settings.graphicsQuality]);

  const currentWord = tokens[tokenIdx] ?? '';
  const nextWord = tokens[tokenIdx + 1] ?? '';
  const expectedChar = (currentWord[charIdx] ?? '').toUpperCase();

  const showVirtualKeyboard = useMemo(
    () => showTouchControls || settings.showTypingKeyboardHint,
    [settings.showTypingKeyboardHint, showTouchControls]
  );
  const highlightKey = settings.showTypingKeyboardHint;

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div ref={hostRef} className="ingame-canvas-host" />

      {/* Top-Center Live Race Mini-Map & WPM HUD */}
      {phase !== 'setup' && (
        <div
          style={{
            position: 'absolute',
            top: isCompactViewport ? 52 : 12,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 40,
            width: 'min(640px, 94vw)',
            background: 'rgba(13, 17, 24, 0.85)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255,255,255,0.16)',
            borderRadius: 14,
            padding: isCompactViewport ? '6px 11px' : '8px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13 }}>
            <div style={{ display: 'flex', gap: 12, fontWeight: 800 }}>
              <span style={{ color: '#38bdf8' }}>⚡ {wpm} WPM</span>
              <span style={{ color: '#34d399' }}>🎯 {accuracy}%</span>
              <span style={{ color: streak >= 20 ? '#facc15' : '#fdba74' }}>
                {streak >= 20 ? `🔥 NITRO x3 (${streak})` : `Combo: ${streak}`}
              </span>
            </div>
            <div style={{ fontWeight: 900, color: '#fde047' }}>HẠNG {rank} / 4</div>
          </div>

          {/* 4 Racers Track Progress */}
          <div
            style={{
              position: 'relative',
              height: 18,
              borderRadius: 99,
              background: 'rgba(255,255,255,0.08)',
              overflow: 'hidden',
              padding: '0 8px',
            }}
          >
            {racersHud.map((r) => (
              <div
                key={r.name}
                title={`${r.name}: ${Math.round(r.progress * 100)}%`}
                style={{
                  position: 'absolute',
                  top: r.isPlayer ? 2 : 4,
                  left: `calc(${Math.min(96, r.progress * 96)}% )`,
                  width: r.isPlayer ? 14 : 10,
                  height: r.isPlayer ? 14 : 10,
                  borderRadius: '50%',
                  background: r.color,
                  border: r.isPlayer ? '2px solid #fff' : 'none',
                  transition: 'left 0.1s linear',
                  zIndex: r.isPlayer ? 3 : 1,
                }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Countdown */}
      {phase === 'countdown' && (
        <div
          className="font-display"
          style={{
            position: 'absolute',
            top: '36%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: 50,
            fontSize: 78,
            fontWeight: 900,
            color: '#fde047',
            textShadow: '0 10px 32px rgba(0,0,0,0.65)',
          }}
        >
          {countdownNum > 0 ? countdownNum : 'CHẠY!'}
        </div>
      )}

      {/* Word Prompt Card */}
      {phase === 'racing' && (
        <div
          style={{
            position: 'absolute',
            top: isCompactViewport ? 114 : 96,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 42,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 8,
            width: 'min(620px, 94vw)',
          }}
        >
          <div
            className={errorFlash ? 'animate-shake' : ''}
            style={{
              background: errorFlash ? 'rgba(127, 29, 29, 0.92)' : 'rgba(13, 17, 24, 0.88)',
              backdropFilter: 'blur(12px)',
              border:
                streak >= 20
                  ? '2px solid #facc15'
                  : errorFlash
                  ? '2px solid #ef4444'
                  : '1px solid rgba(56, 189, 248, 0.4)',
              borderRadius: 16,
              padding: isCompactViewport ? '9px 14px' : '13px 24px',
              boxShadow: '0 14px 36px rgba(0,0,0,0.5)',
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              flexWrap: 'wrap',
              justifyContent: 'center',
            }}
          >
            <div style={{ display: 'flex', gap: 3, alignItems: 'center', fontFamily: 'Outfit, monospace' }}>
              {currentWord.split('').map((ch, idx) => {
                const done = idx < charIdx;
                const active = idx === charIdx;
                const label = ch === ' ' ? '␣' : ch;
                return (
                  <span
                    key={`${tokenIdx}-${idx}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      minWidth: ch === ' ' ? (isCompactViewport ? 22 : 26) : isCompactViewport ? 20 : 24,
                      height: isCompactViewport ? 32 : 38,
                      padding: '0 4px',
                      borderRadius: 8,
                      fontSize: isCompactViewport ? 21 : 26,
                      fontWeight: 900,
                      color: done ? '#34d399' : active ? '#111827' : '#f1f5f9',
                      background: active ? '#fde047' : done ? 'rgba(16,185,129,0.16)' : 'transparent',
                      transform: active ? 'scale(1.1)' : 'none',
                    }}
                  >
                    {label}
                  </span>
                );
              })}
            </div>

            {nextWord && (
              <div
                style={{
                  fontSize: isCompactViewport ? 12.5 : 14,
                  fontWeight: 700,
                  color: '#94a3b8',
                  borderLeft: '1px solid rgba(255,255,255,0.14)',
                  paddingLeft: 12,
                }}
              >
                Tiếp: <span style={{ color: '#cbd5e1' }}>{nextWord}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Interactive Virtual Keyboard (Touch Typing on Mobile/Tablet + Key Hint on Desktop) */}
      {phase === 'racing' && (
        <div
          style={{
            position: 'absolute',
            bottom: showTouchControls ? 8 : 12,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 42,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 6,
            maxWidth: '98vw',
          }}
        >
          {showVirtualKeyboard && (
            <div
              style={{
                background: 'rgba(13, 17, 24, 0.88)',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255,255,255,0.16)',
                borderRadius: 14,
                padding: showTouchControls ? '8px 8px' : '8px 12px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: showTouchControls ? 5 : 4,
                touchAction: 'manipulation',
              }}
            >
              {KEYBOARD_ROWS.map((row, rIdx) => (
                <div key={rIdx} style={{ display: 'flex', gap: showTouchControls ? 4 : 4 }}>
                  {row.map((k) => {
                    const isTarget = highlightKey && expectedChar === k;
                    return (
                      <button
                        type="button"
                        key={k}
                        onPointerDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleCharInput(k);
                        }}
                        style={{
                          width: showTouchControls ? 'clamp(26px, 8.6vw, 44px)' : 30,
                          height: showTouchControls ? 'clamp(34px, 6.2vh, 44px)' : 28,
                          borderRadius: showTouchControls ? 8 : 6,
                          display: 'grid',
                          placeItems: 'center',
                          fontSize: showTouchControls ? 14 : 12,
                          fontWeight: 800,
                          background: isTarget ? '#fde047' : 'rgba(255,255,255,0.11)',
                          color: isTarget ? '#111827' : '#e2e8f0',
                          border: isTarget
                            ? '2px solid #ffffff'
                            : '1px solid rgba(255,255,255,0.16)',
                          boxShadow: isTarget ? '0 0 14px rgba(250, 204, 21, 0.85)' : 'none',
                          transform: isTarget ? 'scale(1.08)' : 'none',
                          touchAction: 'manipulation',
                        }}
                      >
                        {k}
                      </button>
                    );
                  })}
                </div>
              ))}
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleCharInput(' ');
                }}
                style={{
                  width: showTouchControls ? 'min(260px, 58vw)' : 170,
                  height: showTouchControls ? 34 : 24,
                  borderRadius: 8,
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: showTouchControls ? 12 : 11,
                  fontWeight: 800,
                  background: highlightKey && expectedChar === ' ' ? '#fde047' : 'rgba(255,255,255,0.11)',
                  color: highlightKey && expectedChar === ' ' ? '#111827' : '#cbd5e1',
                  border:
                    highlightKey && expectedChar === ' '
                      ? '2px solid #fff'
                      : '1px solid rgba(255,255,255,0.16)',
                  boxShadow:
                    highlightKey && expectedChar === ' '
                      ? '0 0 14px rgba(250, 204, 21, 0.85)'
                      : 'none',
                  touchAction: 'manipulation',
                }}
              >
                SPACE
              </button>
            </div>
          )}

          <button
            className="hud-pill"
            style={{ fontSize: 11.5, padding: '4px 10px' }}
            onClick={() => onToggleKeyboardHint?.()}
          >
            <Keyboard size={13} />
            <span>
              {showTouchControls
                ? highlightKey
                  ? 'Tắt gợi ý sáng phím'
                  : 'Bật gợi ý sáng phím'
                : showVirtualKeyboard
                ? 'Ẩn bàn phím gợi ý'
                : 'Hiện bàn phím gợi ý'}
            </span>
            {!showTouchControls && <span className="key-cap">Tab</span>}
          </button>
        </div>
      )}

      {/* Pre-Race Setup Modal */}
      {phase === 'setup' && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Keyboard size={26} color="#38bdf8" />
              <div>
                <h2 className="font-display" style={{ fontSize: 22, fontWeight: 900 }}>
                  ⌨️ Đua Bàn Phím Siêu Tốc
                </h2>
                <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                  Gõ nhanh &amp; chuẩn để bứt tốc 3D! Đạt 20 Combo để bật 🔥 NITRO x3!
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-secondary)' }}>
                Chọn chế độ gõ:
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                <button
                  className={`filter-pill ${mode === 'reflex' ? 'active' : ''}`}
                  style={{ borderRadius: 10, padding: '9px 8px' }}
                  onClick={() => setMode('reflex')}
                >
                  ⚡ Phản Xạ Phím
                </button>
                <button
                  className={`filter-pill ${mode === 'vi' ? 'active' : ''}`}
                  style={{ borderRadius: 10, padding: '9px 8px' }}
                  onClick={() => setMode('vi')}
                >
                  📝 Từ Tiếng Việt
                </button>
                <button
                  className={`filter-pill ${mode === 'en' ? 'active' : ''}`}
                  style={{ borderRadius: 10, padding: '9px 8px' }}
                  onClick={() => setMode('en')}
                >
                  🌍 Từ Tiếng Anh
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-secondary)' }}>
                Độ khó Bot AI:
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                <button
                  className={`filter-pill ${difficulty === 'easy' ? 'active' : ''}`}
                  style={{ borderRadius: 10, padding: '8px' }}
                  onClick={() => setDifficulty('easy')}
                >
                  Dễ (~24 WPM)
                </button>
                <button
                  className={`filter-pill ${difficulty === 'medium' ? 'active' : ''}`}
                  style={{ borderRadius: 10, padding: '8px' }}
                  onClick={() => setDifficulty('medium')}
                >
                  Vừa (~45 WPM)
                </button>
                <button
                  className={`filter-pill ${difficulty === 'pro' ? 'active' : ''}`}
                  style={{ borderRadius: 10, padding: '8px' }}
                  onClick={() => setDifficulty('pro')}
                >
                  Siêu Nhân (~68)
                </button>
              </div>
            </div>

            <button className="btn-play" onClick={() => startRace()}>
              <Zap size={16} />
              {showTouchControls ? 'XUẤT PHÁT NGAY' : 'XUẤT PHÁT NGAY (Enter)'}
            </button>
          </div>
        </div>
      )}

      {/* Finish Podium Modal */}
      {phase === 'finished' && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ textAlign: 'center' }}>
            <div style={{ display: 'grid', placeItems: 'center' }}>
              <Trophy size={44} color={rank === 1 ? '#facc15' : '#38bdf8'} />
            </div>
            <h2 className="font-display" style={{ fontSize: 25, fontWeight: 900 }}>
              {rank === 1 ? '🥇 VỀ NHẤT TUYỆT ĐỐI!' : `🏁 HOÀN THÀNH HẠNG ${rank} / 4!`}
            </h2>

            {isNewRecord && (
              <div
                style={{
                  background: 'rgba(250, 204, 21, 0.16)',
                  border: '1px solid rgba(250, 204, 21, 0.45)',
                  borderRadius: 99,
                  padding: '4px 12px',
                  fontSize: 12.5,
                  fontWeight: 800,
                  color: '#fde047',
                  alignSelf: 'center',
                }}
              >
                🔥 KỶ LỤC TỐC ĐỘ MỚI!
              </div>
            )}

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 8,
                background: 'rgba(255,255,255,0.04)',
                borderRadius: 12,
                padding: 12,
              }}
            >
              <div>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>Tốc độ</div>
                <div className="font-display" style={{ fontSize: 22, fontWeight: 900, color: '#38bdf8' }}>
                  {wpm} WPM
                </div>
              </div>
              <div>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>Chính xác</div>
                <div className="font-display" style={{ fontSize: 22, fontWeight: 900, color: '#34d399' }}>
                  {accuracy}%
                </div>
              </div>
              <div>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>Combo Max</div>
                <div className="font-display" style={{ fontSize: 22, fontWeight: 900, color: '#facc15' }}>
                  <Flame size={16} style={{ display: 'inline', verticalAlign: 'middle' }} /> {maxStreak}
                </div>
              </div>
            </div>

            <div style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
              Thưởng đường đua: <strong style={{ color: '#ffd44d' }}>+{rewardCoins} B-Coins</strong>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button className="btn-play" onClick={() => startRace()}>
                <RotateCcw size={16} /> {showTouchControls ? 'Đua Lại' : 'Đua Lại (Enter)'}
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

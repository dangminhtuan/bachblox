import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Flame, Home, RotateCcw, Trophy } from 'lucide-react';
import { animateAvatar, AvatarRig, createBlockyAvatar } from '../../engine/avatar3d';
import {
  createParticleSystem,
  createPitchTexture,
  createSoccerBallTexture,
} from '../../engine/threeUtils';
import { soundEngine } from '../../audio/soundEngine';
import { useTouchMode } from '../../hooks/useTouchMode';
import { TouchActionButton, VirtualJoystick } from '../../components/TouchControls';
import { AvatarConfig, GameComponentProps } from '../../types/platform';

const HALF_W = 32;
const HALF_D = 20;
const GOAL_HALF_Z = 4.3;
const GOAL_HEIGHT = 3.5;
const GOAL_DEPTH = 2.6;
const BALL_RADIUS = 0.52;
const MATCH_DURATION = 120;

interface SoccerAgent {
  id: string;
  team: 'blue' | 'red';
  role: 'player' | 'outfield' | 'gk';
  rig: AvatarRig;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  vy: number;
  grounded: boolean;
  kickTimer: number;
  dashTimer: number;
  dashCooldown: number;
  stamina: number;
}

interface HudState {
  blueScore: number;
  redScore: number;
  timeLeft: number;
  stamina: number;
  superEnergy: number;
  shotPower: number;
  isChargingShot: boolean;
  dashReady: boolean;
  goalBanner: string | null;
  playerGoals: number;
  phase: 'playing' | 'finished';
  rewardCoins: number;
}

export const SuperFifaGame: React.FC<GameComponentProps & { isPaused: boolean }> = ({
  avatar,
  settings,
  onAddCoins,
  onUpdateStats,
  onExitToHub,
  isPaused,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(isPaused);
  pausedRef.current = isPaused;
  const { showTouchControls, isCompactViewport } = useTouchMode(settings.touchControls);

  const touchInputRef = useRef({ moveX: 0, moveZ: 0, sprint: false });
  const actionRef = useRef({
    startShoot: () => {},
    releaseShoot: () => {},
    pass: () => {},
    tackle: () => {},
    jump: () => {},
    superShot: () => {},
  });

  const [matchSeed, setMatchSeed] = useState(0);
  const [hud, setHud] = useState<HudState>({
    blueScore: 0,
    redScore: 0,
    timeLeft: MATCH_DURATION,
    stamina: 100,
    superEnergy: 35,
    shotPower: 0,
    isChargingShot: false,
    dashReady: true,
    goalBanner: null,
    playerGoals: 0,
    phase: 'playing',
    rewardCoins: 0,
  });

  const onAddCoinsRef = useRef(onAddCoins);
  onAddCoinsRef.current = onAddCoins;
  const onUpdateStatsRef = useRef(onUpdateStats);
  onUpdateStatsRef.current = onUpdateStats;

  const restartMatch = useCallback(() => {
    soundEngine.playWhistle();
    setMatchSeed((s) => s + 1);
    setHud({
      blueScore: 0,
      redScore: 0,
      timeLeft: MATCH_DURATION,
      stamina: 100,
      superEnergy: 35,
      shotPower: 0,
      isChargingShot: false,
      dashReady: true,
      goalBanner: null,
      playerGoals: 0,
      phase: 'playing',
      rewardCoins: 0,
    });
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    while (host.firstChild) host.removeChild(host.firstChild);

    const isHigh = settings.graphicsQuality === 'high';
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0c192c');
    scene.fog = new THREE.Fog('#0c192c', 65, 145);

    const camera = new THREE.PerspectiveCamera(
      54,
      (host.clientWidth || 1280) / (host.clientHeight || 720),
      0.1,
      200
    );

    const renderer = new THREE.WebGLRenderer({ antialias: isHigh });
    renderer.setSize(host.clientWidth || window.innerWidth, host.clientHeight || window.innerHeight);
    renderer.setPixelRatio(isHigh ? Math.min(window.devicePixelRatio, 2) : 1);
    renderer.shadowMap.enabled = isHigh;
    host.appendChild(renderer.domElement);

    // Lighting
    const hemi = new THREE.HemisphereLight('#e0f2fe', '#14532d', 1.15);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fffbeb', 1.45);
    sun.position.set(20, 38, 22);
    sun.castShadow = isHigh;
    if (isHigh) {
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.left = -42;
      sun.shadow.camera.right = 42;
      sun.shadow.camera.top = 30;
      sun.shadow.camera.bottom = -30;
    }
    scene.add(sun);

    const particles = createParticleSystem(scene);

    // Pitch + outer turf
    const outerTurf = new THREE.Mesh(
      new THREE.PlaneGeometry(110, 80),
      new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.95 })
    );
    outerTurf.rotation.x = -Math.PI / 2;
    outerTurf.position.y = -0.02;
    outerTurf.receiveShadow = true;
    scene.add(outerTurf);

    const pitchTex = createPitchTexture();
    const pitch = new THREE.Mesh(
      new THREE.PlaneGeometry(HALF_W * 2, HALF_D * 2),
      new THREE.MeshStandardMaterial({ map: pitchTex, roughness: 0.85 })
    );
    pitch.rotation.x = -Math.PI / 2;
    pitch.receiveShadow = true;
    scene.add(pitch);

    // Goals
    const buildGoal = (xSide: -1 | 1, colorHex: string) => {
      const g = new THREE.Group();
      const postMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3, metalness: 0.3 });
      const netMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        wireframe: true,
      });

      const postGeo = new THREE.CylinderGeometry(0.14, 0.14, GOAL_HEIGHT, 10);
      const p1 = new THREE.Mesh(postGeo, postMat);
      p1.position.set(0, GOAL_HEIGHT / 2, -GOAL_HALF_Z);
      const p2 = p1.clone();
      p2.position.z = GOAL_HALF_Z;

      const crossbar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, GOAL_HALF_Z * 2 + 0.28, 10),
        postMat
      );
      crossbar.rotation.x = Math.PI / 2;
      crossbar.position.set(0, GOAL_HEIGHT, 0);

      const backNet = new THREE.Mesh(
        new THREE.BoxGeometry(GOAL_DEPTH, GOAL_HEIGHT, GOAL_HALF_Z * 2),
        netMat
      );
      backNet.position.set(xSide * (GOAL_DEPTH / 2), GOAL_HEIGHT / 2, 0);

      g.add(p1, p2, crossbar, backNet);
      g.position.x = xSide * HALF_W;
      scene.add(g);
    };
    buildGoal(-1, '#38bdf8');
    buildGoal(1, '#f87171');

    // Stadium walls & bleachers with blocky fans
    const adMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6 });
    const northWall = new THREE.Mesh(new THREE.BoxGeometry(HALF_W * 2 + 12, 1.3, 0.8), adMat);
    northWall.position.set(0, 0.65, -HALF_D - 2.6);
    const southWall = northWall.clone();
    southWall.position.z = HALF_D + 2.6;
    scene.add(northWall, southWall);

    const spectators: THREE.Mesh[] = [];
    const fanColors = ['#3b82f6', '#ef4444', '#facc15', '#10b981', '#a855f7', '#f8fafc'];
    const standMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.8 });
    const northStand = new THREE.Mesh(new THREE.BoxGeometry(66, 3.2, 6), standMat);
    northStand.position.set(0, 1.6, -HALF_D - 7.5);
    const southStand = northStand.clone();
    southStand.position.z = HALF_D + 7.5;
    scene.add(northStand, southStand);

    const fanGeo = new THREE.BoxGeometry(0.75, 1.1, 0.75);
    for (let i = 0; i < 36; i++) {
      const fan = new THREE.Mesh(
        fanGeo,
        new THREE.MeshStandardMaterial({ color: fanColors[i % fanColors.length], roughness: 0.7 })
      );
      const side = i % 2 === 0 ? -1 : 1;
      fan.position.set(-28 + (i % 18) * 3.2, 3.8, side * (HALF_D + 7.2 + (i % 3) * 0.9));
      scene.add(fan);
      spectators.push(fan);
    }

    // Floodlight towers
    const towerPositions = [
      [-34, -23],
      [34, -23],
      [-34, 23],
      [34, 23],
    ];
    for (const [tx, tz] of towerPositions) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.45, 16, 8),
        new THREE.MeshStandardMaterial({ color: '#475569' })
      );
      pole.position.set(tx, 8, tz);
      const lamp = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 1.2, 0.8),
        new THREE.MeshBasicMaterial({ color: '#fef9c3' })
      );
      lamp.position.set(tx, 16, tz);
      lamp.lookAt(0, 0, 0);
      scene.add(pole, lamp);
    }

    // Soccer Ball
    const ballTex = createSoccerBallTexture();
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(BALL_RADIUS, 20, 16),
      new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.4 })
    );
    ball.castShadow = isHigh;
    scene.add(ball);

    const ballShadow = new THREE.Mesh(
      new THREE.CircleGeometry(BALL_RADIUS * 1.05, 18),
      new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.35 })
    );
    ballShadow.rotation.x = -Math.PI / 2;
    ballShadow.position.y = 0.02;
    scene.add(ballShadow);

    const ballPos = new THREE.Vector3(0, BALL_RADIUS, 0);
    const ballVel = new THREE.Vector3(0, 0, 0);
    let superBallActive = false;
    let lastTouchTeam: 'blue' | 'red' = 'blue';
    let lastTouchId = 'blue-player';

    // Aim arrow under player
    const aimArrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.7, 4),
      new THREE.MeshBasicMaterial({ color: '#fde047' })
    );
    aimArrow.rotation.x = Math.PI / 2;
    scene.add(aimArrow);

    // Spawn 6 agents (3v3)
    const makeBotConfig = (name: string, shirtColor: string, hat: AvatarConfig['hat']): AvatarConfig => ({
      name,
      skinColor: '#f6c492',
      shirtColor,
      pantsColor: '#1e293b',
      hat,
      backAccessory: 'none',
      pet: 'none',
    });

    const agentDefs: Array<{
      id: string;
      team: 'blue' | 'red';
      role: 'player' | 'outfield' | 'gk';
      spawn: [number, number];
      rig: AvatarRig;
    }> = [
      {
        id: 'blue-player',
        team: 'blue',
        role: 'player',
        spawn: [-7, 0],
        rig: createBlockyAvatar(avatar, {
          teamRingColor: 0x38bdf8,
          nameColor: '#7dd3fc',
        }),
      },
      {
        id: 'blue-ai',
        team: 'blue',
        role: 'outfield',
        spawn: [-14, -7],
        rig: createBlockyAvatar(makeBotConfig('MinhBlox', '#2563eb', 'cap'), {
          teamRingColor: 0x2563eb,
          nameColor: '#93c5fd',
        }),
      },
      {
        id: 'blue-gk',
        team: 'blue',
        role: 'gk',
        spawn: [-HALF_W + 2.2, 0],
        rig: createBlockyAvatar(makeBotConfig('GK Hùng', '#0284c7', 'headphones'), {
          teamRingColor: 0x0ea5e9,
          nameColor: '#bae6fd',
        }),
      },
      {
        id: 'red-1',
        team: 'red',
        role: 'outfield',
        spawn: [7, 1.5],
        rig: createBlockyAvatar(makeBotConfig('SátThủĐỏ', '#dc2626', 'viking'), {
          teamRingColor: 0xef4444,
          nameColor: '#fca5a5',
        }),
      },
      {
        id: 'red-2',
        team: 'red',
        role: 'outfield',
        spawn: [15, -6],
        rig: createBlockyAvatar(makeBotConfig('TitanAI', '#dc2626', 'none'), {
          teamRingColor: 0xef4444,
          nameColor: '#fca5a5',
        }),
      },
      {
        id: 'red-gk',
        team: 'red',
        role: 'gk',
        spawn: [HALF_W - 2.2, 0],
        rig: createBlockyAvatar(makeBotConfig('GK Rồng', '#ea580c', 'crown'), {
          teamRingColor: 0xf97316,
          nameColor: '#fed7aa',
        }),
      },
    ];

    const agents: SoccerAgent[] = agentDefs.map((d) => {
      scene.add(d.rig.root);
      const yaw = d.team === 'blue' ? Math.PI / 2 : -Math.PI / 2;
      d.rig.root.position.set(d.spawn[0], 0, d.spawn[1]);
      d.rig.root.rotation.y = yaw;
      return {
        id: d.id,
        team: d.team,
        role: d.role,
        rig: d.rig,
        pos: new THREE.Vector3(d.spawn[0], 0, d.spawn[1]),
        vel: new THREE.Vector3(),
        yaw,
        vy: 0,
        grounded: true,
        kickTimer: 0,
        dashTimer: 0,
        dashCooldown: 0,
        stamina: 100,
      };
    });

    const resetPositions = () => {
      ballPos.set(0, BALL_RADIUS + 0.2, 0);
      ballVel.set(0, 0, 0);
      superBallActive = false;
      agents.forEach((a, idx) => {
        const sp = agentDefs[idx].spawn;
        a.pos.set(sp[0], 0, sp[1]);
        a.vel.set(0, 0, 0);
        a.vy = 0;
        a.grounded = true;
        a.yaw = a.team === 'blue' ? Math.PI / 2 : -Math.PI / 2;
      });
    };

    // Input tracking
    const keys = new Set<string>();
    let chargingShot = false;
    let shotPower = 0;
    let blueScore = 0;
    let redScore = 0;
    let playerGoals = 0;
    let timeLeft = MATCH_DURATION;
    let superEnergy = 35;
    let goalWaitTimer = 0;
    let finished = false;
    let zoomOffset = 0;
    let lastHudSync = 0;

    const player = agents[0];
    const teammate = agents[1];

    const performKick = (agent: SoccerAgent, dir: THREE.Vector3, power: number, loft: number, isSuper = false) => {
      ballVel.x = dir.x * power;
      ballVel.z = dir.z * power;
      ballVel.y = loft;
      agent.kickTimer = 0.28;
      lastTouchTeam = agent.team;
      lastTouchId = agent.id;
      superBallActive = isSuper;

      if (isSuper) {
        soundEngine.playSuperShot();
        particles.spawnBurst(ballPos, 0xf97316, 24, 10, 0.75, 4, 0.22);
      } else {
        soundEngine.playKick(Math.min(1, power / 30));
        particles.spawnBurst(ballPos, 0xf8fafc, 7, 5, 0.35, 10, 0.12);
      }
    };

    const tryPlayerShoot = (powerFrac: number) => {
      const dist = player.pos.distanceTo(ballPos);
      if (dist > 3.2) return;
      const forward = new THREE.Vector3(Math.sin(player.yaw), 0, Math.cos(player.yaw));
      const toGoal = new THREE.Vector3(HALF_W - ballPos.x, 0, -ballPos.z * 0.65).normalize();
      const dir = forward.clone().lerp(toGoal, 0.45).normalize();
      const speed = 18 + powerFrac * 18;
      const loft = 2.8 + powerFrac * 5.2;
      performKick(player, dir, speed, loft, false);
      superEnergy = Math.min(100, superEnergy + 12);
    };

    const tryPlayerPass = () => {
      const dist = player.pos.distanceTo(ballPos);
      if (dist > 3.2) return;
      const dir = new THREE.Vector3().subVectors(teammate.pos, ballPos);
      dir.y = 0;
      if (dir.lengthSq() < 0.1) dir.set(1, 0, 0);
      dir.normalize();
      performKick(player, dir, 19, 1.8, false);
      superEnergy = Math.min(100, superEnergy + 8);
    };

    const trySuperShot = () => {
      if (superEnergy < 100 || pausedRef.current || finished || goalWaitTimer > 0) return;
      const dist = player.pos.distanceTo(ballPos);
      if (dist > 4.2) {
        // Snap player close for dramatic anime super-shot if reasonably near
        if (dist > 8) return;
        player.pos.lerp(ballPos, 0.6);
      }
      superEnergy = 0;
      const targetZ = player.pos.z > 0 ? -2.2 : 2.2;
      const dir = new THREE.Vector3(HALF_W - ballPos.x, 0, targetZ - ballPos.z).normalize();
      performKick(player, dir, 40, 4.4, true);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (pausedRef.current) return;
      const code = e.code;
      keys.add(code);
      if (code === 'Space' && player.grounded && !finished) {
        e.preventDefault();
        player.vy = 8.4;
        player.grounded = false;
      }
      if (code === 'KeyF' && !chargingShot && !finished && goalWaitTimer <= 0) {
        chargingShot = true;
        shotPower = 0.2;
      }
      if (code === 'KeyE' && !finished && goalWaitTimer <= 0) {
        tryPlayerPass();
      }
      if (code === 'KeyQ' && player.dashCooldown <= 0 && !finished) {
        player.dashTimer = 0.25;
        player.dashCooldown = 1.8;
        soundEngine.playKick(0.3);
      }
      if (code === 'KeyR') {
        trySuperShot();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
      if (e.code === 'KeyF' && chargingShot) {
        chargingShot = false;
        tryPlayerShoot(shotPower);
        shotPower = 0;
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      if (pausedRef.current || finished || goalWaitTimer > 0) return;
      if (e.button === 0) {
        chargingShot = true;
        shotPower = 0.25;
      } else if (e.button === 2) {
        tryPlayerPass();
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      if (e.button === 0 && chargingShot) {
        chargingShot = false;
        tryPlayerShoot(shotPower);
        shotPower = 0;
      }
    };

    actionRef.current = {
      startShoot: () => {
        if (pausedRef.current || finished || goalWaitTimer > 0 || chargingShot) return;
        chargingShot = true;
        shotPower = 0.25;
      },
      releaseShoot: () => {
        if (!chargingShot) return;
        chargingShot = false;
        tryPlayerShoot(shotPower);
        shotPower = 0;
      },
      pass: () => {
        if (pausedRef.current || finished || goalWaitTimer > 0) return;
        tryPlayerPass();
      },
      tackle: () => {
        if (pausedRef.current || finished || player.dashCooldown > 0) return;
        player.dashTimer = 0.25;
        player.dashCooldown = 1.8;
        soundEngine.playKick(0.3);
      },
      jump: () => {
        if (pausedRef.current || finished || !player.grounded) return;
        player.vy = 8.4;
        player.grounded = false;
      },
      superShot: () => {
        trySuperShot();
      },
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onWheel = (e: WheelEvent) => {
      zoomOffset = THREE.MathUtils.clamp(zoomOffset + e.deltaY * 0.01, -4, 7);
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
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: true });

    soundEngine.playWhistle();

    let rafId = 0;
    let prev = performance.now();
    let elapsed = 0;

    const finishMatch = () => {
      finished = true;
      soundEngine.playWhistle();
      const won = blueScore > redScore;
      const draw = blueScore === redScore;
      const base = won ? 150 : draw ? 80 : 45;
      const reward = base + playerGoals * 25;

      onAddCoinsRef.current(reward, won ? 'Thắng trận Siêu FIFA Blox!' : 'Thưởng trận Siêu FIFA Blox');
      onUpdateStatsRef.current((prevStats) => ({
        ...prevStats,
        gamesPlayed: prevStats.gamesPlayed + 1,
        fifaWins: prevStats.fifaWins + (won ? 1 : 0),
        fifaGoals: prevStats.fifaGoals + playerGoals,
      }));

      setHud((h) => ({
        ...h,
        phase: 'finished',
        timeLeft: 0,
        blueScore,
        redScore,
        playerGoals,
        rewardCoins: reward,
      }));
    };

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const rawDt = (now - prev) / 1000;
      prev = now;
      if (pausedRef.current) return;

      const dt = Math.min(rawDt, 0.05);
      elapsed += dt;

      if (goalWaitTimer > 0) {
        goalWaitTimer -= dt;
        // Celebrate spectators
        spectators.forEach((f, idx) => {
          f.position.y = 3.8 + Math.abs(Math.sin(elapsed * 10 + idx)) * 0.55;
        });
        if (Math.random() < 0.14) {
          particles.spawnBurst(
            new THREE.Vector3((Math.random() - 0.5) * 20, 6 + Math.random() * 4, (Math.random() - 0.5) * 16),
            [0xfacc15, 0x38bdf8, 0xf97316, 0x22c55e][Math.floor(Math.random() * 4)],
            12,
            8,
            0.9,
            7,
            0.22
          );
        }
        if (goalWaitTimer <= 0) {
          resetPositions();
          soundEngine.playWhistle();
          setHud((h) => ({ ...h, goalBanner: null }));
        }
      } else if (!finished) {
        timeLeft = Math.max(0, timeLeft - dt);
        if (timeLeft <= 0) {
          finishMatch();
        }
      }

      if (!finished && goalWaitTimer <= 0) {
        superEnergy = Math.min(100, superEnergy + dt * 5.2);
        if (chargingShot) {
          shotPower = Math.min(1, shotPower + dt * 1.45);
        }

        // Player Movement (Keyboard + Touch Joystick)
        let moveX = touchInputRef.current.moveX;
        let moveZ = touchInputRef.current.moveZ;
        if (keys.has('KeyW') || keys.has('ArrowUp')) moveZ -= 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) moveZ += 1;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) moveX -= 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) moveX += 1;

        const inputLen = Math.hypot(moveX, moveZ);
        const isSprinting =
          (keys.has('ShiftLeft') || keys.has('ShiftRight') || touchInputRef.current.sprint) &&
          player.stamina > 5 &&
          inputLen > 0.1;
        if (isSprinting) {
          player.stamina = Math.max(0, player.stamina - dt * 28);
        } else {
          player.stamina = Math.min(100, player.stamina + dt * 20);
        }

        const speed = player.dashTimer > 0 ? 18.5 : isSprinting ? 12.2 : 8.6;
        if (inputLen > 0.05) {
          const norm = Math.max(1, inputLen);
          const nx = moveX / inputLen;
          const nz = moveZ / inputLen;
          const throttle = Math.min(1, norm);
          player.vel.x = nx * speed * throttle;
          player.vel.z = nz * speed * throttle;
          const targetYaw = Math.atan2(nx, nz);
          let diff = targetYaw - player.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          player.yaw += diff * Math.min(1, dt * 14);
        } else if (player.dashTimer > 0) {
          player.vel.x = Math.sin(player.yaw) * 17;
          player.vel.z = Math.cos(player.yaw) * 17;
        } else {
          player.vel.multiplyScalar(Math.max(0, 1 - dt * 12));
        }

        // AI Agents Logic
        const blueOutfielders = agents.filter((a) => a.team === 'blue' && a.role !== 'gk');
        const redOutfielders = agents.filter((a) => a.team === 'red' && a.role !== 'gk');

        const closestBlue = blueOutfielders.reduce((best, cur) =>
          cur.pos.distanceToSquared(ballPos) < best.pos.distanceToSquared(ballPos) ? cur : best
        );
        const closestRed = redOutfielders.reduce((best, cur) =>
          cur.pos.distanceToSquared(ballPos) < best.pos.distanceToSquared(ballPos) ? cur : best
        );

        for (const a of agents) {
          if (a.role === 'player') continue;
          const target = new THREE.Vector3();

          if (a.role === 'gk') {
            const goalX = a.team === 'blue' ? -HALF_W + 2.0 : HALF_W - 2.0;
            const guardZ = THREE.MathUtils.clamp(ballPos.z * 0.65, -GOAL_HALF_Z + 0.7, GOAL_HALF_Z - 0.7);
            target.set(goalX, 0, guardZ);
            // If ball is very close inside box, rush slightly to clear
            if (Math.abs(ballPos.x - goalX) < 5.5 && Math.abs(ballPos.z) < GOAL_HALF_Z + 1.5) {
              target.set(ballPos.x, 0, ballPos.z);
            }
          } else {
            const isChaser = (a.team === 'blue' && a === closestBlue) || (a.team === 'red' && a === closestRed);
            if (isChaser) {
              target.copy(ballPos);
            } else {
              // Support position
              const attackSign = a.team === 'blue' ? 1 : -1;
              target.set(
                THREE.MathUtils.clamp(ballPos.x + attackSign * 7, -HALF_W + 6, HALF_W - 6),
                0,
                ballPos.z > 0 ? -7 : 7
              );
            }
          }

          const toTarget = new THREE.Vector3().subVectors(target, a.pos);
          toTarget.y = 0;
          const dist = toTarget.length();
          if (dist > 0.4) {
            toTarget.normalize();
            const aiSpeed = a.role === 'gk' ? 7.6 : a.team === 'blue' ? 7.9 : 7.4;
            a.vel.x = toTarget.x * aiSpeed;
            a.vel.z = toTarget.z * aiSpeed;
            a.yaw = Math.atan2(toTarget.x, toTarget.z);
          } else {
            a.vel.multiplyScalar(0.8);
          }

          // AI Kick when near ball
          if (a.pos.distanceTo(ballPos) < 1.7 && a.kickTimer <= 0) {
            if (a.role === 'gk') {
              const clearDir = new THREE.Vector3(a.team === 'blue' ? 1 : -1, 0, (Math.random() - 0.5) * 0.9).normalize();
              performKick(a, clearDir, 23, 4.5);
            } else {
              const enemyGoalX = a.team === 'blue' ? HALF_W : -HALF_W;
              const toGoal = new THREE.Vector3(enemyGoalX - ballPos.x, 0, (Math.random() - 0.5) * 3.5 - ballPos.z).normalize();
              const distToGoal = Math.abs(enemyGoalX - ballPos.x);
              if (distToGoal < 19 && Math.random() < 0.08) {
                performKick(a, toGoal, 22, 3.2);
              } else if (a.team === 'blue' && Math.random() < 0.05) {
                // Pass toward player!
                const toPlayer = new THREE.Vector3().subVectors(player.pos, ballPos);
                toPlayer.y = 0;
                if (toPlayer.lengthSq() > 1) {
                  performKick(a, toPlayer.normalize(), 17, 1.5);
                }
              }
            }
          }
        }
      }

      // Integrate Agents + Dribble Collisions
      for (const a of agents) {
        a.kickTimer = Math.max(0, a.kickTimer - dt);
        a.dashTimer = Math.max(0, a.dashTimer - dt);
        a.dashCooldown = Math.max(0, a.dashCooldown - dt);

        a.pos.x = THREE.MathUtils.clamp(a.pos.x + a.vel.x * dt, -HALF_W - 0.8, HALF_W + 0.8);
        a.pos.z = THREE.MathUtils.clamp(a.pos.z + a.vel.z * dt, -HALF_D - 0.8, HALF_D + 0.8);

        if (!a.grounded) {
          a.vy -= 22 * dt;
          a.pos.y += a.vy * dt;
          if (a.pos.y <= 0) {
            a.pos.y = 0;
            a.vy = 0;
            a.grounded = true;
          }
        }

        // Player-ball dribble push
        if (goalWaitTimer <= 0 && !finished) {
          const dx = ballPos.x - a.pos.x;
          const dz = ballPos.z - a.pos.z;
          const distXZ = Math.hypot(dx, dz);
          const minDist = 1.12;
          if (distXZ < minDist && ballPos.y < 2.2) {
            const nx = distXZ > 0.01 ? dx / distXZ : Math.sin(a.yaw);
            const nz = distXZ > 0.01 ? dz / distXZ : Math.cos(a.yaw);
            ballPos.x = a.pos.x + nx * minDist;
            ballPos.z = a.pos.z + nz * minDist;

            // Dribble impulse
            const boost = a.dashTimer > 0 ? 1.5 : 1.05;
            ballVel.x = a.vel.x * boost + nx * 3.5;
            ballVel.z = a.vel.z * boost + nz * 3.5;
            if (!a.grounded && a.role === 'player') {
              // Header!
              ballVel.x += Math.sin(a.yaw) * 14;
              ballVel.z += Math.cos(a.yaw) * 14;
              ballVel.y = 4.5;
              soundEngine.playKick(0.75);
            }
            lastTouchTeam = a.team;
            lastTouchId = a.id;
            if (a.role === 'player') {
              superEnergy = Math.min(100, superEnergy + dt * 16);
            }
          }
        }

        a.rig.root.position.copy(a.pos);
        a.rig.root.rotation.y = a.yaw;
        const spd = Math.hypot(a.vel.x, a.vel.z);
        animateAvatar(a.rig, dt, {
          speed: spd,
          isGrounded: a.grounded,
          isSprinting: spd > 10.5,
          action: goalWaitTimer > 0 ? 'cheer' : a.kickTimer > 0 ? 'kick' : 'idle',
          actionProgress: a.kickTimer > 0 ? 1 - a.kickTimer / 0.28 : 0,
          time: elapsed,
        });
      }

      // Ball Physics
      ballVel.y -= 18.5 * dt;
      ballPos.addScaledVector(ballVel, dt);
      if (ballPos.y <= BALL_RADIUS) {
        ballPos.y = BALL_RADIUS;
        if (Math.abs(ballVel.y) > 1.8) {
          ballVel.y = -ballVel.y * 0.56;
        } else {
          ballVel.y = 0;
        }
        ballVel.x *= Math.max(0, 1 - dt * 1.45);
        ballVel.z *= Math.max(0, 1 - dt * 1.45);
      } else {
        ballVel.x *= Math.max(0, 1 - dt * 0.25);
        ballVel.z *= Math.max(0, 1 - dt * 0.25);
      }

      if (superBallActive) {
        particles.spawnBurst(ballPos, 0xf97316, 2, 2.5, 0.28, 1, 0.16);
        if (ballVel.length() < 10) superBallActive = false;
      }

      // Sideline bounds
      if (ballPos.z > HALF_D - BALL_RADIUS) {
        ballPos.z = HALF_D - BALL_RADIUS;
        ballVel.z *= -0.75;
      } else if (ballPos.z < -HALF_D + BALL_RADIUS) {
        ballPos.z = -HALF_D + BALL_RADIUS;
        ballVel.z *= -0.75;
      }

      // Goal / Endline check
      if (goalWaitTimer <= 0 && !finished) {
        const inGoalMouthZ = Math.abs(ballPos.z) < GOAL_HALF_Z - 0.15;
        const underBar = ballPos.y < GOAL_HEIGHT;

        if (ballPos.x > HALF_W + 0.3 && inGoalMouthZ && underBar) {
          blueScore += 1;
          if (lastTouchId === 'blue-player' || lastTouchTeam === 'blue') {
            playerGoals += 1;
          }
          goalWaitTimer = 2.3;
          soundEngine.playGoalCheer();
          particles.spawnBurst(ballPos, 0xfacc15, 32, 12, 1.1, 8, 0.22);
          setHud((h) => ({
            ...h,
            blueScore,
            playerGoals,
            goalBanner:
              lastTouchId === 'blue-player'
                ? `⚽ ${avatar.name} GHI BÀN!! 🔥`
                : '⚽ ĐỘI XANH GHI BÀN!!',
          }));
        } else if (ballPos.x < -HALF_W - 0.3 && inGoalMouthZ && underBar) {
          redScore += 1;
          goalWaitTimer = 2.3;
          soundEngine.playGoalCheer();
          particles.spawnBurst(ballPos, 0xef4444, 24, 10, 0.95, 8, 0.2);
          setHud((h) => ({
            ...h,
            redScore,
            goalBanner: '⚽ ĐỘI ĐỎ GHI BÀN!',
          }));
        } else {
          // Bounce off end wall outside goal mouth
          if (ballPos.x > HALF_W - BALL_RADIUS && !inGoalMouthZ) {
            ballPos.x = HALF_W - BALL_RADIUS;
            ballVel.x *= -0.75;
          } else if (ballPos.x < -HALF_W + BALL_RADIUS && !inGoalMouthZ) {
            ballPos.x = -HALF_W + BALL_RADIUS;
            ballVel.x *= -0.75;
          }
        }
      } else {
        // Keep ball inside net during celebration
        ballPos.x = THREE.MathUtils.clamp(ballPos.x, -HALF_W - GOAL_DEPTH + 0.5, HALF_W + GOAL_DEPTH - 0.5);
        ballPos.z = THREE.MathUtils.clamp(ballPos.z, -GOAL_HALF_Z + 0.5, GOAL_HALF_Z - 0.5);
      }

      ball.position.copy(ballPos);
      ball.rotation.z -= ballVel.x * dt * 1.4;
      ball.rotation.x += ballVel.z * dt * 1.4;
      ballShadow.position.set(ballPos.x, 0.02, ballPos.z);

      // Player aim indicator
      aimArrow.position.set(
        player.pos.x + Math.sin(player.yaw) * 1.35,
        0.18,
        player.pos.z + Math.cos(player.yaw) * 1.35
      );
      aimArrow.rotation.y = player.yaw;

      // Smooth Stadium Follow Camera (tracks player + slight bias to ball)
      const camFocusX = player.pos.x * 0.72 + ballPos.x * 0.28;
      const camFocusZ = player.pos.z * 0.75 + ballPos.z * 0.25;
      const targetCamPos = new THREE.Vector3(
        camFocusX - 4.5,
        14.5 + zoomOffset * 0.85,
        camFocusZ + 17.5 + zoomOffset
      );
      camera.position.lerp(targetCamPos, Math.min(1, dt * 6));
      camera.lookAt(camFocusX + 1.5, 1.0, camFocusZ);

      particles.update(dt);
      renderer.render(scene, camera);

      // Sync HUD ~15Hz
      if (elapsed - lastHudSync > 0.07) {
        lastHudSync = elapsed;
        setHud((prevHud) => ({
          ...prevHud,
          blueScore,
          redScore,
          timeLeft: Math.ceil(timeLeft),
          stamina: Math.round(player.stamina),
          superEnergy: Math.round(superEnergy),
          shotPower: Math.round(shotPower * 100),
          isChargingShot: chargingShot,
          dashReady: player.dashCooldown <= 0,
        }));
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      renderer.domElement.removeEventListener('wheel', onWheel);
      particles.dispose();
      pitchTex.dispose();
      ballTex.dispose();
      renderer.dispose();
      while (host.firstChild) host.removeChild(host.firstChild);
    };
  }, [avatar, matchSeed, settings.graphicsQuality]);

  const mins = String(Math.floor(hud.timeLeft / 60)).padStart(2, '0');
  const secs = String(hud.timeLeft % 60).padStart(2, '0');

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div ref={hostRef} className="ingame-canvas-host" />

      {/* Top-Center Scoreboard */}
      <div
        style={{
          position: 'absolute',
          top: isCompactViewport ? 54 : 12,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 40,
          display: 'flex',
          alignItems: 'center',
          background: 'rgba(13, 17, 24, 0.85)',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(255,255,255,0.16)',
          borderRadius: 14,
          overflow: 'hidden',
          boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
          whiteSpace: 'nowrap',
        }}
      >
        <div
          style={{
            padding: isCompactViewport ? '5px 10px' : '7px 14px',
            background: 'rgba(37,99,235,0.35)',
            fontWeight: 800,
            fontSize: isCompactViewport ? 11.5 : 13,
          }}
        >
          {isCompactViewport ? 'XANH' : 'ĐỘI XANH'}
        </div>
        <div
          className="font-display"
          style={{
            padding: isCompactViewport ? '4px 10px' : '6px 14px',
            fontSize: isCompactViewport ? 18 : 22,
            fontWeight: 900,
          }}
        >
          {hud.blueScore} - {hud.redScore}
        </div>
        <div
          style={{
            padding: isCompactViewport ? '5px 10px' : '7px 14px',
            background: 'rgba(220,38,38,0.35)',
            fontWeight: 800,
            fontSize: isCompactViewport ? 11.5 : 13,
          }}
        >
          {isCompactViewport ? 'ĐỎ' : 'ĐỘI ĐỎ'}
        </div>
        <div
          style={{
            padding: isCompactViewport ? '5px 9px' : '7px 12px',
            borderLeft: '1px solid rgba(255,255,255,0.12)',
            fontWeight: 800,
            fontSize: isCompactViewport ? 12.5 : 14,
            color: hud.timeLeft <= 15 ? '#f87171' : '#fde047',
          }}
        >
          {mins}:{secs}
        </div>
      </div>

      {/* Goal Banner */}
      {hud.goalBanner && (
        <div
          className="font-display"
          style={{
            position: 'absolute',
            top: '22%',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 45,
            background: 'linear-gradient(135deg, #f59e0b, #ef4444)',
            padding: '12px 28px',
            borderRadius: 16,
            fontSize: 30,
            fontWeight: 900,
            color: '#fff',
            boxShadow: '0 14px 36px rgba(239, 68, 68, 0.5)',
            border: '2px solid rgba(255,255,255,0.5)',
            whiteSpace: 'nowrap',
          }}
        >
          {hud.goalBanner}
        </div>
      )}

      {/* Bottom HUD */}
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
          width: showTouchControls ? 'min(320px, 44vw)' : 'min(640px, 94vw)',
          pointerEvents: 'none',
        }}
      >
        {hud.isChargingShot && (
          <div
            style={{
              width: showTouchControls ? 160 : 220,
              background: 'rgba(13,17,24,0.88)',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: 99,
              padding: 4,
            }}
          >
            <div
              style={{
                height: 10,
                borderRadius: 99,
                width: `${hud.shotPower}%`,
                background: 'linear-gradient(90deg, #22c55e, #facc15, #ef4444)',
              }}
            />
          </div>
        )}

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: showTouchControls ? 8 : 12,
            width: '100%',
            background: 'rgba(13, 17, 24, 0.82)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255,255,255,0.14)',
            borderRadius: 14,
            padding: showTouchControls ? '7px 10px' : '9px 14px',
          }}
        >
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 10.5, fontWeight: 700, color: '#93c5fd', marginBottom: 4 }}>
              {showTouchControls ? `LỰC: ${hud.stamina}%` : `THỂ LỰC (Shift): ${hud.stamina}%`}
            </div>
            <div style={{ height: 7, borderRadius: 99, background: 'rgba(255,255,255,0.12)', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${hud.stamina}%`, background: '#38bdf8' }} />
            </div>
          </div>

          <div style={{ flex: 1.25 }}>
            <div
              style={{
                fontSize: 10.5,
                fontWeight: 800,
                color: hud.superEnergy >= 100 ? '#fde047' : '#fdba74',
                marginBottom: 4,
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <Flame size={12} />
              {showTouchControls
                ? `NỘ: ${hud.superEnergy}%`
                : hud.superEnergy >= 100
                ? 'SIÊU SÚT SẴN SÀNG! Bấm [R]'
                : `NỘ SIÊU SÚT: ${hud.superEnergy}%`}
            </div>
            <div style={{ height: 7, borderRadius: 99, background: 'rgba(255,255,255,0.12)', overflow: 'hidden' }}>
              <div
                style={{
                  height: '100%',
                  width: `${hud.superEnergy}%`,
                  background:
                    hud.superEnergy >= 100
                      ? 'linear-gradient(90deg, #f97316, #facc15)'
                      : '#f97316',
                }}
              />
            </div>
          </div>

          {!showTouchControls && (
            <div
              style={{
                fontSize: 11.5,
                fontWeight: 800,
                color: hud.dashReady ? '#34d399' : '#64748b',
                whiteSpace: 'nowrap',
              }}
            >
              [Q] {hud.dashReady ? 'Cướp bóng ✓' : 'Hồi...'}
            </div>
          )}
        </div>

        {!showTouchControls && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', fontSize: 11.5 }}>
            <span className="hud-pill" style={{ padding: '4px 9px' }}>
              <span className="key-cap">WASD</span> Chạy
            </span>
            <span className="hud-pill" style={{ padding: '4px 9px' }}>
              <span className="key-cap">Chuột Trái / F</span> Giữ &amp; Thả Sút
            </span>
            <span className="hud-pill" style={{ padding: '4px 9px' }}>
              <span className="key-cap">Chuột Phải / E</span> Chuyền
            </span>
            <span className="hud-pill" style={{ padding: '4px 9px' }}>
              <span className="key-cap">Space</span> Đánh đầu
            </span>
            <span className="hud-pill" style={{ padding: '4px 9px', borderColor: 'rgba(250,204,21,0.45)' }}>
              <span className="key-cap">R</span> Siêu Sút Lửa
            </span>
          </div>
        )}
      </div>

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
              gridTemplateRows: 'auto auto',
              gap: 10,
              alignItems: 'end',
              justifyItems: 'center',
            }}
          >
            <TouchActionButton
              label="SIÊU"
              sublabel={hud.superEnergy >= 100 ? 'SẴN SÀNG' : `${hud.superEnergy}%`}
              icon={<Flame size={14} />}
              size="sm"
              color={hud.superEnergy >= 100 ? 'linear-gradient(135deg, #f97316, #eab308)' : 'rgba(249,115,22,0.35)'}
              activeGlow={hud.superEnergy >= 100}
              disabled={hud.superEnergy < 100 || isPaused}
              onTap={() => actionRef.current.superShot()}
            />

            <TouchActionButton
              label="NHẢY"
              sublabel="Đánh đầu"
              size="sm"
              color="rgba(59,130,246,0.45)"
              disabled={isPaused}
              onTap={() => actionRef.current.jump()}
            />

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
              <TouchActionButton
                label="CƯỚP"
                sublabel={hud.dashReady ? 'Sẵn sàng' : 'Hồi...'}
                size="md"
                color="rgba(16,185,129,0.55)"
                disabled={!hud.dashReady || isPaused}
                onTap={() => actionRef.current.tackle()}
              />
              <TouchActionButton
                label="CHUYỀN"
                size="md"
                color="rgba(56,189,248,0.55)"
                disabled={isPaused}
                onTap={() => actionRef.current.pass()}
              />
            </div>

            <TouchActionButton
              label="⚽ SÚT"
              sublabel="Giữ tụ lực"
              size="lg"
              color="rgba(239,68,68,0.75)"
              disabled={isPaused}
              onPressStart={() => actionRef.current.startShoot()}
              onPressEnd={() => actionRef.current.releaseShoot()}
            />
          </div>
        </>
      )}

      {/* Full-Time Modal */}
      {hud.phase === 'finished' && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ textAlign: 'center' }}>
            <div style={{ display: 'grid', placeItems: 'center' }}>
              <Trophy
                size={44}
                color={hud.blueScore > hud.redScore ? '#facc15' : '#94a3b8'}
              />
            </div>
            <h2 className="font-display" style={{ fontSize: 25, fontWeight: 900 }}>
              {hud.blueScore > hud.redScore
                ? '🏆 ĐỘI XANH CHIẾN THẮNG!'
                : hud.blueScore === hud.redScore
                ? '🤝 HÒA KỊCH TÍNH!'
                : '⚽ HẾT GIỜ!'}
            </h2>
            <div className="font-display" style={{ fontSize: 32, fontWeight: 900, color: '#38bdf8' }}>
              {hud.blueScore} - {hud.redScore}
            </div>
            <div style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
              Bạn đóng góp <strong>{hud.playerGoals}</strong> bàn thắng • Nhận{' '}
              <strong style={{ color: '#ffd44d' }}>+{hud.rewardCoins} B-Coins</strong>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button className="btn-play" onClick={restartMatch}>
                <RotateCcw size={16} />
                Đá Lại
              </button>
              <button className="btn-secondary" onClick={onExitToHub}>
                <Home size={16} />
                Về Sảnh
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

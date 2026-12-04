import * as THREE from 'three';
import { AvatarConfig } from '../types/platform';
import { createFaceTexture, createNameplateSprite } from './threeUtils';

export interface AvatarRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  head: THREE.Mesh;
  torso: THREE.Mesh;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  capeMesh?: THREE.Mesh;
  leftWingPivot?: THREE.Group;
  rightWingPivot?: THREE.Group;
  petMesh?: THREE.Group;
  ringMesh?: THREE.Mesh;
}

export interface AvatarAnimateState {
  speed: number;
  isGrounded?: boolean;
  isSprinting?: boolean;
  action?: 'idle' | 'kick' | 'chop' | 'cheer';
  actionProgress?: number;
  time: number;
}

let sharedFaceTex: THREE.CanvasTexture | null = null;
function getSharedFaceTexture(): THREE.CanvasTexture {
  if (!sharedFaceTex) {
    sharedFaceTex = createFaceTexture();
  }
  return sharedFaceTex;
}

export function createBlockyAvatar(
  config: AvatarConfig,
  options?: {
    showNameplate?: boolean;
    teamRingColor?: number;
    jerseyOverride?: string;
    nameColor?: string;
  }
): AvatarRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = new THREE.MeshStandardMaterial({ color: config.skinColor, roughness: 0.65 });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: options?.jerseyOverride ?? config.shirtColor,
    roughness: 0.55,
  });
  const pantsMat = new THREE.MeshStandardMaterial({ color: config.pantsColor, roughness: 0.7 });

  // Torso (center at y=1.35, height 0.95)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.96, 0.48), shirtMat);
  torso.position.y = 1.38;
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  // Head (center at y=2.18)
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.64, 0.68), skinMat);
  head.position.y = 2.2;
  head.castShadow = true;
  bodyGroup.add(head);

  // Face decal plane on +Z front of head
  const facePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.6, 0.56),
    new THREE.MeshBasicMaterial({ map: getSharedFaceTexture(), transparent: true })
  );
  facePlane.position.z = 0.345;
  head.add(facePlane);

  // Arms pivoted at shoulder y=1.82
  const makeArm = (xOffset: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 1.82, 0);
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.45, 0.38), shirtMat);
    sleeve.position.y = -0.22;
    sleeve.castShadow = true;
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.45, 0.36), skinMat);
    hand.position.y = -0.65;
    hand.castShadow = true;
    pivot.add(sleeve, hand);
    bodyGroup.add(pivot);
    return pivot;
  };

  const leftArmPivot = makeArm(-0.67);
  const rightArmPivot = makeArm(0.67);

  // Legs pivoted at hip y=0.9
  const makeLeg = (xOffset: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.9, 0);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.9, 0.44), pantsMat);
    leg.position.y = -0.45;
    leg.castShadow = true;
    const shoe = new THREE.Mesh(
      new THREE.BoxGeometry(0.43, 0.16, 0.5),
      new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.8 })
    );
    shoe.position.set(0, -0.82, 0.03);
    pivot.add(leg, shoe);
    bodyGroup.add(pivot);
    return pivot;
  };

  const leftLegPivot = makeLeg(-0.24);
  const rightLegPivot = makeLeg(0.24);

  // Hats
  buildHat(head, config.hat);

  // Back accessories
  const backRefs = buildBackAccessory(torso, config.backAccessory, options?.jerseyOverride ?? config.shirtColor);

  // Orbiting Pet
  let petMesh: THREE.Group | undefined;
  if (config.pet !== 'none') {
    petMesh = buildPet(config.pet);
    petMesh.position.set(-1.05, 1.95, -0.25);
    root.add(petMesh);
  }

  // Optional ground ring (used in FIFA to distinguish player)
  let ringMesh: THREE.Mesh | undefined;
  if (options?.teamRingColor !== undefined) {
    ringMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.66, 0.86, 28),
      new THREE.MeshBasicMaterial({
        color: options.teamRingColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      })
    );
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.03;
    root.add(ringMesh);
  }

  // Optional nameplate
  if (options?.showNameplate !== false && config.name) {
    const sprite = createNameplateSprite(
      config.name,
      'rgba(13, 17, 24, 0.78)',
      options?.nameColor ?? '#ffffff'
    );
    sprite.position.set(0, 3.05, 0);
    root.add(sprite);
  }

  return {
    root,
    bodyGroup,
    head,
    torso,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    capeMesh: backRefs.capeMesh,
    leftWingPivot: backRefs.leftWingPivot,
    rightWingPivot: backRefs.rightWingPivot,
    petMesh,
    ringMesh,
  };
}

function buildHat(head: THREE.Mesh, hat: AvatarConfig['hat']) {
  if (hat === 'none') return;

  if (hat === 'cap') {
    const capMat = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.5 });
    const dome = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.24, 0.74), capMat);
    dome.position.y = 0.36;
    const brim = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.08, 0.38),
      new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.5 })
    );
    brim.position.set(0, 0.26, 0.44);
    head.add(dome, brim);
  } else if (hat === 'crown') {
    const gold = new THREE.MeshStandardMaterial({
      color: '#facc15',
      metalness: 0.65,
      roughness: 0.25,
    });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.68), gold);
    base.position.y = 0.38;
    head.add(base);
    const corners = [
      [-0.25, 0.25],
      [0.25, 0.25],
      [-0.25, -0.25],
      [0.25, -0.25],
      [0, 0.28],
    ];
    for (const [cx, cz] of corners) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 4), gold);
      spike.position.set(cx, 0.56, cz);
      head.add(spike);
    }
  } else if (hat === 'viking') {
    const steel = new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.6, roughness: 0.35 });
    const hornMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.5 });
    const helm = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.34, 0.76), steel);
    helm.position.y = 0.33;
    const leftHorn = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.42, 6), hornMat);
    leftHorn.position.set(-0.46, 0.48, 0);
    leftHorn.rotation.z = 0.6;
    const rightHorn = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.42, 6), hornMat);
    rightHorn.position.set(0.46, 0.48, 0);
    rightHorn.rotation.z = -0.6;
    head.add(helm, leftHorn, rightHorn);
  } else if (hat === 'wizard') {
    const wizMat = new THREE.MeshStandardMaterial({ color: '#6d28d9', roughness: 0.55 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.07, 12), wizMat);
    brim.position.y = 0.34;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.75, 10), wizMat);
    cone.position.y = 0.72;
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.37, 0.37, 0.1, 10),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#78350f' })
    );
    band.position.y = 0.41;
    head.add(brim, cone, band);
  } else if (hat === 'headphones') {
    const bandMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.4 });
    const glowMat = new THREE.MeshStandardMaterial({ color: '#06b6d4', emissive: '#0891b2', emissiveIntensity: 0.7 });
    const topBand = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.1, 0.16), bandMat);
    topBand.position.y = 0.38;
    const earL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.34), bandMat);
    earL.position.set(-0.41, 0.04, 0);
    const earR = earL.clone();
    earR.position.x = 0.41;
    const ringL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.2), glowMat);
    ringL.position.set(-0.42, 0.04, 0);
    const ringR = ringL.clone();
    ringR.position.x = 0.42;
    head.add(topBand, earL, earR, ringL, ringR);
  }
}

function buildBackAccessory(torso: THREE.Mesh, accessory: AvatarConfig['backAccessory'], colorHex: string) {
  let capeMesh: THREE.Mesh | undefined;
  let leftWingPivot: THREE.Group | undefined;
  let rightWingPivot: THREE.Group | undefined;

  if (accessory === 'none') return {};

  if (accessory === 'backpack') {
    const pack = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.72, 0.34),
      new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.7 })
    );
    pack.position.set(0, 0.04, -0.39);
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.32, 0.12),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.6 })
    );
    pocket.position.set(0, -0.1, -0.58);
    torso.add(pack, pocket);
  } else if (accessory === 'cape') {
    const geo = new THREE.BoxGeometry(0.86, 1.18, 0.06);
    geo.translate(0, -0.55, 0);
    capeMesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color: colorHex === '#ef4444' ? '#f59e0b' : '#dc2626', roughness: 0.65 })
    );
    capeMesh.position.set(0, 0.44, -0.27);
    capeMesh.rotation.x = 0.12;
    torso.add(capeMesh);
  } else if (accessory === 'jetpack') {
    const bodyMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.6, roughness: 0.3 });
    const flameMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
    const tankL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.72, 10), bodyMat);
    tankL.position.set(-0.2, 0.05, -0.36);
    const tankR = tankL.clone();
    tankR.position.x = 0.2;
    const nozzleL = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.25, 8), flameMat);
    nozzleL.rotation.x = Math.PI;
    nozzleL.position.set(-0.2, -0.42, -0.36);
    const nozzleR = nozzleL.clone();
    nozzleR.position.x = 0.2;
    torso.add(tankL, tankR, nozzleL, nozzleR);
  } else if (accessory === 'wings') {
    const featherMat = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      emissive: '#38bdf8',
      emissiveIntensity: 0.18,
      roughness: 0.4,
    });
    leftWingPivot = new THREE.Group();
    leftWingPivot.position.set(-0.18, 0.15, -0.28);
    const lw1 = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.45, 0.08), featherMat);
    lw1.position.set(-0.44, 0.1, 0);
    lw1.rotation.z = 0.25;
    leftWingPivot.add(lw1);

    rightWingPivot = new THREE.Group();
    rightWingPivot.position.set(0.18, 0.15, -0.28);
    const rw1 = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.45, 0.08), featherMat);
    rw1.position.set(0.44, 0.1, 0);
    rw1.rotation.z = -0.25;
    rightWingPivot.add(rw1);

    torso.add(leftWingPivot, rightWingPivot);
  }

  return { capeMesh, leftWingPivot, rightWingPivot };
}

function buildPet(pet: AvatarConfig['pet']): THREE.Group {
  const g = new THREE.Group();
  if (pet === 'doge') {
    const fur = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.65 });
    const snout = new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.65 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.52), fur);
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 4), fur);
    earL.position.set(-0.14, 0.24, 0.14);
    const earR = earL.clone();
    earR.position.x = 0.14;
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.12), snout);
    nose.position.set(0, -0.02, 0.28);
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#111827' });
    const e1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.04), eyeMat);
    e1.position.set(-0.1, 0.08, 0.27);
    const e2 = e1.clone();
    e2.position.x = 0.1;
    g.add(body, earL, earR, nose, e1, e2);
  } else if (pet === 'dragon') {
    const red = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.45 });
    const gold = new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#b45309', emissiveIntensity: 0.35 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.4, 0.54), red);
    const wL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.24), gold);
    wL.position.set(-0.34, 0.12, -0.05);
    wL.rotation.z = 0.35;
    const wR = wL.clone();
    wR.position.x = 0.34;
    wR.rotation.z = -0.35;
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 4), gold);
    hornL.position.set(-0.12, 0.26, 0.16);
    const hornR = hornL.clone();
    hornR.position.x = 0.12;
    g.add(body, wL, wR, hornL, hornR);
  } else if (pet === 'ufo') {
    const saucer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.38, 0.12, 14),
      new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.7, roughness: 0.25 })
    );
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.6 })
    );
    dome.position.y = 0.05;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.03, 8, 16),
      new THREE.MeshBasicMaterial({ color: '#22d3ee' })
    );
    ring.rotation.x = Math.PI / 2;
    g.add(saucer, dome, ring);
  }
  return g;
}

export function animateAvatar(rig: AvatarRig, dt: number, state: AvatarAnimateState) {
  const { speed, isGrounded = true, isSprinting = false, action = 'idle', actionProgress = 0, time } = state;
  const moveFactor = Math.min(1, speed / 7.5);
  const freq = isSprinting ? 14 : 9.5;
  const swing = Math.sin(time * freq) * 0.85 * moveFactor;

  if (!isGrounded) {
    rig.leftLegPivot.rotation.x = THREE.MathUtils.lerp(rig.leftLegPivot.rotation.x, 0.35, dt * 10);
    rig.rightLegPivot.rotation.x = THREE.MathUtils.lerp(rig.rightLegPivot.rotation.x, -0.35, dt * 10);
    rig.leftArmPivot.rotation.x = THREE.MathUtils.lerp(rig.leftArmPivot.rotation.x, -2.2, dt * 10);
    rig.rightArmPivot.rotation.x = THREE.MathUtils.lerp(rig.rightArmPivot.rotation.x, -2.2, dt * 10);
  } else {
    rig.leftLegPivot.rotation.x = THREE.MathUtils.lerp(rig.leftLegPivot.rotation.x, swing, dt * 14);
    rig.rightLegPivot.rotation.x = THREE.MathUtils.lerp(rig.rightLegPivot.rotation.x, -swing, dt * 14);
    rig.leftArmPivot.rotation.x = THREE.MathUtils.lerp(rig.leftArmPivot.rotation.x, -swing * 0.85, dt * 14);
    rig.rightArmPivot.rotation.x = THREE.MathUtils.lerp(rig.rightArmPivot.rotation.x, swing * 0.85, dt * 14);
  }

  // Subtle torso forward lean when moving fast
  const targetLean = moveFactor * (isSprinting ? 0.16 : 0.08);
  rig.bodyGroup.rotation.x = THREE.MathUtils.lerp(rig.bodyGroup.rotation.x, targetLean, dt * 10);

  // Action overrides
  if (action === 'kick') {
    const kickArc = Math.sin(Math.min(1, actionProgress) * Math.PI);
    rig.rightLegPivot.rotation.x = -kickArc * 1.45;
    rig.leftArmPivot.rotation.x = -kickArc * 0.7;
  } else if (action === 'chop') {
    const chopArc = Math.sin(Math.min(1, actionProgress) * Math.PI);
    rig.rightArmPivot.rotation.x = -0.6 - chopArc * 1.65;
  } else if (action === 'cheer') {
    rig.leftArmPivot.rotation.x = -2.65 + Math.sin(time * 12) * 0.25;
    rig.rightArmPivot.rotation.x = -2.65 - Math.sin(time * 12) * 0.25;
    rig.bodyGroup.position.y = Math.abs(Math.sin(time * 7)) * 0.35;
  } else {
    rig.bodyGroup.position.y = moveFactor * Math.abs(Math.sin(time * freq)) * 0.06;
  }

  if (rig.capeMesh) {
    rig.capeMesh.rotation.x = 0.14 + moveFactor * 0.55 + Math.sin(time * 7) * 0.08;
  }

  if (rig.leftWingPivot && rig.rightWingPivot) {
    const flap = Math.sin(time * (4.5 + moveFactor * 5)) * 0.32;
    rig.leftWingPivot.rotation.y = 0.25 + flap;
    rig.rightWingPivot.rotation.y = -0.25 - flap;
  }

  if (rig.petMesh) {
    rig.petMesh.position.y = 1.95 + Math.sin(time * 3.2) * 0.18;
    rig.petMesh.rotation.y = time * 1.4;
  }
}

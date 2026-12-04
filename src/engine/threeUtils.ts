import * as THREE from 'three';

export function createStudTexture(hexColor: string, repeatX = 16, repeatY = 16): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = hexColor;
  ctx.fillRect(0, 0, size, size);

  const cell = size / 2;
  for (let gx = 0; gx < 2; gx++) {
    for (let gy = 0; gy < 2; gy++) {
      const cx = gx * cell + cell / 2;
      const cy = gy * cell + cell / 2;

      ctx.strokeStyle = 'rgba(0,0,0,0.08)';
      ctx.lineWidth = 2;
      ctx.strokeRect(gx * cell + 1, gy * cell + 1, cell - 2, cell - 2);

      // Stud shadow
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.beginPath();
      ctx.arc(cx + 2, cy + 2, cell * 0.23, 0, Math.PI * 2);
      ctx.fill();

      // Stud top
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.arc(cx, cy, cell * 0.23, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPitchTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 640;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Striped grass
  const stripes = 12;
  const stripeW = w / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#249448' : '#2aa652';
    ctx.fillRect(i * stripeW, 0, stripeW + 1, h);
  }

  // Subtle stud texture overlay
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let x = 16; x < w; x += 32) {
    for (let y = 16; y < h; y += 32) {
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // White pitch markings
  const pad = 26;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 6;
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

  // Halfway line & center circle
  ctx.beginPath();
  ctx.moveTo(w / 2, pad);
  ctx.lineTo(w / 2, h - pad);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 74, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 7, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes
  const boxW = 142;
  const boxH = 290;
  const smallW = 54;
  const smallH = 148;

  ctx.strokeRect(pad, h / 2 - boxH / 2, boxW, boxH);
  ctx.strokeRect(pad, h / 2 - smallH / 2, smallW, smallH);
  ctx.strokeRect(w - pad - boxW, h / 2 - boxH / 2, boxW, boxH);
  ctx.strokeRect(w - pad - smallW, h / 2 - smallH / 2, smallW, smallH);

  // Penalty spots
  ctx.beginPath();
  ctx.arc(pad + 98, h / 2, 5, 0, Math.PI * 2);
  ctx.arc(w - pad - 98, h / 2, 5, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createSoccerBallTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#18181b';
  const spots = [
    [64, 64],
    [192, 64],
    [128, 128],
    [64, 192],
    [192, 192],
    [128, 22],
    [128, 234],
  ];
  for (const [x, y] of spots) {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      const px = x + Math.cos(a) * 24;
      const py = y + Math.sin(a) * 24;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFaceTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);

  // Classic friendly Roblox eyes
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.ellipse(42, 52, 7.5, 10.5, 0, 0, Math.PI * 2);
  ctx.ellipse(86, 52, 7.5, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eye shine
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(39.5, 48, 2.6, 0, Math.PI * 2);
  ctx.arc(83.5, 48, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Happy smile
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(64, 68, 22, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createNameplateSprite(
  text: string,
  bgColor = 'rgba(13, 17, 24, 0.78)',
  textColor = '#ffffff'
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 72;
  const ctx = canvas.getContext('2d')!;

  ctx.font = 'bold 30px "Be Vietnam Pro", system-ui, sans-serif';
  const metrics = ctx.measureText(text);
  const pillW = Math.min(300, Math.max(110, metrics.width + 38));
  const pillH = 50;
  const x = (320 - pillW) / 2;
  const y = 11;

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(x, y, pillW, pillH, 16);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.slice(0, 16), 160, y + pillH / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.4, 0.54, 1);
  return sprite;
}

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface ParticleSystem {
  spawnBurst: (
    pos: THREE.Vector3,
    color: number,
    count?: number,
    speed?: number,
    life?: number,
    gravity?: number,
    size?: number
  ) => void;
  update: (dt: number) => void;
  dispose: () => void;
}

export function createParticleSystem(scene: THREE.Scene): ParticleSystem {
  const particles: Particle[] = [];
  const sharedGeo = new THREE.BoxGeometry(1, 1, 1);

  const spawnBurst = (
    pos: THREE.Vector3,
    color: number,
    count = 12,
    speed = 7,
    life = 0.65,
    gravity = 12,
    size = 0.16
  ) => {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(sharedGeo, mat);
      mesh.scale.setScalar(size * (0.7 + Math.random() * 0.6));
      mesh.position.copy(pos);
      const theta = Math.random() * Math.PI * 2;
      const up = 0.25 + Math.random() * 0.9;
      const spd = speed * (0.45 + Math.random() * 0.75);
      const vel = new THREE.Vector3(
        Math.cos(theta) * spd * 0.85,
        up * spd,
        Math.sin(theta) * spd * 0.85
      );
      scene.add(mesh);
      particles.push({ mesh, vel, life, maxLife: life, gravity });
    }
  };

  const update = (dt: number) => {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        particles.splice(i, 1);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += dt * 6;
      p.mesh.rotation.y += dt * 5;
      const ratio = Math.max(0, p.life / p.maxLife);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = ratio;
      p.mesh.scale.multiplyScalar(1 - dt * 0.35);
    }
  };

  const dispose = () => {
    for (const p of particles) {
      scene.remove(p.mesh);
      (p.mesh.material as THREE.Material).dispose();
    }
    particles.length = 0;
    sharedGeo.dispose();
  };

  return { spawnBurst, update, dispose };
}

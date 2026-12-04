import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { AvatarConfig } from '../types/platform';
import { animateAvatar, createBlockyAvatar } from './avatar3d';

interface AvatarPreview3DProps {
  avatar: AvatarConfig;
  height?: number;
}

export const AvatarPreview3D: React.FC<AvatarPreview3DProps> = ({ avatar, height = 270 }) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const rotYRef = useRef(0.35);
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    while (host.firstChild) host.removeChild(host.firstChild);

    const width = host.clientWidth || 300;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#131926');

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 50);
    camera.position.set(0, 1.95, 4.75);
    camera.lookAt(0, 1.45, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    host.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight('#dbeafe', '#1e293b', 1.15);
    scene.add(hemi);

    const dir = new THREE.DirectionalLight('#ffffff', 1.5);
    dir.position.set(3, 6, 4);
    dir.castShadow = true;
    scene.add(dir);

    const rim = new THREE.DirectionalLight('#38bdf8', 0.7);
    rim.position.set(-4, 3, -3);
    scene.add(rim);

    // Pedestal
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.28, 0.22, 24),
      new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.4, roughness: 0.4 })
    );
    pedestal.position.y = -0.11;
    pedestal.receiveShadow = true;
    scene.add(pedestal);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.16, 0.035, 10, 32),
      new THREE.MeshBasicMaterial({ color: '#00b06f' })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.01;
    scene.add(ring);

    const rig = createBlockyAvatar(avatar, { showNameplate: false });
    scene.add(rig.root);

    const onResize = () => {
      if (!host) return;
      const w = host.clientWidth || 300;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let prev = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min((now - prev) / 1000, 0.05);
      prev = now;
      elapsed += dt;

      if (!draggingRef.current) {
        rotYRef.current += dt * 0.45;
      }
      rig.root.rotation.y = rotYRef.current;
      animateAvatar(rig, dt, { speed: 0, time: elapsed });
      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      while (host.firstChild) host.removeChild(host.firstChild);
    };
  }, [avatar, height]);

  return (
    <div
      ref={hostRef}
      style={{
        width: '100%',
        height,
        borderRadius: 12,
        overflow: 'hidden',
        border: '1px solid rgba(255,255,255,0.1)',
        cursor: 'grab',
        position: 'relative',
      }}
      onPointerDown={(e) => {
        draggingRef.current = true;
        lastXRef.current = e.clientX;
      }}
      onPointerMove={(e) => {
        if (!draggingRef.current) return;
        const dx = e.clientX - lastXRef.current;
        lastXRef.current = e.clientX;
        rotYRef.current += dx * 0.015;
      }}
      onPointerUp={() => {
        draggingRef.current = false;
      }}
      onPointerLeave={() => {
        draggingRef.current = false;
      }}
      title="Kéo trái/phải để xoay nhân vật 3D"
    />
  );
};

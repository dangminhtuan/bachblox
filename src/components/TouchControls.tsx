import React, { useEffect, useRef, useState } from 'react';

interface VirtualJoystickProps {
  onMove: (x: number, y: number, sprint: boolean) => void;
  disabled?: boolean;
}

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({ onMove, disabled }) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false, sprint: false });

  const reset = () => {
    activePointerIdRef.current = null;
    setKnob({ x: 0, y: 0, active: false, sprint: false });
    onMove(0, 0, false);
  };

  useEffect(() => {
    if (disabled) {
      reset();
    }
  }, [disabled]);

  useEffect(() => {
    return () => {
      onMove(0, 0, false);
    };
  }, []);

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxRadius = rect.width * 0.38;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius && dist > 0) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }

    const nx = dx / maxRadius;
    const ny = dy / maxRadius;
    const mag = Math.min(1, dist / maxRadius);
    const sprint = mag >= 0.85;

    setKnob({ x: dx, y: dy, active: true, sprint });
    if (mag < 0.12) {
      onMove(0, 0, false);
    } else {
      onMove(nx, ny, sprint);
    }
  };

  return (
    <div
      ref={baseRef}
      className={`touch-joystick-base ${knob.sprint ? 'sprinting' : ''}`}
      onPointerDown={(e) => {
        if (disabled) return;
        e.stopPropagation();
        e.preventDefault();
        if (activePointerIdRef.current !== null) return;
        activePointerIdRef.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        updateFromPointer(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (disabled || e.pointerId !== activePointerIdRef.current) return;
        e.stopPropagation();
        e.preventDefault();
        updateFromPointer(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (e.pointerId !== activePointerIdRef.current) return;
        e.stopPropagation();
        reset();
      }}
      onPointerCancel={(e) => {
        if (e.pointerId !== activePointerIdRef.current) return;
        e.stopPropagation();
        reset();
      }}
    >
      <div className="touch-joystick-ring" />
      <div
        className={`touch-joystick-knob ${knob.active ? 'active' : ''}`}
        style={{
          transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))`,
        }}
      />
      {knob.sprint && <span className="touch-sprint-tag">CHẠY NHANH</span>}
    </div>
  );
};

interface TouchActionButtonProps {
  label: string;
  sublabel?: string;
  icon?: React.ReactNode;
  size?: 'lg' | 'md' | 'sm';
  color?: string;
  activeGlow?: boolean;
  disabled?: boolean;
  onPressStart?: () => void;
  onPressEnd?: () => void;
  onTap?: () => void;
}

export const TouchActionButton: React.FC<TouchActionButtonProps> = ({
  label,
  sublabel,
  icon,
  size = 'md',
  color = 'rgba(255, 255, 255, 0.16)',
  activeGlow = false,
  disabled = false,
  onPressStart,
  onPressEnd,
  onTap,
}) => {
  const pointerIdRef = useRef<number | null>(null);
  const [pressed, setPressed] = useState(false);

  return (
    <button
      type="button"
      disabled={disabled}
      className={`touch-btn touch-btn-${size} ${pressed ? 'pressed' : ''} ${activeGlow ? 'glow' : ''}`}
      style={{
        background: activeGlow ? color : undefined,
        borderColor: activeGlow ? '#fde047' : color,
      }}
      onPointerDown={(e) => {
        if (disabled) return;
        e.stopPropagation();
        e.preventDefault();
        pointerIdRef.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        setPressed(true);
        onPressStart?.();
        onTap?.();
      }}
      onPointerUp={(e) => {
        if (e.pointerId !== pointerIdRef.current) return;
        e.stopPropagation();
        pointerIdRef.current = null;
        setPressed(false);
        onPressEnd?.();
      }}
      onPointerCancel={(e) => {
        if (e.pointerId !== pointerIdRef.current) return;
        e.stopPropagation();
        pointerIdRef.current = null;
        setPressed(false);
        onPressEnd?.();
      }}
    >
      {icon && <span style={{ display: 'flex', alignItems: 'center' }}>{icon}</span>}
      <span className="touch-btn-label">{label}</span>
      {sublabel && <span className="touch-btn-sub">{sublabel}</span>}
    </button>
  );
};

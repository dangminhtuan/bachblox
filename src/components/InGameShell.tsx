import React, { useEffect, useState } from 'react';
import { Coins, Home, Maximize2, Menu, Minimize2, Play, Settings, Volume2, VolumeX } from 'lucide-react';
import { GameManifest } from '../types/platform';

interface InGameShellProps {
  manifest: GameManifest;
  coins: number;
  soundEnabled: boolean;
  isPaused: boolean;
  onTogglePause: () => void;
  onToggleSound: () => void;
  onOpenSettings: () => void;
  onExitToHub: () => void;
  children: React.ReactNode;
}

export const InGameShell: React.FC<InGameShellProps> = ({
  manifest,
  coins,
  soundEnabled,
  isPaused,
  onTogglePause,
  onToggleSound,
  onOpenSettings,
  onExitToHub,
  children,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const canFullscreen =
    typeof document !== 'undefined' && typeof document.documentElement.requestFullscreen === 'function';

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleFullscreen = () => {
    if (!canFullscreen) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    } else {
      void document.documentElement.requestFullscreen().catch(() => {});
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onTogglePause();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onTogglePause]);

  return (
    <div className="ingame-root">
      {children}

      {/* Roblox-style top-left shared controls */}
      <div className="ingame-topleft">
        <button className="hud-pill" onClick={onTogglePause} title="Mở Menu (ESC)">
          <Menu size={15} />
          <span>Menu</span>
          <span className="key-cap hide-on-compact">ESC</span>
        </button>

        <button
          className="hud-pill"
          onClick={onToggleSound}
          title="Tắt/Bật âm thanh nhanh"
          aria-label="Tắt/Bật âm thanh"
        >
          {soundEnabled ? <Volume2 size={15} color="#34d399" /> : <VolumeX size={15} color="#f87171" />}
        </button>

        {canFullscreen && (
          <button
            className="hud-pill"
            onClick={handleToggleFullscreen}
            title={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
            aria-label="Toàn màn hình"
          >
            {isFullscreen ? <Minimize2 size={15} color="#7dd3fc" /> : <Maximize2 size={15} />}
          </button>
        )}

        <div className="hud-pill" style={{ color: '#ffd44d' }}>
          <Coins size={14} />
          <span>{coins.toLocaleString('vi-VN')}</span>
        </div>
      </div>

      {/* ESC Pause Overlay */}
      {isPaused && (
        <div className="modal-backdrop" style={{ zIndex: 80 }}>
          <div className="modal-card" style={{ maxWidth: 460 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 11.5, color: manifest.accentColor, fontWeight: 700 }}>
                  ĐANG TẠM DỪNG
                </div>
                <h2 className="font-display" style={{ fontSize: 21, fontWeight: 900 }}>
                  {manifest.title}
                </h2>
              </div>
              <span className="key-cap">ESC</span>
            </div>

            <div
              style={{
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 12,
                padding: '10px 12px',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
                Phím điều khiển nhanh:
              </div>
              {manifest.controlsHint.map((hint) => (
                <div
                  key={hint.key}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: 12.5,
                    gap: 10,
                  }}
                >
                  <span className="key-cap">{hint.key}</span>
                  <span style={{ color: '#dbe4f5', textAlign: 'right' }}>{hint.label}</span>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button className="btn-play" onClick={onTogglePause}>
                <Play size={16} fill="currentColor" />
                Tiếp tục chơi
              </button>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button className="btn-secondary" onClick={onOpenSettings}>
                  <Settings size={15} />
                  Cài đặt
                </button>
                <button
                  className="btn-secondary"
                  style={{ color: '#fca5a5', borderColor: 'rgba(239,68,68,0.35)' }}
                  onClick={onExitToHub}
                >
                  <Home size={15} />
                  Về Sảnh BachBlox
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React from 'react';
import { Keyboard, Monitor, Sliders, Smartphone, Volume2, X } from 'lucide-react';
import { SettingsConfig } from '../types/platform';

interface SettingsModalProps {
  settings: SettingsConfig;
  onUpdate: (patch: Partial<SettingsConfig>) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ settings, onUpdate, onClose }) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <Sliders size={19} color="#38bdf8" />
            <h2 className="font-display" style={{ fontSize: 19, fontWeight: 800 }}>
              Cài Đặt BachBlox
            </h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Đóng">
            <X size={16} />
          </button>
        </div>

        {/* Sound */}
        <div
          style={{
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 12,
            padding: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Volume2 size={17} color="#00d285" />
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 700 }}>Âm thanh &amp; Hiệu ứng</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                  Tiếng sút bóng, chặt cây, còi và gõ phím cơ
                </div>
              </div>
            </div>
            <button
              className={`toggle-switch ${settings.soundEnabled ? 'on' : ''}`}
              onClick={() => onUpdate({ soundEnabled: !settings.soundEnabled })}
              aria-label="Bật/Tắt âm thanh"
            >
              <span className="toggle-knob" />
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)', minWidth: 68 }}>
              Âm lượng
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.volume * 100)}
              onChange={(e) => onUpdate({ volume: Number(e.target.value) / 100 })}
              style={{ flex: 1, accentColor: '#00b06f' }}
            />
            <span style={{ fontSize: 12, fontWeight: 700, minWidth: 36, textAlign: 'right' }}>
              {Math.round(settings.volume * 100)}%
            </span>
          </div>

          <div className="tip-banner">
            💡 <strong>Mẹo nhanh:</strong> Khi đang chơi bất kỳ game nào, bấm trực tiếp biểu tượng{' '}
            <strong>🔊 Loa</strong> ở góc trên bên trái để tắt/bật tiếng tức thì!
          </div>
        </div>

        {/* Typing Keyboard Hint */}
        <div
          style={{
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 12,
            padding: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 9,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Keyboard size={17} color="#60a5fa" />
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 700 }}>Bàn phím gợi ý (Đua Bàn Phím)</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                  Phát sáng phím tiếp theo giúp liếc nhanh vị trí ngón tay
                </div>
              </div>
            </div>
            <button
              className={`toggle-switch ${settings.showTypingKeyboardHint ? 'on' : ''}`}
              onClick={() => onUpdate({ showTypingKeyboardHint: !settings.showTypingKeyboardHint })}
              aria-label="Bật/Tắt bàn phím gợi ý"
            >
              <span className="toggle-knob" />
            </button>
          </div>
          <div className="tip-banner">
            💡 <strong>Mẹo nhanh:</strong> Bấm phím <span className="key-cap">Tab</span> ngay trên đường đua để ẩn hoặc hiện bàn phím gợi ý tức thì mà không cần mở Cài đặt!
          </div>
        </div>

        {/* Touch Controls Mode */}
        <div
          style={{
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 12,
            padding: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 9,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Smartphone size={17} color="#34d399" />
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 700 }}>Tay cầm cảm ứng (Điện thoại / Tablet)</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                  Joystick di chuyển + cụm nút hành động trên màn hình
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 5 }}>
              <button
                className={`filter-pill ${settings.touchControls === 'auto' ? 'active' : ''}`}
                onClick={() => onUpdate({ touchControls: 'auto' })}
              >
                Tự động
              </button>
              <button
                className={`filter-pill ${settings.touchControls === 'on' ? 'active' : ''}`}
                onClick={() => onUpdate({ touchControls: 'on' })}
              >
                Luôn bật
              </button>
              <button
                className={`filter-pill ${settings.touchControls === 'off' ? 'active' : ''}`}
                onClick={() => onUpdate({ touchControls: 'off' })}
              >
                Tắt
              </button>
            </div>
          </div>
          <div className="tip-banner">
            💡 <strong>Mẹo nhanh:</strong> Kéo Joystick sát mép ngoài để tự động chạy nhanh (Sprint). Nếu dùng Tablet gắn bàn phím rời, chọn <strong>Tắt</strong> để màn hình thoáng hơn.
          </div>
        </div>

        {/* Graphics & Camera */}
        <div
          style={{
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 12,
            padding: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Monitor size={17} color="#f5b700" />
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 700 }}>Chất lượng đồ họa 3D</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                  Chọn "Vừa" nếu máy chạy mượt hơn ở 60 FPS
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                className={`filter-pill ${settings.graphicsQuality === 'medium' ? 'active' : ''}`}
                onClick={() => onUpdate({ graphicsQuality: 'medium' })}
              >
                Vừa
              </button>
              <button
                className={`filter-pill ${settings.graphicsQuality === 'high' ? 'active' : ''}`}
                onClick={() => onUpdate({ graphicsQuality: 'high' })}
              >
                Cao
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)', minWidth: 115 }}>
              Độ nhạy camera
            </span>
            <input
              type="range"
              min={50}
              max={200}
              value={Math.round(settings.cameraSensitivity * 100)}
              onChange={(e) => onUpdate({ cameraSensitivity: Number(e.target.value) / 100 })}
              style={{ flex: 1, accentColor: '#3b82f6' }}
            />
            <span style={{ fontSize: 12, fontWeight: 700, minWidth: 38, textAlign: 'right' }}>
              {settings.cameraSensitivity.toFixed(1)}x
            </span>
          </div>
        </div>

        <button className="btn-play" onClick={onClose}>
          Lưu &amp; Đóng
        </button>
      </div>
    </div>
  );
};

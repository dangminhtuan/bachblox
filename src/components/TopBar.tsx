import React from 'react';
import { Compass, Coins, Settings, Trophy, UserCheck } from 'lucide-react';
import { AvatarConfig } from '../types/platform';

export type HubTab = 'discover' | 'avatar' | 'stats';

interface TopBarProps {
  activeTab: HubTab;
  onSelectTab: (tab: HubTab) => void;
  coins: number;
  avatar: AvatarConfig;
  onOpenSettings: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  coins,
  avatar,
  onOpenSettings,
}) => {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          className="brand-btn"
          onClick={() => onSelectTab('discover')}
          title="Về trang chủ BachBlox"
        >
          <span className="brand-cube">B</span>
          <span>
            Bach<span style={{ color: '#00d285' }}>Blox</span>
          </span>
        </button>

        <nav className="nav-pills" aria-label="Điều hướng chính">
          <button
            className={`nav-pill ${activeTab === 'discover' ? 'active' : ''}`}
            onClick={() => onSelectTab('discover')}
          >
            <Compass size={15} />
            Khám Phá
          </button>
          <button
            className={`nav-pill ${activeTab === 'avatar' ? 'active' : ''}`}
            onClick={() => onSelectTab('avatar')}
          >
            <UserCheck size={15} />
            Nhân Vật &amp; Shop
          </button>
          <button
            className={`nav-pill ${activeTab === 'stats' ? 'active' : ''}`}
            onClick={() => onSelectTab('stats')}
          >
            <Trophy size={15} />
            Thành Tích
          </button>
        </nav>
      </div>

      <div className="topbar-right">
        <button
          className="user-pill"
          onClick={() => onSelectTab('avatar')}
          title="Tùy chỉnh nhân vật"
        >
          <span
            style={{
              width: 20,
              height: 20,
              borderRadius: 6,
              background: avatar.shirtColor,
              border: `2px solid ${avatar.skinColor}`,
              display: 'inline-block',
            }}
          />
          <span>{avatar.name}</span>
        </button>

        <div className="coin-pill" title="Xu B-Coins dùng chung mọi game">
          <Coins size={15} />
          <span>{coins.toLocaleString('vi-VN')}</span>
        </div>

        <button
          className="icon-btn"
          onClick={onOpenSettings}
          title="Cài đặt (Âm thanh, Đồ họa, Bàn phím)"
          aria-label="Mở Cài đặt"
        >
          <Settings size={17} />
        </button>
      </div>
    </header>
  );
};

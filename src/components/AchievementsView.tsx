import React from 'react';
import { Award, Flame, Gamepad2, Keyboard, Moon, Trophy } from 'lucide-react';
import { AvatarConfig, PlayerStats } from '../types/platform';

interface AchievementsViewProps {
  stats: PlayerStats;
  coins: number;
  ownedCount: number;
  totalItems: number;
  avatar: AvatarConfig;
}

export const AchievementsView: React.FC<AchievementsViewProps> = ({
  stats,
  coins,
  ownedCount,
  totalItems,
  avatar,
}) => {
  const badges = [
    {
      title: 'Vua Sân Cỏ',
      desc: 'Thắng ít nhất 1 trận Siêu FIFA Blox',
      done: stats.fifaWins >= 1,
      progress: `${stats.fifaWins}/1 trận thắng`,
      icon: '⚽',
    },
    {
      title: 'Chân Sút Vàng',
      desc: 'Ghi tổng cộng 5 bàn thắng ở Siêu FIFA Blox',
      done: stats.fifaGoals >= 5,
      progress: `${stats.fifaGoals}/5 bàn`,
      icon: '🔥',
    },
    {
      title: 'Chiến Binh Rừng Đêm',
      desc: 'Sống sót qua Đêm 5 trong 99 Đêm Trong Rừng',
      done: stats.forestBestNight >= 5,
      progress: `Đêm cao nhất: ${stats.forestBestNight}/5`,
      icon: '🌲',
    },
    {
      title: 'Tay Gõ Thần Sầu',
      desc: 'Đạt tốc độ 45 WPM ở Đua Bàn Phím Siêu Tốc',
      done: stats.typeBestWpm >= 45,
      progress: `${stats.typeBestWpm}/45 WPM`,
      icon: '⌨️',
    },
    {
      title: 'Nhà Vô Địch Đường Đua',
      desc: 'Về nhất 3 lần trong Đua Bàn Phím',
      done: stats.typeWins >= 3,
      progress: `${stats.typeWins}/3 lần hạng 1`,
      icon: '🥇',
    },
    {
      title: 'Tín Đồ Thời Trang',
      desc: 'Sở hữu ít nhất 8 vật phẩm tại Shop BachBlox',
      done: ownedCount >= 8,
      progress: `${ownedCount}/${totalItems} món`,
      icon: '👑',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="hub-banner">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: 'rgba(245, 183, 0, 0.16)',
              display: 'grid',
              placeItems: 'center',
              color: '#f5b700',
            }}
          >
            <Trophy size={22} />
          </div>
          <div>
            <h1 className="font-display" style={{ fontSize: 20, fontWeight: 900 }}>
              Hồ Sơ Thành Tích — {avatar.name}
            </h1>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              Đã chơi {stats.gamesPlayed} lượt • Đang có {coins.toLocaleString('vi-VN')} B-Coins •{' '}
              {ownedCount}/{totalItems} vật phẩm
            </p>
          </div>
        </div>
      </div>

      {/* Stat summary row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
          gap: 10,
        }}
      >
        <div className="panel-card" style={{ padding: 12, gap: 4 }}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', gap: 6, alignItems: 'center' }}>
            <Flame size={14} color="#00d285" /> Thắng FIFA / Bàn thắng
          </div>
          <div className="font-display" style={{ fontSize: 22, fontWeight: 900 }}>
            {stats.fifaWins} <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>({stats.fifaGoals} bàn)</span>
          </div>
        </div>

        <div className="panel-card" style={{ padding: 12, gap: 4 }}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', gap: 6, alignItems: 'center' }}>
            <Moon size={14} color="#f59e0b" /> Rừng Sinh Tồn Cao Nhất
          </div>
          <div className="font-display" style={{ fontSize: 22, fontWeight: 900 }}>
            Đêm {stats.forestBestNight} <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>/ 99</span>
          </div>
        </div>

        <div className="panel-card" style={{ padding: 12, gap: 4 }}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', gap: 6, alignItems: 'center' }}>
            <Keyboard size={14} color="#3b82f6" /> Tốc Độ Gõ Kỷ Lục
          </div>
          <div className="font-display" style={{ fontSize: 22, fontWeight: 900 }}>
            {stats.typeBestWpm} WPM <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>({stats.typeWins} 🏆)</span>
          </div>
        </div>

        <div className="panel-card" style={{ padding: 12, gap: 4 }}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', gap: 6, alignItems: 'center' }}>
            <Gamepad2 size={14} color="#a78bfa" /> Tổng Số Trận Đã Chơi
          </div>
          <div className="font-display" style={{ fontSize: 22, fontWeight: 900 }}>
            {stats.gamesPlayed} trận
          </div>
        </div>
      </div>

      {/* Badges */}
      <div className="panel-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 800, fontSize: 15 }}>
          <Award size={17} color="#f5b700" /> Huy Hiệu Vũ Trụ BachBlox
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
            gap: 10,
          }}
        >
          {badges.map((b) => (
            <div
              key={b.title}
              style={{
                background: b.done ? 'rgba(0, 176, 111, 0.1)' : 'var(--bg-secondary)',
                border: b.done
                  ? '1px solid rgba(0, 176, 111, 0.45)'
                  : '1px solid var(--border-subtle)',
                borderRadius: 12,
                padding: 12,
                display: 'flex',
                gap: 10,
                alignItems: 'center',
              }}
            >
              <span style={{ fontSize: 26 }}>{b.icon}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13.5, fontWeight: 800, color: b.done ? '#34d399' : '#fff' }}>
                  {b.title} {b.done ? '✓' : ''}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{b.desc}</div>
                <div style={{ fontSize: 11, fontWeight: 700, marginTop: 3, color: b.done ? '#6ee7b7' : '#94a3b8' }}>
                  {b.progress}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

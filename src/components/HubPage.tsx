import React, { useMemo, useState } from 'react';
import { Gift, Layers, Play, Search, Sparkles, UserCheck } from 'lucide-react';
import { GAME_MANIFESTS } from '../games/manifests';
import { AvatarConfig, ForestSaveData, GameCategory, PlayerStats } from '../types/platform';

interface HubPageProps {
  avatar: AvatarConfig;
  stats: PlayerStats;
  forestSave: ForestSaveData | null;
  canClaimDailyBonus: boolean;
  onClaimDailyBonus: () => void;
  onLaunchGame: (gameId: string) => void;
  onGoToAvatar: () => void;
}

const CATEGORIES: ('Tất cả' | GameCategory)[] = ['Tất cả', 'Thể thao', 'Sinh tồn', 'Tốc độ'];

function renderGameCoverSvg(gameId: string) {
  if (gameId === 'super-fifa') {
    return (
      <svg viewBox="0 0 400 180" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="fifaBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0f5132" />
            <stop offset="55%" stopColor="#198754" />
            <stop offset="100%" stopColor="#0b2e1f" />
          </linearGradient>
        </defs>
        <rect width="400" height="180" fill="url(#fifaBg)" />
        {/* Pitch stripes & circle */}
        <rect x="0" y="0" width="80" height="180" fill="rgba(255,255,255,0.04)" />
        <rect x="160" y="0" width="80" height="180" fill="rgba(255,255,255,0.04)" />
        <rect x="320" y="0" width="80" height="180" fill="rgba(255,255,255,0.04)" />
        <line x1="200" y1="0" x2="200" y2="180" stroke="rgba(255,255,255,0.3)" strokeWidth="3" />
        <circle cx="200" cy="95" r="46" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="3" />
        {/* Goal frame */}
        <rect x="290" y="38" width="90" height="82" fill="rgba(255,255,255,0.08)" stroke="#fff" strokeWidth="4" rx="4" />
        {/* Fire trail + soccer ball */}
        <path d="M55 120 Q150 92 252 72" stroke="#f97316" strokeWidth="18" strokeLinecap="round" fill="none" opacity="0.55" />
        <path d="M85 114 Q165 92 252 72" stroke="#fde047" strokeWidth="8" strokeLinecap="round" fill="none" opacity="0.85" />
        <circle cx="256" cy="71" r="21" fill="#ffffff" stroke="#111827" strokeWidth="3" />
        <polygon points="256,57 265,64 261,76 250,76 247,64" fill="#111827" />
        {/* Blocky striker */}
        <rect x="92" y="76" width="28" height="32" rx="4" fill="#3b82f6" />
        <rect x="95" y="50" width="22" height="22" rx="4" fill="#f6c492" />
        <rect x="94" y="108" width="11" height="26" rx="2" fill="#1e293b" />
        <rect x="108" y="102" width="11" height="26" rx="2" fill="#1e293b" transform="rotate(-35 112 108)" />
        <text x="22" y="158" fill="#ffffff" fontWeight="900" fontSize="22" fontFamily="Outfit, sans-serif">
          SIÊU SÚT 3v3
        </text>
      </svg>
    );
  }

  if (gameId === 'forest-99') {
    return (
      <svg viewBox="0 0 400 180" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="forestBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#090d1a" />
            <stop offset="65%" stopColor="#13222b" />
            <stop offset="100%" stopColor="#1c1917" />
          </linearGradient>
          <radialGradient id="fireGlow" cx="50%" cy="68%" r="42%">
            <stop offset="0%" stopColor="#f97316" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="400" height="180" fill="url(#forestBg)" />
        <circle cx="330" cy="36" r="20" fill="#fef3c7" opacity="0.9" />
        {/* Pine silhouettes */}
        <polygon points="45,140 72,48 99,140" fill="#0f291e" />
        <polygon points="90,145 112,72 134,145" fill="#143627" />
        <polygon points="315,145 342,52 369,145" fill="#0f291e" />
        {/* Deer Monster glowing red eyes in dark */}
        <path d="M312 62 L302 44 M312 62 L322 46 M336 62 L328 46 M336 62 L346 44" stroke="#7f1d1d" strokeWidth="3" strokeLinecap="round" />
        <circle cx="316" cy="74" r="4" fill="#ef4444" />
        <circle cx="332" cy="74" r="4" fill="#ef4444" />
        {/* Campfire glow & flames */}
        <rect width="400" height="180" fill="url(#fireGlow)" />
        <rect x="172" y="132" width="56" height="12" rx="4" fill="#78350f" transform="rotate(-8 200 138)" />
        <rect x="172" y="132" width="56" height="12" rx="4" fill="#5c280a" transform="rotate(8 200 138)" />
        <polygon points="200,72 222,130 178,130" fill="#f97316" />
        <polygon points="200,90 214,130 186,130" fill="#fde047" />
        <text x="22" y="160" fill="#fed7aa" fontWeight="900" fontSize="22" fontFamily="Outfit, sans-serif">
          SINH TỒN 99 ĐÊM
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 400 180" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="typeBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e1b4b" />
          <stop offset="55%" stopColor="#1d4ed8" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
      </defs>
      <rect width="400" height="180" fill="url(#typeBg)" />
      {/* 4 perspective racing lanes */}
      <polygon points="65,180 155,70 245,70 335,180" fill="#0f172a" opacity="0.85" />
      <line x1="155" y1="180" x2="185" y2="70" stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="8 6" />
      <line x1="245" y1="180" x2="215" y2="70" stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="8 6" />
      {/* Floating keycaps */}
      <rect x="52" y="34" width="42" height="38" rx="7" fill="#00b06f" stroke="#6ee7b7" strokeWidth="2" />
      <text x="73" y="59" textAnchor="middle" fill="#fff" fontWeight="900" fontSize="19">A</text>
      <rect x="104" y="28" width="42" height="38" rx="7" fill="#3b82f6" stroke="#93c5fd" strokeWidth="2" />
      <text x="125" y="53" textAnchor="middle" fill="#fff" fontWeight="900" fontSize="19">S</text>
      <rect x="156" y="34" width="42" height="38" rx="7" fill="#f59e0b" stroke="#fde68a" strokeWidth="2" />
      <text x="177" y="59" textAnchor="middle" fill="#111" fontWeight="900" fontSize="19">D</text>
      <rect x="210" y="30" width="95" height="38" rx="7" fill="rgba(255,255,255,0.14)" stroke="#fff" strokeWidth="2" />
      <text x="257" y="55" textAnchor="middle" fill="#fde047" fontWeight="900" fontSize="14">NITRO x3</text>
      {/* Nitro runner */}
      <rect x="186" y="102" width="26" height="28" rx="4" fill="#38bdf8" />
      <rect x="189" y="79" width="20" height="20" rx="4" fill="#f6c492" />
      <text x="22" y="160" fill="#bfdbfe" fontWeight="900" fontSize="22" fontFamily="Outfit, sans-serif">
        ĐUA PHÍM WPM
      </text>
    </svg>
  );
}

export const HubPage: React.FC<HubPageProps> = ({
  avatar,
  stats,
  forestSave,
  canClaimDailyBonus,
  onClaimDailyBonus,
  onLaunchGame,
  onGoToAvatar,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'Tất cả' | GameCategory>('Tất cả');

  // Stable live player counts per session
  const onlineCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const g of GAME_MANIFESTS) {
      const [min, max] = g.playersOnlineRange;
      map[g.id] = Math.round(min + Math.random() * (max - min));
    }
    return map;
  }, []);

  const filteredGames = GAME_MANIFESTS.filter((g) => {
    const matchCat = category === 'Tất cả' || g.category === category;
    const q = search.trim().toLowerCase();
    const matchText =
      !q ||
      g.title.toLowerCase().includes(q) ||
      g.subtitle.toLowerCase().includes(q) ||
      g.category.toLowerCase().includes(q);
    return matchCat && matchText;
  });

  const getPersonalBadge = (id: string) => {
    if (id === 'super-fifa') {
      return stats.fifaWins > 0 ? `🏆 ${stats.fifaWins} Thắng • ${stats.fifaGoals} Bàn` : 'Mới • Đấu 3v3 AI';
    }
    if (id === 'forest-99') {
      if (forestSave && forestSave.night > 1) {
        return `💾 Đang lưu: Đêm ${forestSave.night}/99`;
      }
      return stats.forestBestNight > 0 ? `🌙 Kỷ lục: Đêm ${stats.forestBestNight}` : 'Mới • Có lưu tự động';
    }
    if (id === 'type-race') {
      return stats.typeBestWpm > 0 ? `⚡ Kỷ lục: ${stats.typeBestWpm} WPM` : 'Mới • Đo tốc độ gõ';
    }
    return '';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Compact Welcome & Daily Bonus Banner */}
      <div className="hub-banner">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: avatar.shirtColor,
              border: `3px solid ${avatar.skinColor}`,
              display: 'grid',
              placeItems: 'center',
              fontSize: 20,
              boxShadow: '0 6px 18px rgba(0,0,0,0.35)',
            }}
          >
            {avatar.hat === 'crown'
              ? '👑'
              : avatar.hat === 'wizard'
              ? '🧙'
              : avatar.hat === 'headphones'
              ? '🎧'
              : '😎'}
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h1 className="font-display" style={{ fontSize: 19, fontWeight: 900 }}>
                Chào mừng {avatar.name} đến với BachBlox!
              </h1>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: 99,
                  background: 'rgba(0,176,111,0.16)',
                  color: '#34d399',
                }}
              >
                3 Thế Giới 3D Sẵn Sàng
              </span>
            </div>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
              Chọn bất kỳ tựa game nào bên dưới để vào chơi ngay bằng nhân vật của bạn và cày B-Coins mở khóa đồ!
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn-secondary" onClick={onGoToAvatar}>
            <UserCheck size={15} />
            Đổi đồ Avatar
          </button>
          <button
            className="btn-gold"
            disabled={!canClaimDailyBonus}
            onClick={onClaimDailyBonus}
            title={canClaimDailyBonus ? 'Nhận quà mỗi ngày' : 'Hôm nay đã nhận quà'}
          >
            <Gift size={15} />
            {canClaimDailyBonus ? 'Nhận Quà Ngày (+100 Xu)' : 'Đã nhận quà hôm nay ✓'}
          </button>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="hub-toolbar">
        <div className="search-box">
          <Search size={15} color="#9ba6bc" />
          <input
            type="text"
            placeholder="Tìm game (FIFA, 99 Đêm, Bàn phím...)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="filter-pills">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              className={`filter-pill ${category === cat ? 'active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Main Game Grid */}
      {filteredGames.length === 0 ? (
        <div className="panel-card" style={{ textAlign: 'center', padding: 32 }}>
          <div style={{ fontSize: 15, fontWeight: 700 }}>Không tìm thấy game phù hợp</div>
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
            Thử xóa từ khóa tìm kiếm hoặc chọn mục "Tất cả".
          </div>
        </div>
      ) : (
        <div className="games-grid">
          {filteredGames.map((game) => (
            <article key={game.id} className="game-card">
              <div className="game-cover">
                {renderGameCoverSvg(game.id)}
                <div className="game-live-badge">
                  <span
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: '50%',
                      background: '#22c55e',
                      display: 'inline-block',
                    }}
                  />
                  <span>{(onlineCounts[game.id] / 1000).toFixed(1)}K đang chơi</span>
                </div>
                <div className="game-cat-badge">{game.category}</div>
              </div>

              <div className="game-body">
                <div>
                  <h2 className="font-display" style={{ fontSize: 18, fontWeight: 900 }}>
                    {game.title}
                  </h2>
                  <div style={{ fontSize: 12, fontWeight: 600, color: game.accentColor, marginTop: 1 }}>
                    {game.subtitle}
                  </div>
                </div>

                <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.42 }}>
                  {game.description}
                </p>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  {game.tags.map((tag) => (
                    <span
                      key={tag}
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        padding: '2px 7px',
                        borderRadius: 6,
                        background: 'rgba(255,255,255,0.06)',
                        color: '#cbd5e1',
                      }}
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <div
                  style={{
                    fontSize: 11.5,
                    fontWeight: 700,
                    color: '#fde68a',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <Sparkles size={13} />
                  {getPersonalBadge(game.id)}
                </div>

                <button className="btn-play" onClick={() => onLaunchGame(game.id)}>
                  <Play size={16} fill="currentColor" />
                  CHƠI NGAY
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Compact Extensible Platform Footer Strip */}
      <div
        style={{
          background: 'rgba(255,255,255,0.03)',
          border: '1px dashed rgba(255,255,255,0.12)',
          borderRadius: 12,
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
          fontSize: 12,
          color: 'var(--text-secondary)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Layers size={15} color="#38bdf8" />
          <span>
            <strong style={{ color: '#fff' }}>Kiến trúc vũ trụ mở rộng:</strong> Sẵn sàng cắm thêm hàng loạt game mới như{' '}
            <em>🌈 Obby Tháp Cầu Vồng</em>, <em>🏎️ Đua Xe Siêu Tốc</em>, <em>🏴‍☠️ Blox Fruits Mini</em>...
          </span>
        </div>
        <span>Dùng chung 1 Avatar • 1 Ví Xu • 1 Kho Đồ</span>
      </div>
    </div>
  );
};

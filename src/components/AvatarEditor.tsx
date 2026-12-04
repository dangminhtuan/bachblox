import React, { useState } from 'react';
import { Check, Coins, Dices, Sparkles } from 'lucide-react';
import { AvatarPreview3D } from '../engine/AvatarPreview3D';
import { COLOR_PALETTE, SHOP_ITEMS, SKIN_PALETTE } from '../store/usePlatformStore';
import { AvatarConfig, ShopItem } from '../types/platform';

interface AvatarEditorProps {
  avatar: AvatarConfig;
  coins: number;
  ownedIds: string[];
  onUpdateAvatar: (patch: Partial<AvatarConfig>) => void;
  onBuyItem: (item: ShopItem) => { ok: boolean; message: string };
}

type EditorTab = 'colors' | 'hat' | 'backAccessory' | 'pet';

export const AvatarEditor: React.FC<AvatarEditorProps> = ({
  avatar,
  coins,
  ownedIds,
  onUpdateAvatar,
  onBuyItem,
}) => {
  const [tab, setTab] = useState<EditorTab>('colors');
  const [notice, setNotice] = useState<string>('');

  const handleRandomize = () => {
    const ownedHats = SHOP_ITEMS.filter((i) => i.category === 'hat' && ownedIds.includes(i.id));
    const ownedBack = SHOP_ITEMS.filter(
      (i) => i.category === 'backAccessory' && ownedIds.includes(i.id)
    );
    const ownedPets = SHOP_ITEMS.filter((i) => i.category === 'pet' && ownedIds.includes(i.id));

    onUpdateAvatar({
      skinColor: SKIN_PALETTE[Math.floor(Math.random() * SKIN_PALETTE.length)],
      shirtColor: COLOR_PALETTE[Math.floor(Math.random() * COLOR_PALETTE.length)],
      pantsColor: COLOR_PALETTE[Math.floor(Math.random() * COLOR_PALETTE.length)],
      hat: (ownedHats[Math.floor(Math.random() * ownedHats.length)]?.value ?? 'none') as AvatarConfig['hat'],
      backAccessory: (ownedBack[Math.floor(Math.random() * ownedBack.length)]?.value ??
        'none') as AvatarConfig['backAccessory'],
      pet: (ownedPets[Math.floor(Math.random() * ownedPets.length)]?.value ?? 'none') as AvatarConfig['pet'],
    });
    setNotice('Đã phối đồ ngẫu nhiên từ kho của bạn!');
  };

  const handleItemAction = (item: ShopItem) => {
    const res = onBuyItem(item);
    setNotice(res.message);
  };

  const filteredItems = SHOP_ITEMS.filter((i) => i.category === tab);

  return (
    <div className="avatar-layout">
      {/* Left 3D Preview Card */}
      <div className="panel-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 className="font-display" style={{ fontSize: 17, fontWeight: 800 }}>
            Nhân Vật 3D Dùng Chung
          </h2>
          <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>Kéo để xoay</span>
        </div>

        <AvatarPreview3D avatar={avatar} height={272} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>
            Tên hiển thị trên đầu nhân vật
          </label>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              type="text"
              maxLength={16}
              value={avatar.name}
              onChange={(e) => onUpdateAvatar({ name: e.target.value })}
              placeholder="Nhập tên..."
              style={{
                flex: 1,
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-strong)',
                borderRadius: 9,
                padding: '8px 11px',
                fontSize: 13.5,
                fontWeight: 700,
                outline: 'none',
              }}
            />
            <button
              className="btn-secondary"
              onClick={handleRandomize}
              title="Phối ngẫu nhiên đồ đang sở hữu"
            >
              <Dices size={15} />
              Phối nhanh
            </button>
          </div>
        </div>
      </div>

      {/* Right Wardrobe & Shop */}
      <div className="panel-card" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div className="filter-pills">
              <button
                className={`filter-pill ${tab === 'colors' ? 'active' : ''}`}
                onClick={() => setTab('colors')}
              >
                🎨 Màu Sắc
              </button>
              <button
                className={`filter-pill ${tab === 'hat' ? 'active' : ''}`}
                onClick={() => setTab('hat')}
              >
                👑 Mũ
              </button>
              <button
                className={`filter-pill ${tab === 'backAccessory' ? 'active' : ''}`}
                onClick={() => setTab('backAccessory')}
              >
                🪽 Phụ Kiện Lưng
              </button>
              <button
                className={`filter-pill ${tab === 'pet' ? 'active' : ''}`}
                onClick={() => setTab('pet')}
              >
                🐉 Thú Cưng
              </button>
            </div>

            <div className="coin-pill">
              <Coins size={14} />
              <span>{coins.toLocaleString('vi-VN')} Xu</span>
            </div>
          </div>

          {notice && (
            <div
              style={{
                background: 'rgba(59, 130, 246, 0.14)',
                border: '1px solid rgba(59, 130, 246, 0.35)',
                borderRadius: 9,
                padding: '7px 11px',
                fontSize: 12.5,
                fontWeight: 600,
                color: '#dbeafe',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Sparkles size={14} />
              {notice}
            </div>
          )}

          {tab === 'colors' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 4 }}>
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 7 }}>Màu Da</div>
                <div className="swatch-grid">
                  {SKIN_PALETTE.map((hex) => (
                    <button
                      key={hex}
                      className={`swatch-btn ${avatar.skinColor === hex ? 'selected' : ''}`}
                      style={{ background: hex }}
                      onClick={() => onUpdateAvatar({ skinColor: hex })}
                      aria-label={`Chọn màu da ${hex}`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 7 }}>Màu Áo</div>
                <div className="swatch-grid">
                  {COLOR_PALETTE.map((hex) => (
                    <button
                      key={hex}
                      className={`swatch-btn ${avatar.shirtColor === hex ? 'selected' : ''}`}
                      style={{ background: hex }}
                      onClick={() => onUpdateAvatar({ shirtColor: hex })}
                      aria-label={`Chọn màu áo ${hex}`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 7 }}>Màu Quần</div>
                <div className="swatch-grid">
                  {COLOR_PALETTE.map((hex) => (
                    <button
                      key={hex}
                      className={`swatch-btn ${avatar.pantsColor === hex ? 'selected' : ''}`}
                      style={{ background: hex }}
                      onClick={() => onUpdateAvatar({ pantsColor: hex })}
                      aria-label={`Chọn màu quần ${hex}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="shop-grid">
              {filteredItems.map((item) => {
                const owned = ownedIds.includes(item.id);
                const equipped = avatar[item.category] === item.value;
                return (
                  <div key={item.id} className={`shop-card ${equipped ? 'equipped' : ''}`}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 26 }}>{item.icon}</span>
                      {equipped ? (
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            color: '#34d399',
                            background: 'rgba(16,185,129,0.14)',
                            padding: '2px 7px',
                            borderRadius: 99,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3,
                          }}
                        >
                          <Check size={11} /> Đang đeo
                        </span>
                      ) : owned ? (
                        <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)' }}>
                          Đã sở hữu
                        </span>
                      ) : null}
                    </div>
                    <div style={{ fontSize: 13.5, fontWeight: 700 }}>{item.name}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.35, flex: 1 }}>
                      {item.description}
                    </div>
                    {equipped ? (
                      <button className="btn-secondary" disabled style={{ opacity: 0.7, fontSize: 12 }}>
                        Đang sử dụng
                      </button>
                    ) : owned ? (
                      <button
                        className="btn-secondary"
                        style={{ fontSize: 12 }}
                        onClick={() => handleItemAction(item)}
                      >
                        Trang bị ngay
                      </button>
                    ) : (
                      <button
                        className="btn-gold"
                        disabled={coins < item.price}
                        onClick={() => handleItemAction(item)}
                      >
                        <Coins size={13} /> Mua {item.price} Xu
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="tip-banner" style={{ marginTop: 8 }}>
          ✨ Mọi trang phục, mũ, cánh và thú cưng bạn mặc ở đây sẽ xuất hiện đồng bộ trong{' '}
          <strong>Siêu FIFA Blox</strong>, <strong>99 Đêm Trong Rừng</strong> và{' '}
          <strong>Đua Bàn Phím</strong>!
        </div>
      </div>
    </div>
  );
};

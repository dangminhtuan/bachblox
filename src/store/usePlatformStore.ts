import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AvatarConfig,
  ForestSaveData,
  PlayerStats,
  SettingsConfig,
  ShopItem,
} from '../types/platform';
import { soundEngine } from '../audio/soundEngine';

const STORAGE_KEY = 'bachblox_save_v1';

export const SKIN_PALETTE = [
  '#f6c492',
  '#ffdbac',
  '#e0ac69',
  '#c68642',
  '#8d5524',
  '#93c5fd',
  '#a7f3d0',
  '#fde047',
];

export const COLOR_PALETTE = [
  '#ef4444',
  '#f97316',
  '#eab308',
  '#10b981',
  '#06b6d4',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
  '#1e293b',
  '#f8fafc',
];

export const SHOP_ITEMS: ShopItem[] = [
  // Hats
  {
    id: 'hat_none',
    category: 'hat',
    value: 'none',
    name: 'Không đội mũ',
    price: 0,
    icon: '🧑',
    description: 'Kiểu tóc vuông cổ điển',
  },
  {
    id: 'hat_cap',
    category: 'hat',
    value: 'cap',
    name: 'Mũ Lưỡi Trai Xanh',
    price: 0,
    icon: '🧢',
    description: 'Mặc định năng động chuẩn Roblox',
  },
  {
    id: 'hat_headphones',
    category: 'hat',
    value: 'headphones',
    name: 'Tai Nghe Gaming RGB',
    price: 120,
    icon: '🎧',
    description: 'Tăng khí chất pro-player khi đua phím',
  },
  {
    id: 'hat_viking',
    category: 'hat',
    value: 'viking',
    name: 'Mũ Chiến Binh Sừng',
    price: 180,
    icon: '🛡️',
    description: 'Bản lĩnh sinh tồn 99 đêm trong rừng',
  },
  {
    id: 'hat_wizard',
    category: 'hat',
    value: 'wizard',
    name: 'Nón Phù Thủy Sao',
    price: 240,
    icon: '🧙',
    description: 'Phép thuật cho những cú Siêu Sút',
  },
  {
    id: 'hat_crown',
    category: 'hat',
    value: 'crown',
    name: 'Vương Miện Hoàng Kim',
    price: 400,
    icon: '👑',
    description: 'Biểu tượng nhà vô địch BachBlox',
  },

  // Back Accessories
  {
    id: 'back_none',
    category: 'backAccessory',
    value: 'none',
    name: 'Lưng Trống',
    price: 0,
    icon: '👕',
    description: 'Gọn nhẹ tối đa',
  },
  {
    id: 'back_backpack',
    category: 'backAccessory',
    value: 'backpack',
    name: 'Ba Lô Thám Hiểm',
    price: 0,
    icon: '🎒',
    description: 'Sẵn sàng mang theo mọi chuyến phiêu lưu',
  },
  {
    id: 'back_cape',
    category: 'backAccessory',
    value: 'cape',
    name: 'Áo Choàng Anh Hùng',
    price: 150,
    icon: '🦸',
    description: 'Bay phấp phới khi chạy tốc độ cao',
  },
  {
    id: 'back_jetpack',
    category: 'backAccessory',
    value: 'jetpack',
    name: 'Tên Lửa Phản Lực',
    price: 280,
    icon: '🚀',
    description: 'Động cơ đôi chuẩn khoa học viễn tưởng',
  },
  {
    id: 'back_wings',
    category: 'backAccessory',
    value: 'wings',
    name: 'Đôi Cánh Thiên Thần',
    price: 350,
    icon: '🪽',
    description: 'Vỗ cánh rực rỡ trên mọi đấu trường 3D',
  },

  // Pets
  {
    id: 'pet_none',
    category: 'pet',
    value: 'none',
    name: 'Không có Pet',
    price: 0,
    icon: '🚫',
    description: 'Đi một mình',
  },
  {
    id: 'pet_doge',
    category: 'pet',
    value: 'doge',
    name: 'Chó Vuông Doge',
    price: 200,
    icon: '🐕',
    description: 'Lơ lửng theo sát cổ vũ bạn mọi lúc',
  },
  {
    id: 'pet_dragon',
    category: 'pet',
    value: 'dragon',
    name: 'Rồng Con Lửa Đỏ',
    price: 360,
    icon: '🐉',
    description: 'Thần thú rồng mini bay cạnh vai',
  },
  {
    id: 'pet_ufo',
    category: 'pet',
    value: 'ufo',
    name: 'Đĩa Bay UFO Mini',
    price: 450,
    icon: '🛸',
    description: 'Phát sáng neon xoay tròn cực ngầu',
  },
];

export interface CoinToast {
  id: number;
  amount: number;
  reason: string;
}

export interface PlatformSaveState {
  coins: number;
  avatar: AvatarConfig;
  ownedIds: string[];
  stats: PlayerStats;
  forestSave: ForestSaveData | null;
  settings: SettingsConfig;
  lastDailyBonusDate: string;
}

export const DEFAULT_STATE: PlatformSaveState = {
  coins: 150,
  avatar: {
    name: 'BachPro',
    skinColor: '#f6c492',
    shirtColor: '#3b82f6',
    pantsColor: '#1e293b',
    hat: 'cap',
    backAccessory: 'backpack',
    pet: 'none',
  },
  ownedIds: ['hat_none', 'hat_cap', 'back_none', 'back_backpack', 'pet_none'],
  stats: {
    fifaWins: 0,
    fifaGoals: 0,
    forestBestNight: 0,
    typeBestWpm: 0,
    typeWins: 0,
    gamesPlayed: 0,
  },
  forestSave: null,
  settings: {
    soundEnabled: true,
    volume: 0.7,
    graphicsQuality: 'high',
    showTypingKeyboardHint: true,
    cameraSensitivity: 1.0,
    touchControls: 'auto',
  },
  lastDailyBonusDate: '',
};

function getTodayStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function loadState(): PlatformSaveState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PlatformSaveState>;
    const ownedSet = new Set([
      ...DEFAULT_STATE.ownedIds,
      ...(Array.isArray(parsed.ownedIds) ? parsed.ownedIds : []),
    ]);
    return {
      coins: typeof parsed.coins === 'number' && parsed.coins >= 0 ? parsed.coins : DEFAULT_STATE.coins,
      avatar: { ...DEFAULT_STATE.avatar, ...(parsed.avatar || {}) },
      ownedIds: Array.from(ownedSet),
      stats: { ...DEFAULT_STATE.stats, ...(parsed.stats || {}) },
      forestSave: parsed.forestSave ?? null,
      settings: { ...DEFAULT_STATE.settings, ...(parsed.settings || {}) },
      lastDailyBonusDate: typeof parsed.lastDailyBonusDate === 'string' ? parsed.lastDailyBonusDate : '',
    };
  } catch {
    return DEFAULT_STATE;
  }
}

interface PlatformContextValue extends PlatformSaveState {
  coinToasts: CoinToast[];
  canClaimDailyBonus: boolean;
  updateAvatar: (patch: Partial<AvatarConfig>) => void;
  buyItem: (item: ShopItem) => { ok: boolean; message: string };
  addCoins: (amount: number, reason: string) => void;
  updateStats: (updater: (prev: PlayerStats) => PlayerStats) => void;
  saveForest: (data: ForestSaveData | null) => void;
  updateSettings: (patch: Partial<SettingsConfig>) => void;
  claimDailyBonus: () => boolean;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

export const PlatformProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PlatformSaveState>(loadState);
  const [coinToasts, setCoinToasts] = useState<CoinToast[]>([]);

  useEffect(() => {
    soundEngine.configure(state.settings.soundEnabled, state.settings.volume);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [state]);

  const pushCoinToast = useCallback((amount: number, reason: string) => {
    const id = Date.now() + Math.floor(Math.random() * 10000);
    setCoinToasts((prev) => [...prev.slice(-3), { id, amount, reason }]);
    window.setTimeout(() => {
      setCoinToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2650);
  }, []);

  const updateAvatar = useCallback((patch: Partial<AvatarConfig>) => {
    setState((prev) => ({
      ...prev,
      avatar: { ...prev.avatar, ...patch },
    }));
  }, []);

  const addCoins = useCallback(
    (amount: number, reason: string) => {
      if (amount <= 0) return;
      soundEngine.playCoin();
      setState((prev) => ({
        ...prev,
        coins: prev.coins + amount,
      }));
      pushCoinToast(amount, reason);
    },
    [pushCoinToast]
  );

  const buyItem = useCallback(
    (item: ShopItem): { ok: boolean; message: string } => {
      if (state.ownedIds.includes(item.id)) {
        setState((prev) => ({
          ...prev,
          avatar: { ...prev.avatar, [item.category]: item.value },
        }));
        soundEngine.playClick();
        return { ok: true, message: `Đã trang bị ${item.name}!` };
      }

      if (state.coins < item.price) {
        return {
          ok: false,
          message: `Thiếu ${item.price - state.coins} B-Coins để mua ${item.name}!`,
        };
      }

      soundEngine.playCoin();
      setState((prev) => ({
        ...prev,
        coins: prev.coins - item.price,
        ownedIds: [...prev.ownedIds, item.id],
        avatar: { ...prev.avatar, [item.category]: item.value },
      }));
      return { ok: true, message: `Đã mua và trang bị ${item.name}!` };
    },
    [state.coins, state.ownedIds]
  );

  const updateStats = useCallback((updater: (prev: PlayerStats) => PlayerStats) => {
    setState((prev) => ({
      ...prev,
      stats: updater(prev.stats),
    }));
  }, []);

  const saveForest = useCallback((data: ForestSaveData | null) => {
    setState((prev) => ({
      ...prev,
      forestSave: data,
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<SettingsConfig>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const today = getTodayStr();
  const canClaimDailyBonus = state.lastDailyBonusDate !== today;

  const claimDailyBonus = useCallback(() => {
    const currentToday = getTodayStr();
    if (state.lastDailyBonusDate === currentToday) return false;
    soundEngine.playCoin();
    setState((prev) => ({
      ...prev,
      coins: prev.coins + 100,
      lastDailyBonusDate: currentToday,
    }));
    pushCoinToast(100, 'Quà Điểm Danh Hằng Ngày');
    return true;
  }, [pushCoinToast, state.lastDailyBonusDate]);

  return React.createElement(
    PlatformContext.Provider,
    {
      value: {
        ...state,
        coinToasts,
        canClaimDailyBonus,
        updateAvatar,
        buyItem,
        addCoins,
        updateStats,
        saveForest,
        updateSettings,
        claimDailyBonus,
      },
    },
    children
  );
};

export function usePlatform(): PlatformContextValue {
  const ctx = useContext(PlatformContext);
  if (!ctx) {
    throw new Error('usePlatform must be used within PlatformProvider');
  }
  return ctx;
}

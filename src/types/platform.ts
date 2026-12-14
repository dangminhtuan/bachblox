export type HatType = 'none' | 'cap' | 'crown' | 'viking' | 'wizard' | 'headphones';
export type BackAccessoryType = 'none' | 'cape' | 'wings' | 'jetpack' | 'backpack';
export type PetType = 'none' | 'doge' | 'dragon' | 'ufo';

export interface AvatarConfig {
  name: string;
  skinColor: string;
  shirtColor: string;
  pantsColor: string;
  hat: HatType;
  backAccessory: BackAccessoryType;
  pet: PetType;
}

export interface ShopItem {
  id: string;
  category: 'hat' | 'backAccessory' | 'pet';
  value: HatType | BackAccessoryType | PetType;
  name: string;
  price: number;
  icon: string;
  description: string;
}

export interface ForestSaveData {
  night: number;
  campfireLevel: number;
  campfireFuel: number;
  wood: number;
  berries: number;
  cookedFood: number;
  scrap: number;
  hasIronAxe: boolean;
  hasSuperFlashlight: boolean;
  hasFence: boolean;
  rescuedCount: number;
}

export interface PlayerStats {
  fifaWins: number;
  fifaGoals: number;
  forestBestNight: number;
  typeBestWpm: number;
  typeWins: number;
  gamesPlayed: number;
}

export interface SettingsConfig {
  soundEnabled: boolean;
  volume: number;
  graphicsQuality: 'high' | 'medium';
  showTypingKeyboardHint: boolean;
  cameraSensitivity: number;
  touchControls: 'auto' | 'on' | 'off';
}

export type GameCategory = 'Thể thao' | 'Sinh tồn' | 'Tốc độ';

export interface GameManifest {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: GameCategory;
  accentColor: string;
  playersOnlineRange: [number, number];
  controlsHint: { key: string; label: string }[];
  tags: string[];
}

export interface GameComponentProps {
  avatar: AvatarConfig;
  settings: SettingsConfig;
  coins: number;
  stats: PlayerStats;
  forestSave: ForestSaveData | null;
  onAddCoins: (amount: number, reason: string) => void;
  onUpdateStats: (updater: (prev: PlayerStats) => PlayerStats) => void;
  onSaveForest: (data: ForestSaveData | null) => void;
  onExitToHub: () => void;
  onOpenSettings: () => void;
  onToggleSound: () => void;
  onToggleKeyboardHint?: () => void;
}

import { GameManifest } from '../types/platform';

export const GAME_MANIFESTS: GameManifest[] = [
  {
    id: 'super-fifa',
    title: 'Siêu FIFA Blox',
    subtitle: 'Bóng đá 3D 3v3 & Tuyệt chiêu Siêu Sút',
    description:
      'Dẫn bóng cùng đồng đội AI đấu 3v3 trên sân cỏ 3D, tích đầy thanh Nộ để tung cú Siêu Sút bốc lửa xé lưới!',
    category: 'Thể thao',
    accentColor: '#00b06f',
    playersOnlineRange: [1280, 1850],
    controlsHint: [
      { key: 'WASD', label: 'Di chuyển' },
      { key: 'Shift', label: 'Chạy nhanh' },
      { key: 'Chuột Trái / F', label: 'Giữ & thả để Sút' },
      { key: 'Chuột Phải / E', label: 'Chuyền bóng' },
      { key: 'Q', label: 'Cướp bóng' },
      { key: 'R', label: 'SIÊU SÚT (khi đầy 100%)' },
    ],
    tags: ['3v3 AI', 'Siêu Sút Lửa', '+150 Xu/Thắng'],
  },
  {
    id: 'forest-99',
    title: '99 Đêm Trong Rừng',
    subtitle: 'Sinh tồn Ngày/Đêm & Quái vật Hươu',
    description:
      'Chặt cây giữ lửa trại bùng cháy ban đêm, hái quả chế tạo rìu sắt, giải cứu bạn bè và rọi đèn pin đẩy lùi Quái Vật Hươu!',
    category: 'Sinh tồn',
    accentColor: '#f59e0b',
    playersOnlineRange: [2150, 3100],
    controlsHint: [
      { key: 'WASD', label: 'Di chuyển' },
      { key: 'Kéo Chuột / Q / ←→', label: 'Xoay góc nhìn' },
      { key: 'E', label: 'Chặt cây / Thêm gỗ / Giải cứu' },
      { key: 'F', label: 'Bật/Tắt Đèn Pin (làm choáng quái)' },
      { key: 'C', label: 'Mở Bàn Chế Tạo' },
      { key: '1 / 2', label: 'Ăn Quả / Đồ Nướng' },
    ],
    tags: ['Lưu tiến độ', 'Chế tạo & Giải cứu', '+30 Xu/Đêm'],
  },
  {
    id: 'type-race',
    title: 'Đua Bàn Phím Siêu Tốc',
    subtitle: 'Đường đua 3D 4 làn & Nitro Combo',
    description:
      'Gõ thật nhanh để nhân vật 3D bứt tốc vượt mặt 3 Bot AI! Kích hoạt Nitro x3 khi đạt chuỗi combo liên tiếp.',
    category: 'Tốc độ',
    accentColor: '#3b82f6',
    playersOnlineRange: [890, 1420],
    controlsHint: [
      { key: 'A-Z / 0-9 / Space', label: 'Gõ đúng ký tự đang sáng' },
      { key: 'Tab', label: 'Ẩn/Hiện bàn phím gợi ý' },
      { key: 'Enter', label: 'Bắt đầu / Đua lại nhanh' },
      { key: 'ESC', label: 'Tạm dừng / Về Sảnh' },
    ],
    tags: ['3 Chế độ gõ', 'Nitro Combo x3', 'Đo WPM'],
  },
];

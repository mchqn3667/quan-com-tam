import { StaffRole } from '../engine/staffAI';

export type CatSkinId =
  | 'orange-tabby'
  | 'calico'
  | 'tuxedo'
  | 'cow-cat'
  | 'british-shorthair'
  | 'scottish-fold'
  | 'siamese'
  | 'bombay'
  | 'munchkin'
  | 'russian-blue'
  | 'ragdoll'
  | 'odd-eye-angora';

export type CatEarStyle = 'normal' | 'folded' | 'fluffy';

export type CatPattern =
  | 'tabby'
  | 'calico'
  | 'tuxedo'
  | 'cow'
  | 'solid'
  | 'siamese'
  | 'ragdoll';

export interface CatSkinDefinition {
  id: CatSkinId;
  name: string;
  breedSubtitle: string;
  cost: number; // 0 = unlocked free from start
  furColor: string;
  secondaryColor: string;
  bellyColor: string;
  pointColor?: string; // Ears/mask/paws/tail points (Siamese, Ragdoll, Calico)
  stripeColor?: string;
  eyeColor: string;
  rightEyeColor?: string; // Heterochromia support (Odd-Eye Angora)
  earStyle: CatEarStyle;
  pattern: CatPattern;
  cheeksScale: number;
  shortLegs?: boolean;
  bounceSpeedMult?: number;
  hasFluffyRuff?: boolean;
  slenderTail?: boolean;
  hasSparkles?: boolean;
  description: string;
}

export const CAT_SKIN_CATALOG: CatSkinDefinition[] = [
  {
    id: 'orange-tabby',
    name: 'Mèo Mướp Vàng',
    breedSubtitle: 'Orange Tabby',
    cost: 0,
    furColor: '#F7A94B',
    secondaryColor: '#D96B27',
    bellyColor: '#FFF5E1',
    stripeColor: '#B8541A',
    eyeColor: '#7C2D12',
    earStyle: 'normal',
    pattern: 'tabby',
    cheeksScale: 1.0,
    description: 'Lông cam ấm áp, sọc chữ M lanh lợi trên trán, bụng kem mềm mịn.',
  },
  {
    id: 'calico',
    name: 'Mèo Tam Thể',
    breedSubtitle: 'Calico',
    cost: 0,
    furColor: '#FFFDF8',
    secondaryColor: '#EA6A27',
    pointColor: '#4A3525',
    bellyColor: '#FFFFFF',
    eyeColor: '#5C3A21',
    earStyle: 'normal',
    pattern: 'calico',
    cheeksScale: 1.04,
    description: 'Nền trắng sữa điểm mảng cam và nâu socola bất đối xứng cực duyên.',
  },
  {
    id: 'tuxedo',
    name: 'Mèo Tuxedo',
    breedSubtitle: 'Đen Trắng Lịch Lãm',
    cost: 0,
    furColor: '#2D2A32',
    secondaryColor: '#FFFFFF',
    bellyColor: '#FFFFFF',
    eyeColor: '#65A30D',
    earStyle: 'normal',
    pattern: 'tuxedo',
    cheeksScale: 1.0,
    description: 'Bộ lông đen mịn cùng mặt nạ chữ V, yếm ngực và 4 tất chân trắng muốt.',
  },
  {
    id: 'cow-cat',
    name: 'Mèo Bò Sữa',
    breedSubtitle: 'Cow Cat',
    cost: 0,
    furColor: '#FFFFFF',
    secondaryColor: '#27242A',
    bellyColor: '#FFFFFF',
    eyeColor: '#16A34A',
    earStyle: 'normal',
    pattern: 'cow',
    cheeksScale: 1.06,
    description: 'Trắng tinh với các đốm đen tròn tinh nghịch quanh mắt và lưng, mắt xanh lá.',
  },
  {
    id: 'british-shorthair',
    name: 'Mèo Anh Lông Ngắn',
    breedSubtitle: 'British Shorthair',
    cost: 0,
    furColor: '#8EA2B6',
    secondaryColor: '#6E8296',
    bellyColor: '#CFD9E3',
    eyeColor: '#D97706',
    earStyle: 'normal',
    pattern: 'solid',
    cheeksScale: 1.18,
    description: 'Lông xám xanh mượt như nhung, cặp má bánh bao phính nhất bầy và mắt đồng tròn.',
  },
  {
    id: 'scottish-fold',
    name: 'Mèo Tai Cụp',
    breedSubtitle: 'Scottish Fold',
    cost: 300_000,
    furColor: '#F3E5CE',
    secondaryColor: '#DEC8A6',
    bellyColor: '#FFF9EF',
    eyeColor: '#1E1612',
    earStyle: 'folded',
    pattern: 'solid',
    cheeksScale: 1.12,
    description: 'Lông kem trà sữa dịu mắt cùng đôi tai cụp sát đầu siêu dễ thương.',
  },
  {
    id: 'siamese',
    name: 'Mèo Xiêm',
    breedSubtitle: 'Siamese',
    cost: 400_000,
    furColor: '#FDF2DC',
    secondaryColor: '#5C3A28',
    pointColor: '#5C3A28',
    bellyColor: '#FFFBF0',
    eyeColor: '#0284C7',
    earStyle: 'normal',
    pattern: 'siamese',
    cheeksScale: 0.98,
    slenderTail: true,
    description: 'Thân kem nhạt, mặt nạ/tai/tất nâu socola đậm và đôi mắt xanh ngọc.',
  },
  {
    id: 'bombay',
    name: 'Mèo Đen Hắc Miêu',
    breedSubtitle: 'Bombay',
    cost: 450_000,
    furColor: '#1D1B22',
    secondaryColor: '#312E38',
    bellyColor: '#292630',
    eyeColor: '#FACC15',
    earStyle: 'normal',
    pattern: 'solid',
    cheeksScale: 1.02,
    description: 'Lông đen tuyền óng ả nổi bật đôi mắt vàng hổ phách to tròn long lanh.',
  },
  {
    id: 'munchkin',
    name: 'Mèo Chân Ngắn',
    breedSubtitle: 'Munchkin',
    cost: 600_000,
    furColor: '#FCD977',
    secondaryColor: '#E5AE3C',
    bellyColor: '#FFFFFF',
    eyeColor: '#7C2D12',
    earStyle: 'normal',
    pattern: 'tuxedo',
    cheeksScale: 1.08,
    shortLegs: true,
    bounceSpeedMult: 1.45,
    description: 'Dáng lùn đáng yêu, chân siêu ngắn và bước chạy lạch bạch nhún nhảy liên hồi.',
  },
  {
    id: 'russian-blue',
    name: 'Mèo Nga Mắt Xanh',
    breedSubtitle: 'Russian Blue',
    cost: 750_000,
    furColor: '#91A8BF',
    secondaryColor: '#69849E',
    bellyColor: '#BFD0E0',
    eyeColor: '#10B981',
    earStyle: 'normal',
    pattern: 'solid',
    cheeksScale: 1.0,
    slenderTail: true,
    description: 'Bộ lông xám bạc ánh xanh dương quý phái cùng đôi mắt lục bảo rực rỡ.',
  },
  {
    id: 'ragdoll',
    name: 'Mèo Ragdoll',
    breedSubtitle: 'Mèo Búp Bê Cổ Xù',
    cost: 1_000_000,
    furColor: '#FFFFFF',
    secondaryColor: '#7B7472',
    pointColor: '#6E6765',
    bellyColor: '#FFFFFF',
    eyeColor: '#2563EB',
    earStyle: 'fluffy',
    pattern: 'ragdoll',
    cheeksScale: 1.1,
    hasFluffyRuff: true,
    description: 'Trắng muốt pha xám khói ở tai/mặt, vòng cổ xù bồng bềnh và mắt xanh biển sâu.',
  },
  {
    id: 'odd-eye-angora',
    name: 'Mèo Trắng Mắt 2 Màu',
    breedSubtitle: 'Odd-Eye Angora',
    cost: 1_500_000,
    furColor: '#FFFFFF',
    secondaryColor: '#F3F4F6',
    bellyColor: '#FFFFFF',
    eyeColor: '#0EA5E9',
    rightEyeColor: '#F59E0B',
    earStyle: 'fluffy',
    pattern: 'solid',
    cheeksScale: 1.08,
    hasFluffyRuff: true,
    hasSparkles: true,
    description: 'Bông tuyết thuần khiết, mắt trái xanh dương + mắt phải vàng kèm ánh sao lấp lánh!',
  },
];

export const CAT_SKIN_MAP: Record<CatSkinId, CatSkinDefinition> =
  Object.fromEntries(CAT_SKIN_CATALOG.map((s) => [s.id, s])) as Record<
    CatSkinId,
    CatSkinDefinition
  >;

export const FREE_CAT_SKIN_IDS: CatSkinId[] = CAT_SKIN_CATALOG.filter(
  (s) => s.cost === 0,
).map((s) => s.id);

export function getCatSkin(skinId?: string | null): CatSkinDefinition {
  if (skinId && skinId in CAT_SKIN_MAP) {
    return CAT_SKIN_MAP[skinId as CatSkinId];
  }
  return CAT_SKIN_MAP['orange-tabby'];
}

export function getDefaultSkinForRole(role: StaffRole): CatSkinId {
  if (role === 'assistant_chef') return 'calico';
  if (role === 'waiter') return 'tuxedo';
  return 'british-shorthair';
}

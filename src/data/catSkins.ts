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
  | 'odd-eye-angora'
  | 'dilute-calico'
  | 'cream-bicolor'
  | 'silver-tabby'
  | 'american-curl'
  | 'fluffy-persian'
  | 'cozy-sphynx'
  | 'maine-coon'
  | 'maneki-neko';

export type CatEarStyle = 'normal' | 'folded' | 'fluffy' | 'curled';

export type CatRarity = 'basic' | 'pastel' | 'fluffy' | 'rare';

export type CatPattern =
  | 'tabby'
  | 'calico'
  | 'tuxedo'
  | 'cow'
  | 'solid'
  | 'siamese'
  | 'ragdoll'
  | 'bicolor-cap'
  | 'maneki';

export interface CatSkinDefinition {
  id: CatSkinId;
  name: string;
  nickname: string;
  breedSubtitle: string;
  rarity: CatRarity;
  cost: number; // 0 = unlocked free from start
  furColor: string;
  secondaryColor: string;
  bellyColor: string;
  pointColor?: string;
  stripeColor?: string;
  eyeColor: string;
  rightEyeColor?: string;
  earStyle: CatEarStyle;
  pattern: CatPattern;
  cheeksScale: number;
  shortLegs?: boolean;
  bounceSpeedMult?: number;
  hasFluffyRuff?: boolean;
  isFluffyBody?: boolean;
  earTufts?: boolean;
  bigEars?: boolean;
  earAccessory?: 'pink-bow';
  sweaterStyle?: 'pink-heart';
  collarStyle?: 'lucky-bell';
  slenderTail?: boolean;
  hasSparkles?: boolean;
  bio: string;
  description: string;
}

export const CAT_SKIN_CATALOG: CatSkinDefinition[] = [
  {
    id: 'orange-tabby',
    name: 'Mèo Mướp Vàng',
    nickname: 'Bé Quýt Mật',
    breedSubtitle: 'Orange Tabby',
    rarity: 'basic',
    cost: 0,
    furColor: '#FAC07A',
    secondaryColor: '#E58D49',
    bellyColor: '#FFF8EA',
    stripeColor: '#CC7333',
    eyeColor: '#7C3A1D',
    earStyle: 'normal',
    pattern: 'tabby',
    cheeksScale: 1.03,
    bio: 'Mê mùi sườn nướng mật ong, chạy lạch bạch khắp quán.',
    description: 'Mê mùi sườn nướng mật ong, chạy lạch bạch khắp quán.',
  },
  {
    id: 'calico',
    name: 'Mèo Tam Thể',
    nickname: 'Bé Đậu Đỏ',
    breedSubtitle: 'Calico',
    rarity: 'basic',
    cost: 0,
    furColor: '#FFFDF8',
    secondaryColor: '#F3965E',
    pointColor: '#6D4F42',
    bellyColor: '#FFFFFF',
    eyeColor: '#5C3A21',
    earStyle: 'normal',
    pattern: 'calico',
    cheeksScale: 1.05,
    bio: 'Nền kem sữa điểm đốm cam ấm và socola ngoan xinh.',
    description: 'Nền kem sữa điểm đốm cam ấm và socola ngoan xinh.',
  },
  {
    id: 'tuxedo',
    name: 'Mèo Tuxedo',
    nickname: 'Bé Mè Đen',
    breedSubtitle: 'Tuxedo',
    rarity: 'basic',
    cost: 0,
    furColor: '#484046',
    secondaryColor: '#FFFDF9',
    bellyColor: '#FFFDF9',
    eyeColor: '#65A30D',
    earStyle: 'normal',
    pattern: 'tuxedo',
    cheeksScale: 1.02,
    bio: 'Diện yếm trắng chỉnh tề, chuyên bưng dĩa cơm chuẩn chỉ.',
    description: 'Diện yếm trắng chỉnh tề, chuyên bưng dĩa cơm chuẩn chỉ.',
  },
  {
    id: 'cow-cat',
    name: 'Mèo Bò Sữa',
    nickname: 'Bé Sữa Tươi',
    breedSubtitle: 'Cow Cat',
    rarity: 'basic',
    cost: 0,
    furColor: '#FFFDFB',
    secondaryColor: '#443E46',
    bellyColor: '#FFFFFF',
    eyeColor: '#16A34A',
    earStyle: 'normal',
    pattern: 'cow',
    cheeksScale: 1.06,
    bio: 'Tròn ủm như hộp sữa tươi với đốm tròn tinh nghịch quanh mắt.',
    description: 'Tròn ủm như hộp sữa tươi với đốm tròn tinh nghịch quanh mắt.',
  },
  {
    id: 'british-shorthair',
    name: 'Mèo Anh Lông Ngắn',
    nickname: 'Bé Khoai Môn',
    breedSubtitle: 'British Shorthair',
    rarity: 'basic',
    cost: 0,
    furColor: '#A9BACB',
    secondaryColor: '#889BAE',
    bellyColor: '#E5ECF2',
    eyeColor: '#D97706',
    earStyle: 'normal',
    pattern: 'solid',
    cheeksScale: 1.16,
    bio: 'Cặp má bánh bao phính nhất tiệm, ai nhìn cũng muốn nựng.',
    description: 'Cặp má bánh bao phính nhất tiệm, ai nhìn cũng muốn nựng.',
  },
  {
    id: 'dilute-calico',
    name: 'Mèo Tam Thể Pastel',
    nickname: 'Bé Mây Hồng',
    breedSubtitle: 'Dilute Calico',
    rarity: 'pastel',
    cost: 0,
    furColor: '#FFFDF9',
    secondaryColor: '#F9B8C8',
    pointColor: '#B5C4D3',
    bellyColor: '#FFFFFF',
    eyeColor: '#6D4C41',
    earStyle: 'normal',
    pattern: 'calico',
    cheeksScale: 1.06,
    bio: 'Trắng sữa pha đốm hồng đào và xám xanh dịu như kẹo bông.',
    description: 'Trắng sữa pha đốm hồng đào và xám xanh dịu như kẹo bông.',
  },
  {
    id: 'cream-bicolor',
    name: 'Mèo Bánh Flan',
    nickname: 'Bé Bánh Flan',
    breedSubtitle: 'Cream Bicolor',
    rarity: 'pastel',
    cost: 250_000,
    furColor: '#FFF9EC',
    secondaryColor: '#F3B664',
    pointColor: '#E59F49',
    bellyColor: '#FFFDF7',
    eyeColor: '#6B3E26',
    earStyle: 'normal',
    pattern: 'bicolor-cap',
    cheeksScale: 1.08,
    bio: 'Đỉnh đầu phủ caramel vàng ngọt, hai má trắng mềm núng nính.',
    description: 'Đỉnh đầu phủ caramel vàng ngọt, hai má trắng mềm núng nính.',
  },
  {
    id: 'scottish-fold',
    name: 'Mèo Tai Cụp',
    nickname: 'Bé Đậu Hũ',
    breedSubtitle: 'Scottish Fold',
    rarity: 'pastel',
    cost: 300_000,
    furColor: '#F6E8D3',
    secondaryColor: '#E2CEB0',
    bellyColor: '#FFFBF3',
    eyeColor: '#43322B',
    earStyle: 'folded',
    pattern: 'solid',
    cheeksScale: 1.12,
    bio: 'Lông kem đậu hũ ấm dịu cùng đôi tai cụp tròn trịa ngây thơ.',
    description: 'Lông kem đậu hũ ấm dịu cùng đôi tai cụp tròn trịa ngây thơ.',
  },
  {
    id: 'silver-tabby',
    name: 'Mèo Mướp Bạc',
    nickname: 'Bé Bạc Hà',
    breedSubtitle: 'Silver Tabby',
    rarity: 'pastel',
    cost: 350_000,
    furColor: '#EDF2F7',
    secondaryColor: '#CBD5E1',
    bellyColor: '#FFFFFF',
    stripeColor: '#94A3B8',
    eyeColor: '#14B8A6',
    earStyle: 'normal',
    pattern: 'tabby',
    cheeksScale: 1.04,
    bio: 'Trắng ánh bạc điểm sọc mảnh thanh lịch, mắt xanh ngọc trong veo.',
    description: 'Trắng ánh bạc điểm sọc mảnh thanh lịch, mắt xanh ngọc trong veo.',
  },
  {
    id: 'siamese',
    name: 'Mèo Xiêm',
    nickname: 'Bé Cà Phê Sữa',
    breedSubtitle: 'Siamese',
    rarity: 'basic',
    cost: 400_000,
    furColor: '#FDF3E1',
    secondaryColor: '#75513E',
    pointColor: '#75513E',
    bellyColor: '#FFFDF6',
    eyeColor: '#0284C7',
    earStyle: 'normal',
    pattern: 'siamese',
    cheeksScale: 1.0,
    slenderTail: true,
    bio: 'Màu kem sữa chấm cacao ấm ở tai và mặt, lanh lợi số một.',
    description: 'Màu kem sữa chấm cacao ấm ở tai và mặt, lanh lợi số một.',
  },
  {
    id: 'bombay',
    name: 'Mèo Đen Hắc Miêu',
    nickname: 'Bé Sương Sáo',
    breedSubtitle: 'Bombay',
    rarity: 'basic',
    cost: 450_000,
    furColor: '#36323B',
    secondaryColor: '#4A4552',
    bellyColor: '#433E4A',
    eyeColor: '#FBBF24',
    earStyle: 'normal',
    pattern: 'solid',
    cheeksScale: 1.03,
    bio: 'Đen mềm như thạch sương sáo, đôi mắt vàng hổ phách sáng rực.',
    description: 'Đen mềm như thạch sương sáo, đôi mắt vàng hổ phách sáng rực.',
  },
  {
    id: 'american-curl',
    name: 'Mèo Trà Sữa Tai Xoắn',
    nickname: 'Bé Trà Sữa',
    breedSubtitle: 'American Curl',
    rarity: 'pastel',
    cost: 500_000,
    furColor: '#ECD3B8',
    secondaryColor: '#D4B391',
    bellyColor: '#FFF8F0',
    eyeColor: '#854D27',
    earStyle: 'curled',
    pattern: 'solid',
    cheeksScale: 1.07,
    bio: 'Màu trà sữa trân châu ngọt dịu, hai chóp tai cong vểnh ra sau.',
    description: 'Màu trà sữa trân châu ngọt dịu, hai chóp tai cong vểnh ra sau.',
  },
  {
    id: 'munchkin',
    name: 'Mèo Chân Ngắn',
    nickname: 'Bé Bơ Lùn',
    breedSubtitle: 'Munchkin',
    rarity: 'pastel',
    cost: 600_000,
    furColor: '#FCE097',
    secondaryColor: '#ECC05F',
    bellyColor: '#FFFDF9',
    eyeColor: '#7C3A1D',
    earStyle: 'normal',
    pattern: 'tuxedo',
    cheeksScale: 1.1,
    shortLegs: true,
    bounceSpeedMult: 1.45,
    bio: 'Chân ngắn xíu bước lạch bạch rung rinh như viên bơ sữa.',
    description: 'Chân ngắn xíu bước lạch bạch rung rinh như viên bơ sữa.',
  },
  {
    id: 'fluffy-persian',
    name: 'Mèo Ba Tư Bông Gòn',
    nickname: 'Bé Bông Gòn',
    breedSubtitle: 'Fluffy Persian',
    rarity: 'fluffy',
    cost: 650_000,
    furColor: '#FFFDFB',
    secondaryColor: '#FDE8EE',
    bellyColor: '#FFFFFF',
    eyeColor: '#3B82F6',
    earStyle: 'fluffy',
    pattern: 'solid',
    cheeksScale: 1.14,
    hasFluffyRuff: true,
    isFluffyBody: true,
    earAccessory: 'pink-bow',
    bio: 'Xù mềm như cục kẹo bông kem trắng, cài nơ hồng phấn điệu đà.',
    description: 'Xù mềm như cục kẹo bông kem trắng, cài nơ hồng phấn điệu đà.',
  },
  {
    id: 'russian-blue',
    name: 'Mèo Nga Mắt Xanh',
    nickname: 'Bé Lam Ngọc',
    breedSubtitle: 'Russian Blue',
    rarity: 'pastel',
    cost: 750_000,
    furColor: '#A6BCD0',
    secondaryColor: '#849FB8',
    bellyColor: '#DCE7F2',
    eyeColor: '#10B981',
    earStyle: 'normal',
    pattern: 'solid',
    cheeksScale: 1.02,
    slenderTail: true,
    bio: 'Ánh xanh sương sớm dịu dàng cùng đôi mắt lục bảo long lanh.',
    description: 'Ánh xanh sương sớm dịu dàng cùng đôi mắt lục bảo long lanh.',
  },
  {
    id: 'cozy-sphynx',
    name: 'Mèo Sphynx Áo Len Hồng',
    nickname: 'Bé Đào Ấm',
    breedSubtitle: 'Cozy Sphynx',
    rarity: 'rare',
    cost: 850_000,
    furColor: '#FAD9DC',
    secondaryColor: '#F3B8C0',
    bellyColor: '#FFEFF1',
    eyeColor: '#0EA5E9',
    earStyle: 'normal',
    pattern: 'solid',
    cheeksScale: 1.03,
    bigEars: true,
    sweaterStyle: 'pink-heart',
    bio: 'Má hồng đào tai to, diện áo len cổ lọ thêu trái tim ấm áp.',
    description: 'Má hồng đào tai to, diện áo len cổ lọ thêu trái tim ấm áp.',
  },
  {
    id: 'ragdoll',
    name: 'Mèo Ragdoll',
    nickname: 'Bé Mây Bông',
    breedSubtitle: 'Ragdoll',
    rarity: 'fluffy',
    cost: 1_000_000,
    furColor: '#FFFDFB',
    secondaryColor: '#9D9390',
    pointColor: '#8B807D',
    bellyColor: '#FFFFFF',
    eyeColor: '#2563EB',
    earStyle: 'fluffy',
    pattern: 'ragdoll',
    cheeksScale: 1.11,
    hasFluffyRuff: true,
    bio: 'Cổ lông xù bồng bềnh, bế lên mềm nhũn như búp bê bông.',
    description: 'Cổ lông xù bồng bềnh, bế lên mềm nhũn như búp bê bông.',
  },
  {
    id: 'maine-coon',
    name: 'Mèo Maine Coon Bờm Xù',
    nickname: 'Bé Hạt Dẻ',
    breedSubtitle: 'Maine Coon',
    rarity: 'fluffy',
    cost: 1_100_000,
    furColor: '#CE9668',
    secondaryColor: '#A97146',
    bellyColor: '#FFF7EB',
    stripeColor: '#8E5A34',
    eyeColor: '#D97706',
    earStyle: 'fluffy',
    pattern: 'tabby',
    cheeksScale: 1.12,
    hasFluffyRuff: true,
    isFluffyBody: true,
    earTufts: true,
    bio: 'Bờm cổ xù dày màu hạt dẻ pha kem và chỏm lông tai oai vệ.',
    description: 'Bờm cổ xù dày màu hạt dẻ pha kem và chỏm lông tai oai vệ.',
  },
  {
    id: 'odd-eye-angora',
    name: 'Mèo Trắng Mắt 2 Màu',
    nickname: 'Bé Tuyết Sao',
    breedSubtitle: 'Odd-Eye Angora',
    rarity: 'rare',
    cost: 1_500_000,
    furColor: '#FFFFFF',
    secondaryColor: '#F3F4F6',
    bellyColor: '#FFFFFF',
    eyeColor: '#0EA5E9',
    rightEyeColor: '#F59E0B',
    earStyle: 'fluffy',
    pattern: 'solid',
    cheeksScale: 1.09,
    hasFluffyRuff: true,
    hasSparkles: true,
    bio: 'Trắng tinh như bông tuyết, mắt hai màu xanh - vàng lấp lánh.',
    description: 'Trắng tinh như bông tuyết, mắt hai màu xanh - vàng lấp lánh.',
  },
  {
    id: 'maneki-neko',
    name: 'Mèo Thần Tài Sài Gòn',
    nickname: 'Bé Lộc Phát',
    breedSubtitle: 'Maneki-neko',
    rarity: 'rare',
    cost: 1_800_000,
    furColor: '#FFFDFB',
    secondaryColor: '#EF5B5B',
    pointColor: '#F5B041',
    bellyColor: '#FFFFFF',
    eyeColor: '#5C3A21',
    earStyle: 'normal',
    pattern: 'maneki',
    cheeksScale: 1.1,
    collarStyle: 'lucky-bell',
    hasSparkles: true,
    bio: 'Đeo chuông vàng may mắn, vẫy tay kéo khách nườm nượp vô quán!',
    description: 'Đeo chuông vàng may mắn, vẫy tay kéo khách nườm nượp vô quán!',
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

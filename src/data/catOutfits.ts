export type OutfitSlot = 'hat' | 'outfit' | 'accessory';

export type OutfitRarity = 'free' | 'pastel' | 'saigon' | 'rare';

export interface EquippedCatOutfit {
  hat: string | null;
  outfit: string | null;
  accessory: string | null;
}

export interface CatOutfitItem {
  id: string;
  name: string;
  slot: OutfitSlot;
  price: number;
  rarity: OutfitRarity;
  description: string;
  primaryColor: string;
  accentColor: string;
  emoji: string;
}

export const FREE_CAT_OUTFIT_IDS: readonly string[] = [
  'hat-sprout',
  'outfit-apron-heart',
];

export const CAT_OUTFIT_CATALOG: CatOutfitItem[] = [
  // === HAT (7 items) ===
  {
    id: 'hat-sprout',
    name: 'Chồi Non Xanh',
    slot: 'hat',
    price: 0,
    rarity: 'free',
    description: '2 lá non nhú giữa 2 tai, rung nhẹ theo nhịp bước.',
    primaryColor: '#86EFAC',
    accentColor: '#4ADE80',
    emoji: '🌱',
  },
  {
    id: 'hat-bow',
    name: 'Nơ Ruy Băng Dâu',
    slot: 'hat',
    price: 120_000,
    rarity: 'pastel',
    description: 'Nơ hồng phấn cài lệch một bên tai siêu cưng.',
    primaryColor: '#FDA4AF',
    accentColor: '#FB7185',
    emoji: '🎀',
  },
  {
    id: 'hat-non-la',
    name: 'Nón Lá Sài Gòn Mini',
    slot: 'hat',
    price: 180_000,
    rarity: 'saigon',
    description: 'Nón lá vàng rơm nhỏ đội nghiêng kèm quai lụa hồng.',
    primaryColor: '#FDE68A',
    accentColor: '#F472B6',
    emoji: '👒',
  },
  {
    id: 'hat-chef',
    name: 'Mũ Đầu Bếp Bánh Bao',
    slot: 'hat',
    price: 250_000,
    rarity: 'pastel',
    description: 'Mũ bếp trắng phồng mềm viền nâu ấm áp.',
    primaryColor: '#FFFDF9',
    accentColor: '#F59E0B',
    emoji: '👨‍🍳',
  },
  {
    id: 'hat-beret',
    name: 'Mũ Nồi Kem Trà Sữa',
    slot: 'hat',
    price: 320_000,
    rarity: 'pastel',
    description: 'Mũ beret kem trà sữa ấm có cuống nhỏ trên đỉnh.',
    primaryColor: '#E7C8A6',
    accentColor: '#9A6B4C',
    emoji: '🤎',
  },
  {
    id: 'hat-frog',
    name: 'Mũ Ếch Xanh Pastel',
    slot: 'hat',
    price: 450_000,
    rarity: 'pastel',
    description: 'Mũ len xanh mint có 2 mắt ếch tròn nhô lên.',
    primaryColor: '#A7F3D0',
    accentColor: '#34D399',
    emoji: '🐸',
  },
  {
    id: 'hat-crown',
    name: 'Vương Miện Chủ Quán',
    slot: 'hat',
    price: 900_000,
    rarity: 'rare',
    description: 'Vương miện vàng nhỏ lấp lánh đẳng cấp chủ quán.',
    primaryColor: '#FDE047',
    accentColor: '#F59E0B',
    emoji: '👑',
  },

  // === OUTFIT (6 items) ===
  {
    id: 'outfit-apron-heart',
    name: 'Tạp Dề Trái Tim',
    slot: 'outfit',
    price: 0,
    rarity: 'free',
    description: 'Tạp dề kem viền hồng điểm trái tim nhỏ ở bụng.',
    primaryColor: '#FFFDF7',
    accentColor: '#FB7185',
    emoji: '🩷',
  },
  {
    id: 'outfit-ba-ba',
    name: 'Áo Bà Ba Pastel',
    slot: 'outfit',
    price: 220_000,
    rarity: 'saigon',
    description: 'Áo bà ba xanh bơ dịu mắt có 2 túi nhỏ phía trước.',
    primaryColor: '#C7E8C9',
    accentColor: '#86B88A',
    emoji: '🌿',
  },
  {
    id: 'outfit-overalls',
    name: 'Yếm Jean Mochi',
    slot: 'outfit',
    price: 300_000,
    rarity: 'pastel',
    description: 'Yếm xanh denim pastel có 2 cúc vàng nhỏ xíu.',
    primaryColor: '#93C5FD',
    accentColor: '#FDE047',
    emoji: '👖',
  },
  {
    id: 'outfit-strawberry-knit',
    name: 'Áo Len Dâu Tây',
    slot: 'outfit',
    price: 420_000,
    rarity: 'pastel',
    description: 'Áo len hồng kem đan ấm áp có họa tiết trái dâu.',
    primaryColor: '#FBCFE8',
    accentColor: '#F43F5E',
    emoji: '🍓',
  },
  {
    id: 'outfit-duck-raincoat',
    name: 'Áo Mưa Vịt Vàng',
    slot: 'outfit',
    price: 550_000,
    rarity: 'pastel',
    description: 'Áo khoác vàng pastel bo tròn chống mưa Sài Gòn.',
    primaryColor: '#FEF08A',
    accentColor: '#FB923C',
    emoji: '🐥',
  },
  {
    id: 'outfit-ao-dai',
    name: 'Áo Dài Cách Tân Hồng',
    slot: 'outfit',
    price: 750_000,
    rarity: 'rare',
    description: 'Áo dài cổ trụ hồng phấn điểm hoa mai vàng nhỏ.',
    primaryColor: '#F9A8D4',
    accentColor: '#FDE047',
    emoji: '🌸',
  },

  // === ACCESSORY (5 items) ===
  {
    id: 'acc-khan-ran',
    name: 'Khăn Rằn Nam Bộ',
    slot: 'accessory',
    price: 150_000,
    rarity: 'saigon',
    description: 'Khăn rằn caro tông pastel quàng gọn ở cổ.',
    primaryColor: '#FDE68A',
    accentColor: '#9A6B4C',
    emoji: '🧣',
  },
  {
    id: 'acc-glasses',
    name: 'Kính Tròn Gọng Vàng',
    slot: 'accessory',
    price: 200_000,
    rarity: 'pastel',
    description: 'Kính tròn mỏng trong suốt ôm vừa đôi mắt Chiikawa.',
    primaryColor: '#F59E0B',
    accentColor: '#E0F2FE',
    emoji: '👓',
  },
  {
    id: 'acc-bowtie',
    name: 'Nơ Cổ Đỏ Dâu',
    slot: 'accessory',
    price: 240_000,
    rarity: 'pastel',
    description: 'Nơ bướm đỏ dâu nhỏ xinh thắt gọn dưới cằm.',
    primaryColor: '#FB7185',
    accentColor: '#FFE4E6',
    emoji: '🎀',
  },
  {
    id: 'acc-pork-bag',
    name: 'Túi Chéo Miếng Sườn',
    slot: 'accessory',
    price: 380_000,
    rarity: 'saigon',
    description: 'Dây đeo chéo kèm túi mini hình miếng sườn nướng vàng.',
    primaryColor: '#D97706',
    accentColor: '#FDE68A',
    emoji: '🍖',
  },
  {
    id: 'acc-angel-wings',
    name: 'Cánh Thiên Thần Mini',
    slot: 'accessory',
    price: 850_000,
    rarity: 'rare',
    description: 'Đôi cánh trắng nhỏ phía sau lưng khẽ vẫy nhẹ.',
    primaryColor: '#FFFFFF',
    accentColor: '#BAE6FD',
    emoji: '🪽',
  },
];

export const CAT_OUTFIT_MAP: Record<string, CatOutfitItem> = Object.fromEntries(
  CAT_OUTFIT_CATALOG.map((item) => [item.id, item]),
);

export function createEmptyEquippedOutfit(): EquippedCatOutfit {
  return { hat: null, outfit: null, accessory: null };
}

export function hasAnyEquippedOutfit(
  outfit?: Partial<EquippedCatOutfit> | null,
): boolean {
  if (!outfit) return false;
  return Boolean(outfit.hat || outfit.outfit || outfit.accessory);
}

export function sanitizeEquippedOutfit(
  raw: unknown,
  allowedIds?: Set<string>,
): EquippedCatOutfit {
  const empty = createEmptyEquippedOutfit();
  if (!raw || typeof raw !== 'object') return empty;
  const obj = raw as Record<string, unknown>;

  const pickValid = (slot: OutfitSlot): string | null => {
    const val = obj[slot];
    if (typeof val !== 'string' || !val) return null;
    const def = CAT_OUTFIT_MAP[val];
    if (!def || def.slot !== slot) return null;
    if (allowedIds && !allowedIds.has(val)) return null;
    return val;
  };

  return {
    hat: pickValid('hat'),
    outfit: pickValid('outfit'),
    accessory: pickValid('accessory'),
  };
}

export function pickRandomEquippedOutfit(
  unlockedOutfits: string[],
): EquippedCatOutfit {
  const ownedSet = new Set([...FREE_CAT_OUTFIT_IDS, ...unlockedOutfits]);
  const pickSlot = (slot: OutfitSlot): string | null => {
    const items = CAT_OUTFIT_CATALOG.filter(
      (i) => i.slot === slot && ownedSet.has(i.id),
    );
    if (items.length === 0) return null;
    return items[Math.floor(Math.random() * items.length)].id;
  };

  return {
    hat: pickSlot('hat'),
    outfit: pickSlot('outfit'),
    accessory: pickSlot('accessory'),
  };
}

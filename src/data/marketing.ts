export type CampaignId = 'flyers' | 'tiktok_review' | 'free_iced_tea';
export type BrandUpgradeId =
  | 'lightbox_sign'
  | 'special_combo_menu'
  | 'branded_uniform';

export interface MarketingCampaignDef {
  id: CampaignId;
  name: string;
  cost: number;
  durationDays: number;
  customerBonus: number;
  specialComboBonus: number;
  patienceBonus: number;
  reputationInstantBonus: number;
  effectSummary: string;
  description: string;
}

export interface BrandUpgradeDef {
  id: BrandUpgradeId;
  name: string;
  cost: number;
  customerBonus: number;
  specialComboBonus: number;
  tipMultiplierBonus: number;
  reputationGainBonus: number;
  effectSummary: string;
  description: string;
}

export const MARKETING_CAMPAIGNS: MarketingCampaignDef[] = [
  {
    id: 'flyers',
    name: 'Phát tờ rơi ngã tư',
    cost: 150_000,
    durationDays: 1,
    customerBonus: 0.25,
    specialComboBonus: 0,
    patienceBonus: 0,
    reputationInstantBonus: 0,
    effectSummary: '+25% khách · 1 ngày',
    description:
      'Phát tờ rơi vào giờ đi làm buổi sáng quanh các ngã tư gần quán để kéo thêm khách vãng lai.',
  },
  {
    id: 'tiktok_review',
    name: 'Booking TikTok/Facebook Food Review',
    cost: 500_000,
    durationDays: 3,
    customerBonus: 0.5,
    specialComboBonus: 0.15,
    patienceBonus: 0,
    reputationInstantBonus: 0,
    effectSummary: '+50% khách · +15% Suất Đặc Biệt · 3 ngày',
    description:
      'Clip review sườn nướng mật ong lan tỏa mạnh trên mạng xã hội suốt 3 ngày liên tiếp.',
  },
  {
    id: 'free_iced_tea',
    name: 'Tặng trà đá + khăn lạnh khai trương',
    cost: 250_000,
    durationDays: 1,
    customerBonus: 0,
    specialComboBonus: 0,
    patienceBonus: 0.2,
    reputationInstantBonus: 0.1,
    effectSummary: '+20% kiên nhẫn · +0.1★ · 1 ngày',
    description:
      'Ghi điểm thiện cảm tức thì với thực khách Sài Gòn bằng ly trà đá mát lạnh và khăn giấy miễn phí.',
  },
];

export const BRAND_UPGRADES: BrandUpgradeDef[] = [
  {
    id: 'lightbox_sign',
    name: 'Bảng hiệu Hộp đèn Sài Gòn',
    cost: 1_200_000,
    customerBonus: 0.2,
    specialComboBonus: 0,
    tipMultiplierBonus: 0,
    reputationGainBonus: 0,
    effectSummary: '+20% khách vĩnh viễn',
    description:
      'Bảng hiệu hộp đèn cổ điển sáng rực cả con hẻm từ sáng sớm tới tối khuya.',
  },
  {
    id: 'special_combo_menu',
    name: 'Menu Combo Đặc Biệt Cỡ Lớn',
    cost: 1_500_000,
    customerBonus: 0,
    specialComboBonus: 0.2,
    tipMultiplierBonus: 0,
    reputationGainBonus: 0,
    effectSummary: '+20% tỉ lệ gọi Suất Đặc Biệt',
    description:
      'Hình ảnh dĩa cơm tấm Sườn Bì Chả Ốp la hấp dẫn kích thích thực khách gọi suất đầy đủ.',
  },
  {
    id: 'branded_uniform',
    name: 'Đồng phục & Bao bì in logo',
    cost: 2_000_000,
    customerBonus: 0,
    specialComboBonus: 0,
    tipMultiplierBonus: 0.15,
    reputationGainBonus: 0.1,
    effectSummary: '+15% giá trị tip · +10% danh tiếng',
    description:
      'Quán lên tầm chuyên nghiệp với tạp dề, hộp mang đi in thương hiệu Cơm Tấm Sài Gòn.',
  },
];

export interface ActiveCampaignState {
  id: CampaignId;
  remainingDays: number;
}

export interface MarketingEffectsSummary {
  customerBonus: number;
  specialComboBonus: number;
  patienceBonus: number;
  tipMultiplierBonus: number;
  reputationGainBonus: number;
}

export function computeMarketingEffects(
  activeCampaigns: ActiveCampaignState[],
  brandUpgrades: BrandUpgradeId[],
): MarketingEffectsSummary {
  let customerBonus = 0;
  let specialComboBonus = 0;
  let patienceBonus = 0;
  let tipMultiplierBonus = 0;
  let reputationGainBonus = 0;

  for (const active of activeCampaigns) {
    if (active.remainingDays <= 0) continue;
    const def = MARKETING_CAMPAIGNS.find((c) => c.id === active.id);
    if (!def) continue;
    customerBonus += def.customerBonus;
    specialComboBonus += def.specialComboBonus;
    patienceBonus += def.patienceBonus;
  }

  for (const upId of brandUpgrades) {
    const def = BRAND_UPGRADES.find((b) => b.id === upId);
    if (!def) continue;
    customerBonus += def.customerBonus;
    specialComboBonus += def.specialComboBonus;
    tipMultiplierBonus += def.tipMultiplierBonus;
    reputationGainBonus += def.reputationGainBonus;
  }

  return {
    customerBonus,
    specialComboBonus,
    patienceBonus,
    tipMultiplierBonus,
    reputationGainBonus,
  };
}

/**
 * Dynamic Special Combo (Suất Đặc Biệt Full Topping) probability:
 * Base 15% + Ambiance + Expansion Tier + Marketing + Star Reputation, clamped [15%, 80%].
 */
export function calculateSpecialComboChance(params: {
  ambianceFullToppingBonus: number;
  expansionSpecialBonus: number;
  marketingSpecialBonus: number;
  reputation: number;
}): number {
  const repBonus = Math.max(0, (params.reputation - 3.0) * 0.05);
  const raw =
    0.15 +
    params.ambianceFullToppingBonus +
    params.expansionSpecialBonus +
    params.marketingSpecialBonus +
    repBonus;
  return Math.min(0.8, Math.max(0.15, raw));
}

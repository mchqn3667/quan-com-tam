export type DailyEventId =
  | 'sunny'
  | 'heavy_rain'
  | 'pork_surge'
  | 'power_outage';

export interface PowerOutageWindow {
  startMinute: number;
  endMinute: number;
  label: string;
}

export interface DailyEventInfo {
  id: DailyEventId;
  title: string;
  headline: string;
  detail: string;
  dineInTrafficMultiplier: number;
  shipperTrafficMultiplier: number;
  porkPriceMultiplier: number;
  outageWindows: PowerOutageWindow[];
  tone: 'positive' | 'warning' | 'danger' | 'neutral';
}

export const POWER_OUTAGE_WINDOWS: PowerOutageWindow[] = [
  { startMinute: 9 * 60 + 30, endMinute: 11 * 60 + 30, label: '09:30–11:30' },
  { startMinute: 14 * 60 + 30, endMinute: 16 * 60 + 30, label: '14:30–16:30' },
];

export const DAILY_EVENTS_CATALOG: Record<DailyEventId, DailyEventInfo> = {
  sunny: {
    id: 'sunny',
    title: 'Nắng đẹp Sài Gòn',
    headline: 'Thời tiết sáng nay nắng ráo, dễ chịu',
    detail: 'Khách ghé quán ăn sáng & trưa đông đúc (+5% khách ngồi lại), giá chợ ổn định.',
    dineInTrafficMultiplier: 1.05,
    shipperTrafficMultiplier: 1.0,
    porkPriceMultiplier: 1.0,
    outageWindows: [],
    tone: 'positive',
  },
  heavy_rain: {
    id: 'heavy_rain',
    title: 'Mưa lớn Sài Gòn',
    headline: 'Cơn mưa rào kéo dài từ sáng đến chiều',
    detail: 'Khách ngồi lại giảm 35%, nhưng đơn Shipper công nghệ tăng gấp đôi (x2)!',
    dineInTrafficMultiplier: 0.65,
    shipperTrafficMultiplier: 2.0,
    porkPriceMultiplier: 1.0,
    outageWindows: [],
    tone: 'warning',
  },
  pork_surge: {
    id: 'pork_surge',
    title: 'Giá thịt heo tăng 35%',
    headline: 'Thị trường đầu mối biến động mạnh sáng nay',
    detail: 'Giá nhập Sườn cốt lết ở Chợ sáng tăng +35%. Hãy cân nhắc lượng nhập hợp lý!',
    dineInTrafficMultiplier: 1.0,
    shipperTrafficMultiplier: 1.0,
    porkPriceMultiplier: 1.35,
    outageWindows: [],
    tone: 'danger',
  },
  power_outage: {
    id: 'power_outage',
    title: 'Cúp điện luân phiên',
    headline: 'Thông báo cắt điện khu vực trong 2 khung giờ (09:30–11:30 & 14:30–16:30)',
    detail:
      'Quạt đứng & Máy lạnh sẽ tạm ngưng hoạt động trong giờ cúp điện nếu chưa có Máy phát điện (1.800k).',
    dineInTrafficMultiplier: 1.0,
    shipperTrafficMultiplier: 1.0,
    porkPriceMultiplier: 1.0,
    outageWindows: POWER_OUTAGE_WINDOWS,
    tone: 'danger',
  },
};

export function rollDailyEvent(day: number): DailyEventInfo {
  if (day <= 1) {
    return DAILY_EVENTS_CATALOG.sunny;
  }

  const pool: DailyEventId[] =
    day >= 5
      ? ['sunny', 'sunny', 'heavy_rain', 'pork_surge', 'power_outage']
      : ['sunny', 'sunny', 'heavy_rain', 'pork_surge'];

  const picked = pool[Math.floor(Math.random() * pool.length)];
  return DAILY_EVENTS_CATALOG[picked];
}

export function isMinuteInPowerOutage(
  event: DailyEventInfo,
  gameMinutes: number,
  hasGenerator: boolean,
): boolean {
  if (hasGenerator || event.outageWindows.length === 0) return false;
  return event.outageWindows.some(
    (w) => gameMinutes >= w.startMinute && gameMinutes < w.endMinute,
  );
}

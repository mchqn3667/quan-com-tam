import { useState } from 'react';
import { Flame, Play } from 'lucide-react';
import { ECONOMY_CONFIG, formatVND } from '../data/menu';
import { useGameStore } from '../store/useGameStore';

const HERO_ART_SRC = '/src/assets/images/saigon_com_tam_hero_1796475070115.jpg';

export function TitleScreen() {
  const startGame = useGameStore((s) => s.startGame);
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <main className="relative flex h-full w-full items-center overflow-hidden bg-[#1C1815] text-[#F6F1E7]">
      {/* Illustrated Key-Art Backdrop with Resilient Fallback */}
      {!imgFailed ? (
        <img
          src={HERO_ART_SRC}
          alt="Minh họa quán Cơm Tấm Sài Gòn buổi sớm ấm cúng với bếp than hồng, tủ kính và bàn inox"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 h-full w-full object-cover object-right"
        />
      ) : (
        <div
          className="absolute inset-0 bg-gradient-to-br from-[#2B211A] via-[#3A281E] to-[#1C1815]"
          aria-hidden="true"
        />
      )}

      {/* Measured contrast scrim preserving sunlit Saigon eatery on the right and calm dark negative space on the left */}
      <div
        className="absolute inset-0 bg-gradient-to-r from-[#171310]/95 via-[#1C1612]/80 to-[#1C1612]/20"
        aria-hidden="true"
      />

      {/* Left-aligned Saigon Signboard Lockup & Start CTA */}
      <div className="relative z-10 flex w-full max-w-2xl flex-col justify-center px-8 py-12 sm:px-14 lg:px-20">
        {/* Bespoke inline SVG vintage Saigon eatery signboard lockup */}
        <svg
          viewBox="0 0 460 128"
          className="mb-5 w-full max-w-[440px] select-none"
          role="img"
          aria-label="Cơm Tấm Sài Gòn Simulator"
        >
          {/* Decorative brass outer & inner vintage border */}
          <rect
            x="4"
            y="6"
            width="452"
            height="116"
            rx="10"
            fill="#6E1E16"
            fillOpacity="0.92"
            stroke="#E5B45B"
            strokeWidth="3"
          />
          <rect
            x="12"
            y="14"
            width="436"
            height="100"
            rx="6"
            fill="none"
            stroke="#E5B45B"
            strokeOpacity="0.5"
            strokeWidth="1.2"
          />
          {/* Corner diamond accents */}
          <circle cx="22" cy="24" r="3" fill="#E5B45B" />
          <circle cx="438" cy="24" r="3" fill="#E5B45B" />
          <circle cx="22" cy="104" r="3" fill="#E5B45B" />
          <circle cx="438" cy="104" r="3" fill="#E5B45B" />

          <text
            x="230"
            y="58"
            textAnchor="middle"
            fill="#FFF6E0"
            fontFamily="'Playfair Display', Georgia, serif"
            fontSize="38"
            fontWeight="800"
            letterSpacing="0.8"
          >
            CƠM TẤM SÀI GÒN
          </text>
          <line
            x1="82"
            y1="74"
            x2="378"
            y2="74"
            stroke="#E5B45B"
            strokeOpacity="0.7"
            strokeWidth="1.5"
          />
          <text
            x="230"
            y="99"
            textAnchor="middle"
            fill="#FCD34D"
            fontFamily="'Plus Jakarta Sans', sans-serif"
            fontSize="15"
            fontWeight="700"
            letterSpacing="3.2"
          >
            SIMULATOR · BẾP THAN 3 VỈ
          </text>
        </svg>

        <p className="max-w-lg text-base leading-relaxed text-[#E7DEC9]">
          Giữ lửa bếp than đỏ rực, căn chuẩn từng miếng sườn nướng vàng thơm và lắp ráp nhanh
          những dĩa cơm tấm sườn bì chả chuẩn vị Sài Gòn qua hai khung giờ cao điểm mỗi ngày.
        </p>

        {/* Clean unboxed starting figures */}
        <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#D6CBB8]">
          <span>
            Vốn khởi đầu{' '}
            <strong className="font-mono-num text-[#6EE7B7]">
              {formatVND(ECONOMY_CONFIG.startingCash)}
            </strong>
          </span>
          <span aria-hidden="true" className="text-[#786C5E]">
            ·
          </span>
          <span>
            Danh tiếng{' '}
            <strong className="font-mono-num text-[#FCD34D]">
              {ECONOMY_CONFIG.startingReputation.toFixed(1)} / 5.0 sao
            </strong>
          </span>
          <span aria-hidden="true" className="text-[#786C5E]">
            ·
          </span>
          <span>
            Mặt bằng{' '}
            <strong className="font-mono-num text-[#F6F1E7]">
              {formatVND(ECONOMY_CONFIG.dailyRent)}/ngày
            </strong>
          </span>
        </div>

        {/* Single Dominant Primary CTA */}
        <div className="mt-8 flex items-center gap-4">
          <button
            type="button"
            onClick={startGame}
            className="inline-flex h-13 items-center justify-center gap-2.5 rounded-xl bg-[#C84B24] px-8 text-base font-bold text-white shadow-lg transition-transform duration-150 hover:bg-[#D9572E] active:scale-[0.98] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FCD34D]"
          >
            <Play className="h-5 w-5 fill-current" aria-hidden="true" />
            <span>Mở Quán Ngay</span>
          </button>

          <span className="inline-flex items-center gap-1.5 text-xs text-[#C7BAA5]">
            <Flame className="h-4 w-4 text-[#FB923C]" aria-hidden="true" />
            <span>Nhấn Enter hoặc Space để bắt đầu</span>
          </span>
        </div>

        {/* Single flat control-hint line */}
        <p className="mt-8 border-t border-[#443A31] pt-4 text-xs text-[#B8AB98]">
          Click bàn hoặc vỉ nướng · Phím 1–3 Bếp than · Tab Chọn khách · Enter Giao món · Space Tạm dừng
        </p>
      </div>
    </main>
  );
}

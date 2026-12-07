import { useState } from 'react';
import { Cloud, Medal, Play, RotateCcw } from 'lucide-react';
import { BRANCHES } from '../data/branches';
import { ECONOMY_CONFIG, formatVND } from '../data/menu';
import { useGameStore } from '../store/useGameStore';
import { loadGameFromStorage } from '../utils/saveSystem';
import { AuthModal } from './AuthModal';
import { LeaderboardModal } from './LeaderboardModal';

const HERO_ART_SRC = '/src/assets/images/saigon_com_tam_hero_1796475070115.jpg';

export function TitleScreen() {
  const startGame = useGameStore((s) => s.startGame);
  const loadFromSave = useGameStore((s) => s.loadFromSave);
  const cloudUser = useGameStore((s) => s.cloudUser);
  const shopName = useGameStore((s) => s.shopName);

  const [imgFailed, setImgFailed] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [lbOpen, setLbOpen] = useState(false);
  const savedGame = loadGameFromStorage();

  return (
    <main className="relative flex h-full w-full items-center overflow-hidden bg-[#1C1815] text-[#F6F1E7]">
      {!imgFailed ? (
        <img
          src={HERO_ART_SRC}
          alt="Cơm Tấm Sài Gòn"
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

      <div
        className="absolute inset-0 bg-gradient-to-r from-[#171310]/95 via-[#1C1612]/82 to-[#1C1612]/25"
        aria-hidden="true"
      />

      <div className="relative z-10 flex w-full max-w-xl flex-col justify-center px-6 py-10 sm:px-14 lg:px-20">
        <svg
          viewBox="0 0 460 128"
          className="mb-4 w-full max-w-[420px] select-none"
          role="img"
          aria-label="Cơm Tấm Sài Gòn Simulator"
        >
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
            fontSize="14"
            fontWeight="700"
            letterSpacing="2.8"
          >
            8 KHU VỰC · 12 MÈO CHIBI
          </text>
        </svg>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-[#D6CBB8] sm:text-sm">
          <span>
            Vốn:{' '}
            <strong className="font-mono-num text-[#6EE7B7]">
              {formatVND(ECONOMY_CONFIG.startingCash)}
            </strong>
          </span>
          <span className="text-[#786C5E]">·</span>
          <span>
            ★{' '}
            <strong className="font-mono-num text-[#FCD34D]">
              {ECONOMY_CONFIG.startingReputation.toFixed(1)}
            </strong>
          </span>
          <span className="text-[#786C5E]">·</span>
          <span>
            Quán: <strong className="text-[#FDE68A]">{shopName}</strong>
          </span>
        </div>

        {/* Primary Play CTAs */}
        <div className="mt-6 flex flex-col gap-2.5">
          {savedGame ? (
            <div className="flex flex-wrap items-stretch gap-2.5">
              <button
                type="button"
                onClick={() => loadFromSave(savedGame)}
                className="inline-flex min-h-[52px] items-center justify-center gap-3 rounded-xl bg-[#C84B24] px-5 py-2.5 text-left text-white shadow-lg transition-transform hover:bg-[#D9572E] active:scale-[0.98]"
              >
                <Play className="h-5 w-5 shrink-0 fill-current" aria-hidden="true" />
                <div className="flex flex-col">
                  <span className="text-sm font-extrabold sm:text-base">
                    Tiếp tục chuỗi
                  </span>
                  <span className="font-mono-num text-xs text-[#FEF3C7]">
                    Ngày {savedGame.day} · {formatVND(savedGame.money)} ·{' '}
                    {BRANCHES[savedGame.activeBranchId].shortPinName}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={startGame}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[#786C5E] bg-[#27211D]/90 px-4 py-2.5 text-sm font-bold text-[#F6F1E7] hover:border-[#E5B45B] hover:bg-[#352E28]"
              >
                <RotateCcw className="h-4 w-4 shrink-0 text-[#FCD34D]" aria-hidden="true" />
                <span>Quán mới</span>
              </button>
            </div>
          ) : (
            <div>
              <button
                type="button"
                onClick={startGame}
                className="inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl bg-[#C84B24] px-7 text-base font-extrabold text-white shadow-lg transition-transform hover:bg-[#D9572E] active:scale-[0.98]"
              >
                <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                <span>Chơi ngay</span>
              </button>
            </div>
          )}

          {/* Account / Guest Mode & Leaderboard Row */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#38BDF8]/50 bg-[#182630]/90 px-3.5 text-xs font-bold text-[#BAE6FD] hover:bg-[#0C4A6E]"
            >
              <Cloud className="h-4 w-4 text-[#38BDF8]" />
              <span>
                {cloudUser ? `Cloud: ${cloudUser.shopName}` : 'Tài khoản / Chơi Khách'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setLbOpen(true)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#F59E0B]/50 bg-[#2A211B]/90 px-3.5 text-xs font-bold text-[#FCD34D] hover:bg-[#3B2E24]"
            >
              <Medal className="h-4 w-4 text-[#FBBF24]" />
              <span>Xếp hạng Top 50</span>
            </button>
          </div>
        </div>
      </div>

      {authOpen && <AuthModal onClose={() => setAuthOpen(false)} />}
      {lbOpen && (
        <LeaderboardModal
          onClose={() => setLbOpen(false)}
          onOpenAuth={() => {
            setLbOpen(false);
            setAuthOpen(true);
          }}
        />
      )}
    </main>
  );
}

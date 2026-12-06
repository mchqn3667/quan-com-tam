import { useRef, useState } from 'react';
import {
  Cat,
  MapPin,
  Pause,
  Play,
  Settings,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  ZapOff,
} from 'lucide-react';
import { BRANCHES } from '../data/branches';
import { getXpRequiredForLevel } from '../data/levels';
import { formatGameTime, formatVND } from '../data/menu';
import { useGameStore } from '../store/useGameStore';
import { ChainModal } from './ChainModal';
import { QuestModal } from './QuestModal';
import { SettingsModal } from './SettingsModal';
import { SkinModal } from './SkinModal';

export function TopHud() {
  const [chainOpen, setChainOpen] = useState(false);
  const [questOpen, setQuestOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [skinOpen, setSkinOpen] = useState(false);
  const wasPlayingOnSkinOpen = useRef(false);

  const day = useGameStore((s) => s.day);
  const ownerLevel = useGameStore((s) => s.ownerLevel);
  const ownerXp = useGameStore((s) => s.ownerXp);
  const dailyQuests = useGameStore((s) => s.dailyQuests);
  const unlockedAchievements = useGameStore((s) => s.unlockedAchievements);
  const claimedAchievements = useGameStore((s) => s.claimedAchievements);
  const displayMinute = useGameStore((s) => s.displayMinute);
  const peakLabel = useGameStore((s) => s.peakLabel);
  const cash = useGameStore((s) => s.cash);
  const reputation = useGameStore((s) => s.reputation);
  const ambiancePoints = useGameStore((s) => s.ambiancePoints);
  const activeBranchId = useGameStore((s) => s.activeBranchId);
  const branches = useGameStore((s) => s.branches);
  const isPowerOutageActive = useGameStore((s) => s.isPowerOutageActive);
  const specialComboChance = useGameStore((s) => s.specialComboChance);
  const phase = useGameStore((s) => s.phase);
  const speed = useGameStore((s) => s.speed);
  const muted = useGameStore((s) => s.muted);
  const togglePause = useGameStore((s) => s.togglePause);
  const autoPauseOnBlur = useGameStore((s) => s.autoPauseOnBlur);
  const setSpeed = useGameStore((s) => s.setSpeed);
  const toggleMute = useGameStore((s) => s.toggleMute);

  const handleOpenSkin = () => {
    wasPlayingOnSkinOpen.current = phase === 'PLAYING';
    if (phase === 'PLAYING') {
      autoPauseOnBlur();
    }
    setSkinOpen(true);
  };

  const handleCloseSkin = () => {
    setSkinOpen(false);
    if (wasPlayingOnSkinOpen.current && useGameStore.getState().phase === 'PAUSED') {
      togglePause();
    }
    wasPlayingOnSkinOpen.current = false;
  };

  const isPaused = phase === 'PAUSED';
  const isPrep = phase === 'MORNING_PREP';
  const activeBranch = BRANCHES[activeBranchId];
  const unlockedCount = Object.values(branches).filter((b) => b.unlocked).length;
  const xpNeeded = getXpRequiredForLevel(ownerLevel);
  const xpPct = Math.min(100, Math.round((ownerXp / xpNeeded) * 100));
  const unclaimedCount =
    dailyQuests.filter((q) => q.completed && !q.claimed && !q.failed).length +
    unlockedAchievements.filter((id) => !claimedAchievements.includes(id)).length;

  return (
    <>
      {/* Mobile (< 768px) Compact 1-Row Top HUD (h-11 = 44px) */}
      <header className="flex h-11 shrink-0 items-center justify-between gap-1.5 border-b border-[#3A3129] bg-[#1C1815] px-2 text-[#F6F1E7] md:hidden">
        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
          <button
            type="button"
            data-tutorial-target="hud-chain"
            onClick={() => setChainOpen(true)}
            className="inline-flex h-8 min-w-0 max-w-[78px] shrink items-center gap-1 rounded-md border border-[#4A3F35] bg-[#27211D] px-1.5 text-[11px] font-bold text-[#FCD34D]"
            title={`${activeBranch.name} · Mở Bản đồ Chuỗi`}
          >
            <MapPin className="h-3 w-3 shrink-0 text-[#FB923C]" aria-hidden="true" />
            <span className="truncate">{activeBranch.name.replace('Đường ', '')}</span>
          </button>

          <div
            className="flex flex-col items-center rounded bg-[#2F261E] px-1.5 py-0.5 shrink-0"
            title={`Chủ quán Level ${ownerLevel} · ${ownerXp}/${xpNeeded} XP`}
          >
            <span className="font-mono-num text-[9px] font-extrabold leading-none text-[#FCD34D]">
              LV.{ownerLevel}
            </span>
            <span className="mt-0.5 h-1 w-7 overflow-hidden rounded-full bg-[#4A3F35]">
              <span
                className="block h-full bg-[#FBBF24]"
                style={{ width: `${xpPct}%` }}
              />
            </span>
          </div>

          <span
            className={`font-mono-num text-[11px] font-bold whitespace-nowrap shrink-0 ${
              cash < 200_000 ? 'text-[#F87171]' : 'text-[#6EE7B7]'
            }`}
          >
            {cash >= 1_000_000
              ? `${(cash / 1_000_000).toFixed(1).replace(/\.0$/, '')}tr`
              : `${Math.round(cash / 1000)}k`}
          </span>

          <span className="inline-flex items-center gap-0.5 font-mono-num text-[11px] font-bold text-[#FEF3C7] whitespace-nowrap shrink-0">
            <Star className="h-3 w-3 fill-[#F59E0B] text-[#F59E0B]" aria-hidden="true" />
            {reputation.toFixed(1)}
          </span>

          <span className="inline-flex items-center gap-0.5 font-mono-num text-[11px] font-bold text-[#FDE68A] whitespace-nowrap shrink-0">
            <Sparkles className="h-3 w-3 text-[#FBBF24]" aria-hidden="true" />
            {ambiancePoints}
          </span>

          <span className="font-mono-num text-[11px] font-bold text-[#FCD34D] whitespace-nowrap shrink-0">
            {formatGameTime(displayMinute)}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setQuestOpen(true)}
            aria-label="Nhiệm vụ & Thành tích"
            className="relative flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#4A3F35] bg-[#27211D] text-[#FCD34D]"
          >
            <Trophy className="h-4 w-4" />
            {unclaimedCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#DC2626] px-1 font-mono-num text-[9px] font-extrabold text-white">
                {unclaimedCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={handleOpenSkin}
            aria-label="Đổi Skin Mèo"
            title="Đổi Skin Mèo (12 giống)"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#F59E0B]/50 bg-[#2E241C] text-[#FDE68A] transition-colors active:bg-[#3B2E24]"
          >
            <Cat className="h-4 w-4 text-[#FB923C]" />
          </button>

          <button
            type="button"
            disabled={isPrep}
            onClick={togglePause}
            aria-label={isPaused ? 'Tiếp tục' : 'Tạm dừng'}
            className={`flex h-10 w-10 items-center justify-center rounded-lg border border-[#3A3129] transition-colors disabled:opacity-40 ${
              isPaused
                ? 'bg-[#C84B24] text-white'
                : 'bg-[#27211D] text-[#D6CBB8]'
            }`}
          >
            {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Cài đặt, Sao lưu & Hướng dẫn"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#4A3F35] bg-[#27211D] text-[#FCD34D]"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Tablet / iPad & Desktop (>= 768px) Full Top HUD */}
      <header className="hidden flex-wrap items-center justify-between gap-x-2 gap-y-1.5 border-b border-[#3A3129] bg-[#1C1815] px-3 py-2 text-[#F6F1E7] md:flex lg:gap-x-3 lg:px-5 xl:px-6 xl:py-2.5">
        {/* Left: Brand + Active Branch + Day & Clock */}
        <div className="flex flex-wrap items-center gap-1.5 lg:gap-2.5 min-w-0">
          <h1 className="hidden font-display text-lg font-bold tracking-tight text-[#F8E7C8] whitespace-nowrap shrink-0 lg:block">
            Cơm Tấm Sài Gòn
          </h1>

          <div
            className="flex items-center gap-1.5 rounded-lg border border-[#4A3F35] bg-[#27211D] px-2 py-1 shrink-0"
            title={`Chủ quán Level ${ownerLevel} · ${ownerXp}/${xpNeeded} XP`}
          >
            <span className="font-mono-num text-xs font-extrabold text-[#FCD34D]">
              LV.{ownerLevel}
            </span>
            <div className="flex flex-col">
              <div className="h-1.5 w-14 overflow-hidden rounded-full bg-[#3A3129]">
                <div
                  className="h-full bg-[#F59E0B] transition-all"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
              <span className="mt-0.5 font-mono-num text-[9px] leading-none text-[#C7BAA5]">
                {ownerXp}/{xpNeeded} XP
              </span>
            </div>
          </div>

          <button
            type="button"
            data-tutorial-target="hud-chain"
            onClick={() => setChainOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#4A3F35] bg-[#27211D] px-2.5 text-xs font-bold text-[#FCD34D] transition-colors hover:border-[#D4841A] hover:bg-[#352E28] whitespace-nowrap shrink-0"
            title="Mở Bản đồ Chuỗi 4 Chi nhánh Sài Gòn"
          >
            <MapPin className="h-3.5 w-3.5 text-[#FB923C]" aria-hidden="true" />
            <span>{activeBranch.name}</span>
            <span className="rounded bg-[#3A3129] px-1.5 py-0.5 font-mono-num text-[10px] text-[#F6F1E7]">
              ({unlockedCount}/4)
            </span>
          </button>

          <div className="flex items-center gap-2 text-sm text-[#D6CBB8] whitespace-nowrap">
            <span className="font-semibold text-[#F6F1E7] tabular-nums">Ngày {day}</span>
            <span aria-hidden="true" className="text-[#786C5E]">
              ·
            </span>
            <span className="font-mono-num text-base font-bold text-[#FCD34D]">
              {formatGameTime(displayMinute)}
            </span>
            {isPrep ? (
              <>
                <span aria-hidden="true" className="text-[#786C5E]">
                  ·
                </span>
                <span className="text-xs font-semibold text-[#FBBF24]">Chuẩn bị sáng</span>
              </>
            ) : (
              <>
                {peakLabel && (
                  <>
                    <span aria-hidden="true" className="text-[#786C5E]">
                      ·
                    </span>
                    <span className="text-xs font-semibold text-[#FB923C]">
                      Cao điểm x2
                    </span>
                  </>
                )}
                {isPowerOutageActive && (
                  <span className="inline-flex items-center gap-1 rounded bg-[#7F1D1D] px-2 py-0.5 text-xs font-bold text-[#FECACA]">
                    <ZapOff className="h-3.5 w-3.5" aria-hidden="true" />
                    Cúp điện
                  </span>
                )}
              </>
            )}
          </div>
        </div>

        {/* Center: Shared Cash, Brand Reputation & Ambiance Score */}
        <div className="flex flex-wrap items-center gap-4 text-sm whitespace-nowrap">
          <div className="flex items-baseline gap-2">
            <span className="text-xs text-[#A89B8B]">Ngân quỹ</span>
            <span
              className={`font-mono-num text-base font-bold ${
                cash < 200_000 ? 'text-[#F87171]' : 'text-[#6EE7B7]'
              }`}
            >
              {formatVND(cash)}
            </span>
          </div>

          <span aria-hidden="true" className="h-4 w-px bg-[#443A31]" />

          <div className="flex items-center gap-1.5">
            <Star className="h-4 w-4 fill-[#F59E0B] text-[#F59E0B]" aria-hidden="true" />
            <span className="font-mono-num text-base font-bold text-[#FEF3C7]">
              {reputation.toFixed(1)}
            </span>
            <span className="text-xs text-[#A89B8B]">/ 5.0</span>
          </div>

          <span aria-hidden="true" className="h-4 w-px bg-[#443A31]" />

          <div
            className="flex items-center gap-1.5 cursor-help"
            title={`Điểm Thẩm Mỹ chi nhánh: ${ambiancePoints}đ (bao gồm +15đ Chứng nhận quán ngon Cậu Vàng 50kg) · Tỉ lệ Suất Đặc Biệt: ${Math.round(specialComboChance * 100)}% · Hệ số giá: x${activeBranch.priceMultiplier}`}
          >
            <Sparkles className="h-4 w-4 text-[#FBBF24]" aria-hidden="true" />
            <span className="text-xs text-[#A89B8B]">Thẩm mỹ</span>
            <span className="font-mono-num text-base font-bold text-[#FDE68A]">
              {ambiancePoints}đ
            </span>
            <span className="hidden rounded bg-[#2F2822] px-1.5 py-0.5 font-mono-num text-[11px] font-semibold text-[#FCD34D] xl:inline-block">
              Đặc biệt {Math.round(specialComboChance * 100)}%
            </span>
          </div>
        </div>

        {/* Right: Pause / 1x / 2x Speed Segmented Control + Mute + Settings */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div
            className="flex items-center gap-1 rounded-lg border border-[#3A3129] bg-[#27211D] p-1"
            role="group"
            aria-label="Tốc độ thời gian"
          >
            <button
              type="button"
              disabled={isPrep}
              onClick={togglePause}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#3A3129] bg-[#27211D] text-[#D6CBB8] transition-colors hover:bg-[#352E28] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4841A]"
              title="Tạm dừng hoặc tiếp tục (Phím Space)"
            >
              {isPaused ? (
                <>
                  <Play className="h-3.5 w-3.5" />
                  <span className="hidden xs:inline sm:inline">Tiếp tục</span>
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  <span className="hidden xs:inline sm:inline">Tạm dừng</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={isPrep}
              onClick={() => setSpeed(1)}
              className={`min-h-[38px] sm:h-8 min-w-[38px] rounded-md px-2.5 sm:px-3 font-mono-num text-xs font-bold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4841A] disabled:cursor-not-allowed disabled:opacity-45 ${
                !isPaused && !isPrep && speed === 1
                  ? 'bg-[#1F5E55] text-white'
                  : 'text-[#D6CBB8] hover:bg-[#352E28] hover:text-white'
              }`}
            >
              1x
            </button>

            <button
              type="button"
              disabled={isPrep}
              onClick={() => setSpeed(2)}
              className={`min-h-[38px] sm:h-8 min-w-[38px] rounded-md px-2.5 sm:px-3 font-mono-num text-xs font-bold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4841A] disabled:cursor-not-allowed disabled:opacity-45 ${
                !isPaused && !isPrep && speed === 2
                  ? 'bg-[#D4841A] text-[#1C1815]'
                  : 'text-[#D6CBB8] hover:bg-[#352E28] hover:text-white'
              }`}
            >
              2x
            </button>
          </div>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#3A3129] bg-[#27211D] text-[#D6CBB8] transition-colors hover:bg-[#352E28] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4841A]"
          >
            {muted ? (
              <VolumeX className="h-4 w-4 text-[#F87171]" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={handleOpenSkin}
            aria-label="Đổi Skin Mèo"
            title="Tủ Skin Mèo (12 giống mèo Chibi Mochi)"
            className="flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#F59E0B]/50 bg-[#2E241C] px-2.5 text-xs font-bold text-[#FDE68A] transition-colors hover:border-[#FBBF24] hover:bg-[#3B2E24] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4841A]"
          >
            <Cat className="h-4 w-4 text-[#FB923C]" />
            <span className="hidden lg:inline">Skin Mèo</span>
            <span className="lg:hidden">Skin</span>
          </button>

          <button
            type="button"
            onClick={() => setQuestOpen(true)}
            aria-label="Nhiệm vụ & Thành tích"
            title="Nhiệm vụ hằng ngày & Thành tích toàn chuỗi"
            className="relative flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#4A3F35] bg-[#27211D] px-2.5 text-xs font-bold text-[#FCD34D] transition-colors hover:border-[#D4841A] hover:bg-[#352E28] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4841A]"
          >
            <Trophy className="h-4 w-4" />
            <span className="hidden lg:inline">Nhiệm vụ</span>
            {unclaimedCount > 0 && (
              <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#DC2626] px-1 font-mono-num text-[10px] font-extrabold text-white">
                {unclaimedCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Cài đặt, Sao lưu & Hướng dẫn"
            title="Cài đặt, Sao lưu .json & Hướng dẫn"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#4A3F35] bg-[#27211D] text-[#FCD34D] transition-colors hover:border-[#D4841A] hover:bg-[#352E28] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4841A]"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      {chainOpen && <ChainModal onClose={() => setChainOpen(false)} />}
      {questOpen && <QuestModal onClose={() => setQuestOpen(false)} />}
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
      {skinOpen && <SkinModal onClose={handleCloseSkin} />}
    </>
  );
}

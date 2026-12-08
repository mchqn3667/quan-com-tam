import { useEffect, useRef, useState } from 'react';
import {
  Cat,
  Cloud,
  Flame,
  Gift,
  HelpCircle,
  MapPin,
  Medal,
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
import {
  evaluateDailyLoginStatus,
  getStreakTierVisual,
} from '../data/dailyRewards';
import { getXpRequiredForLevel } from '../data/levels';
import { formatGameTime, formatVND } from '../data/menu';
import { useGameStore } from '../store/useGameStore';
import { AuthModal } from './AuthModal';
import { ChainModal } from './ChainModal';
import { DailyRewardModal } from './DailyRewardModal';
import { LeaderboardModal } from './LeaderboardModal';
import { QuestModal } from './QuestModal';
import { SettingsModal } from './SettingsModal';
import { SkinModal } from './SkinModal';

type OverlayKind =
  | 'chain'
  | 'quest'
  | 'settings'
  | 'skin'
  | 'leaderboard'
  | 'auth'
  | 'daily'
  | null;

const DAILY_POPUP_STORAGE_KEY = 'quan_com_tam_daily_popup_date';

export function TopHud() {
  const [overlay, setOverlay] = useState<OverlayKind>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const wasPlayingRef = useRef(false);

  const day = useGameStore((s) => s.day);
  const shopName = useGameStore((s) => s.shopName);
  const cloudUser = useGameStore((s) => s.cloudUser);
  const ownerLevel = useGameStore((s) => s.ownerLevel);
  const ownerXp = useGameStore((s) => s.ownerXp);
  const dailyQuests = useGameStore((s) => s.dailyQuests);
  const dailyLogin = useGameStore((s) => s.dailyLogin);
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

  const openModal = (kind: Exclude<OverlayKind, null>) => {
    if (overlay === null) {
      wasPlayingRef.current = phase === 'PLAYING';
      if (phase === 'PLAYING') {
        autoPauseOnBlur();
      }
    }
    setOverlay(kind);
  };

  const closeModal = () => {
    setOverlay(null);
    if (wasPlayingRef.current && useGameStore.getState().phase === 'PAUSED') {
      togglePause();
    }
    wasPlayingRef.current = false;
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
  const dailyStatus = evaluateDailyLoginStatus(dailyLogin);
  const streakCount = dailyStatus.effectiveStreak;
  const streakVisual = getStreakTierVisual(Math.max(1, streakCount));

  useEffect(() => {
    if (!dailyStatus.canClaimToday) return;
    if (phase !== 'MORNING_PREP' && phase !== 'PLAYING') return;
    if (overlay !== null) return;
    try {
      const lastShown = window.localStorage.getItem(DAILY_POPUP_STORAGE_KEY);
      if (lastShown === dailyStatus.todayKey) return;
      window.localStorage.setItem(DAILY_POPUP_STORAGE_KEY, dailyStatus.todayKey);
    } catch {
      // Ignore storage errors in restricted environments
    }
    wasPlayingRef.current = phase === 'PLAYING';
    if (phase === 'PLAYING') {
      autoPauseOnBlur();
    }
    setOverlay('daily');
  }, [dailyStatus.canClaimToday, dailyStatus.todayKey, phase, overlay, autoPauseOnBlur]);

  return (
    <>
      {/* Mobile (< 768px) Compact 1-Row Top HUD */}
      <header className="flex h-11 shrink-0 items-center justify-between gap-1 border-b border-[#3A3129] bg-[#1C1815] px-1.5 text-[#F6F1E7] md:hidden">
        <div className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden">
          <button
            type="button"
            data-tutorial-target="hud-chain"
            onClick={() => openModal('chain')}
            className="inline-flex h-8 min-w-0 max-w-[74px] shrink items-center gap-1 rounded-md border border-[#4A3F35] bg-[#27211D] px-1.5 text-[10px] font-bold text-[#FCD34D]"
            title={`${activeBranch.name} (${unlockedCount}/8)`}
          >
            <MapPin className="h-3 w-3 shrink-0 text-[#FB923C]" aria-hidden="true" />
            <span className="truncate">{activeBranch.shortPinName}</span>
          </button>

          <div
            className="flex flex-col items-center rounded bg-[#2F261E] px-1.5 py-0.5 shrink-0"
            title={`LV.${ownerLevel} · ${ownerXp}/${xpNeeded} XP`}
          >
            <span className="font-mono-num text-[9px] font-extrabold leading-none text-[#FCD34D]">
              LV.{ownerLevel}
            </span>
            <span className="mt-0.5 h-1 w-6 overflow-hidden rounded-full bg-[#4A3F35]">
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

          <span className="font-mono-num text-[10px] font-bold text-[#FCD34D] whitespace-nowrap shrink-0">
            {formatGameTime(displayMinute)}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => openModal('daily')}
            aria-label="Điểm danh chuỗi"
            title={`Chuỗi ${streakCount} ngày`}
            className="relative flex h-9 min-w-[36px] items-center justify-center gap-0.5 rounded-lg border border-[#F59E0B]/50 bg-[#2E241C] px-1.5 text-[11px] font-extrabold text-[#FDE68A]"
          >
            {streakCount > 0 ? (
              <>
                <Flame
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ color: streakVisual.flameColor }}
                  aria-hidden="true"
                />
                <span className="font-mono-num">{streakCount}</span>
              </>
            ) : (
              <Gift className="h-4 w-4 text-[#FB923C]" aria-hidden="true" />
            )}
            {dailyStatus.canClaimToday && (
              <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#EF4444] opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#DC2626]" />
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => openModal('leaderboard')}
            aria-label="Xếp hạng"
            title="Bảng xếp hạng Top 50"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#F59E0B]/50 bg-[#2E241C] text-[#FCD34D]"
          >
            <Medal className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => openModal('quest')}
            aria-label="Nhiệm vụ"
            className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[#4A3F35] bg-[#27211D] text-[#FCD34D]"
          >
            <Trophy className="h-4 w-4" />
            {unclaimedCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-[15px] items-center justify-center rounded-full bg-[#DC2626] px-1 font-mono-num text-[9px] font-extrabold text-white">
                {unclaimedCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => openModal('skin')}
            aria-label="Skin Mèo"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#F59E0B]/50 bg-[#2E241C] text-[#FB923C]"
          >
            <Cat className="h-4 w-4" />
          </button>

          <button
            type="button"
            disabled={isPrep}
            onClick={togglePause}
            aria-label={isPaused ? 'Tiếp tục' : 'Tạm dừng'}
            className={`flex h-9 w-9 items-center justify-center rounded-lg border border-[#3A3129] disabled:opacity-40 ${
              isPaused ? 'bg-[#C84B24] text-white' : 'bg-[#27211D] text-[#D6CBB8]'
            }`}
          >
            {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => openModal('settings')}
            aria-label="Cài đặt"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#4A3F35] bg-[#27211D] text-[#FCD34D]"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Tablet / iPad & Desktop (>= 768px) Decluttered Top HUD */}
      <header className="relative hidden flex-wrap items-center justify-between gap-x-2.5 gap-y-1.5 border-b border-[#3A3129] bg-[#1C1815] px-3 py-1.5 text-[#F6F1E7] md:flex lg:px-4 xl:px-5">
        {/* Left: Shop Name (xl) + LV + Branch + Day & Clock */}
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="hidden max-w-[155px] truncate font-display text-sm font-bold text-[#F8E7C8] xl:block">
            {shopName}
          </span>

          <div
            className="flex items-center gap-1.5 rounded-lg border border-[#4A3F35] bg-[#27211D] px-2 py-1 shrink-0"
            title={`${ownerXp}/${xpNeeded} XP`}
          >
            <span className="font-mono-num text-xs font-extrabold text-[#FCD34D]">
              LV.{ownerLevel}
            </span>
            <div className="h-1.5 w-11 overflow-hidden rounded-full bg-[#3A3129]">
              <div
                className="h-full bg-[#F59E0B] transition-all"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            data-tutorial-target="hud-chain"
            onClick={() => openModal('chain')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#4A3F35] bg-[#27211D] px-2.5 text-xs font-bold text-[#FCD34D] transition-colors hover:border-[#D4841A] hover:bg-[#352E28] whitespace-nowrap shrink-0"
            title={activeBranch.name}
          >
            <MapPin className="h-3.5 w-3.5 text-[#FB923C]" aria-hidden="true" />
            <span>{activeBranch.shortPinName}</span>
            <span className="rounded bg-[#3A3129] px-1.5 py-0.5 font-mono-num text-[10px] text-[#F6F1E7]">
              {unlockedCount}/8
            </span>
          </button>

          <div className="flex items-center gap-1.5 text-xs text-[#D6CBB8] whitespace-nowrap">
            <span className="font-bold text-[#F6F1E7] tabular-nums">Ngày {day}</span>
            <span aria-hidden="true" className="text-[#786C5E]">
              ·
            </span>
            <span className="font-mono-num text-sm font-bold text-[#FCD34D]">
              {formatGameTime(displayMinute)}
            </span>
            {!isPrep && peakLabel && (
              <span className="rounded bg-[#7C2D12] px-1.5 py-0.5 text-[10px] font-bold text-[#FDBA74]">
                Cao điểm
              </span>
            )}
            {!isPrep && isPowerOutageActive && (
              <span className="inline-flex items-center gap-1 rounded bg-[#7F1D1D] px-1.5 py-0.5 text-[10px] font-bold text-[#FECACA]">
                <ZapOff className="h-3 w-3" aria-hidden="true" />
                Cúp điện
              </span>
            )}
          </div>
        </div>

        {/* Center: Concise Metrics (Icon + Number + 1-2 Word Keyword) */}
        <div className="flex items-center gap-3 text-sm whitespace-nowrap">
          <span
            className={`font-mono-num text-sm font-extrabold lg:text-base ${
              cash < 200_000 ? 'text-[#F87171]' : 'text-[#6EE7B7]'
            }`}
          >
            {formatVND(cash)}
          </span>

          <span aria-hidden="true" className="h-4 w-px bg-[#443A31]" />

          <div className="flex items-center gap-1">
            <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" aria-hidden="true" />
            <span className="font-mono-num text-sm font-bold text-[#FEF3C7]">
              {reputation.toFixed(1)}
            </span>
          </div>

          <span aria-hidden="true" className="h-4 w-px bg-[#443A31]" />

          <div className="flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5 text-[#FBBF24]" aria-hidden="true" />
            <span className="text-xs text-[#A89B8B]">Thẩm mỹ:</span>
            <span className="font-mono-num text-sm font-bold text-[#FDE68A]">
              {ambiancePoints}
            </span>
            <button
              type="button"
              onClick={() => setInfoOpen((v) => !v)}
              aria-label="Chi tiết chỉ số quán"
              className="ml-0.5 flex h-6 w-6 items-center justify-center rounded-full text-[#A89B8B] hover:bg-[#2F2822] hover:text-[#FCD34D]"
            >
              <HelpCircle className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Right: Speed + Mute + Leaderboard + Skin + Quest + Cloud + Settings */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div
            className="flex items-center gap-0.5 rounded-lg border border-[#3A3129] bg-[#27211D] p-0.5"
            role="group"
            aria-label="Tốc độ"
          >
            <button
              type="button"
              disabled={isPrep}
              onClick={togglePause}
              className={`flex h-9 w-9 items-center justify-center rounded-md transition-colors disabled:opacity-40 ${
                isPaused
                  ? 'bg-[#C84B24] text-white'
                  : 'text-[#D6CBB8] hover:bg-[#352E28] hover:text-white'
              }`}
              title="Tạm dừng / Tiếp tục (Space)"
            >
              {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              disabled={isPrep}
              onClick={() => setSpeed(1)}
              className={`h-9 min-w-[34px] rounded-md px-2 font-mono-num text-xs font-bold transition-colors disabled:opacity-40 ${
                !isPaused && !isPrep && speed === 1
                  ? 'bg-[#1F5E55] text-white'
                  : 'text-[#D6CBB8] hover:bg-[#352E28]'
              }`}
            >
              1x
            </button>

            <button
              type="button"
              disabled={isPrep}
              onClick={() => setSpeed(2)}
              className={`h-9 min-w-[34px] rounded-md px-2 font-mono-num text-xs font-bold transition-colors disabled:opacity-40 ${
                !isPaused && !isPrep && speed === 2
                  ? 'bg-[#D4841A] text-[#1C1815]'
                  : 'text-[#D6CBB8] hover:bg-[#352E28]'
              }`}
            >
              2x
            </button>
          </div>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Bật âm' : 'Tắt âm'}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#3A3129] bg-[#27211D] text-[#D6CBB8] hover:bg-[#352E28] hover:text-white"
          >
            {muted ? (
              <VolumeX className="h-4 w-4 text-[#F87171]" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => openModal('daily')}
            aria-label="Điểm danh chuỗi"
            title={`Điểm danh chuỗi vô tận (${streakCount} ngày)`}
            className="relative flex h-10 items-center gap-1 rounded-lg border border-[#F59E0B]/60 bg-[#2E241C] px-2.5 text-xs font-extrabold text-[#FDE68A] hover:border-[#FBBF24] hover:bg-[#3B2E24]"
          >
            {streakCount > 0 ? (
              <>
                <Flame
                  className="h-4 w-4 shrink-0"
                  style={{ color: streakVisual.flameColor }}
                  aria-hidden="true"
                />
                <span className="font-mono-num">{streakCount}</span>
              </>
            ) : (
              <>
                <Gift className="h-4 w-4 text-[#FB923C]" aria-hidden="true" />
                <span className="hidden xl:inline">Quà</span>
              </>
            )}
            {dailyStatus.canClaimToday && (
              <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#EF4444] opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#DC2626]" />
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => openModal('leaderboard')}
            aria-label="Xếp hạng"
            title="Bảng xếp hạng Top 50"
            className="flex h-10 items-center gap-1.5 rounded-lg border border-[#F59E0B]/50 bg-[#2E241C] px-2.5 text-xs font-bold text-[#FCD34D] hover:border-[#FBBF24] hover:bg-[#3B2E24]"
          >
            <Medal className="h-4 w-4 text-[#FBBF24]" />
            <span className="hidden xl:inline">Xếp hạng</span>
          </button>

          <button
            type="button"
            onClick={() => openModal('skin')}
            aria-label="Skin Mèo"
            title="Tủ 12 Giống Mèo"
            className="flex h-10 items-center gap-1.5 rounded-lg border border-[#F59E0B]/50 bg-[#2E241C] px-2.5 text-xs font-bold text-[#FDE68A] hover:border-[#FBBF24] hover:bg-[#3B2E24]"
          >
            <Cat className="h-4 w-4 text-[#FB923C]" />
            <span className="hidden xl:inline">Skin</span>
          </button>

          <button
            type="button"
            onClick={() => openModal('quest')}
            aria-label="Nhiệm vụ"
            title="Nhiệm vụ & Thành tích"
            className="relative flex h-10 items-center gap-1.5 rounded-lg border border-[#4A3F35] bg-[#27211D] px-2.5 text-xs font-bold text-[#FCD34D] hover:border-[#D4841A] hover:bg-[#352E28]"
          >
            <Trophy className="h-4 w-4" />
            <span className="hidden xl:inline">Nhiệm vụ</span>
            {unclaimedCount > 0 && (
              <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#DC2626] px-1 font-mono-num text-[10px] font-extrabold text-white">
                {unclaimedCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => openModal('auth')}
            aria-label="Tài khoản Cloud"
            title={cloudUser ? `Cloud: ${cloudUser.email}` : 'Tài khoản & Chế độ Khách'}
            className={`flex h-10 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold transition-colors ${
              cloudUser
                ? 'border-[#38BDF8]/50 bg-[#0C4A6E]/50 text-[#BAE6FD] hover:bg-[#075985]/60'
                : 'border-[#4A3F35] bg-[#27211D] text-[#D6CBB8] hover:border-[#38BDF8] hover:text-white'
            }`}
          >
            <Cloud className="h-4 w-4 text-[#38BDF8]" />
            <span className="hidden xl:inline">{cloudUser ? 'Cloud' : 'Khách'}</span>
          </button>

          <button
            type="button"
            onClick={() => openModal('settings')}
            aria-label="Cài đặt"
            title="Cài đặt & Sao lưu"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#4A3F35] bg-[#27211D] text-[#FCD34D] hover:border-[#D4841A] hover:bg-[#352E28]"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>

        {infoOpen && (
          <div className="w-full rounded-lg border border-[#4A3F35] bg-[#27211D] px-3 py-1.5 text-xs text-[#E7DEC9]">
            <strong>{activeBranch.name}</strong> ({activeBranch.perkBadge}) · Giá{' '}
            <strong className="font-mono-num text-[#6EE7B7]">x{activeBranch.priceMultiplier}</strong> ·
            Suất Đặc Biệt{' '}
            <strong className="font-mono-num text-[#FCD34D]">
              {Math.round(specialComboChance * 100)}%
            </strong>{' '}
            · Thẩm mỹ gồm +15 từ Cậu Vàng 50kg · XP: {ownerXp}/{xpNeeded}.
          </div>
        )}
      </header>

      {overlay === 'chain' && <ChainModal onClose={closeModal} />}
      {overlay === 'quest' && <QuestModal onClose={closeModal} />}
      {overlay === 'settings' && (
        <SettingsModal
          onClose={closeModal}
          onOpenAuth={() => setOverlay('auth')}
        />
      )}
      {overlay === 'skin' && <SkinModal onClose={closeModal} />}
      {overlay === 'leaderboard' && (
        <LeaderboardModal
          onClose={closeModal}
          onOpenAuth={() => setOverlay('auth')}
        />
      )}
      {overlay === 'auth' && <AuthModal onClose={closeModal} />}
      {overlay === 'daily' && <DailyRewardModal onClose={closeModal} />}
    </>
  );
}

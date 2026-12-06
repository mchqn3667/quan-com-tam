import { useState } from 'react';
import { Award, Check, CheckCircle2, Clock, Gift, Trophy, X } from 'lucide-react';
import { getXpRequiredForLevel } from '../data/levels';
import { formatVND } from '../data/menu';
import { ACHIEVEMENT_CATALOG } from '../data/questsAndAchievements';
import { useGameStore } from '../store/useGameStore';
import { BottomSheetModal } from './BottomSheetModal';

interface QuestModalProps {
  onClose: () => void;
}

export function QuestModal({ onClose }: QuestModalProps) {
  const [activeTab, setActiveTab] = useState<'daily' | 'achievements'>('daily');

  const day = useGameStore((s) => s.day);
  const ownerLevel = useGameStore((s) => s.ownerLevel);
  const ownerXp = useGameStore((s) => s.ownerXp);
  const dailyQuests = useGameStore((s) => s.dailyQuests);
  const careerStats = useGameStore((s) => s.careerStats);
  const unlockedAchievements = useGameStore((s) => s.unlockedAchievements);
  const claimedAchievements = useGameStore((s) => s.claimedAchievements);

  const claimDailyQuest = useGameStore((s) => s.claimDailyQuest);
  const claimAchievement = useGameStore((s) => s.claimAchievement);

  const xpNeeded = getXpRequiredForLevel(ownerLevel);
  const xpPct = Math.min(100, Math.round((ownerXp / xpNeeded) * 100));

  const claimableDailyCount = dailyQuests.filter(
    (q) => q.completed && !q.claimed && !q.failed,
  ).length;
  const claimableAchCount = unlockedAchievements.filter(
    (id) => !claimedAchievements.includes(id),
  ).length;

  // Sort achievements cleanly: claimable first, then uncompleted, then claimed
  const sortedAchievements = [...ACHIEVEMENT_CATALOG].sort((a, b) => {
    const aUnlocked = unlockedAchievements.includes(a.id);
    const bUnlocked = unlockedAchievements.includes(b.id);
    const aClaimed = claimedAchievements.includes(a.id);
    const bClaimed = claimedAchievements.includes(b.id);

    const aRank = aUnlocked && !aClaimed ? 0 : !aUnlocked ? 1 : 2;
    const bRank = bUnlocked && !bClaimed ? 0 : !bUnlocked ? 1 : 2;
    return aRank - bRank;
  });

  const formatQuestProgress = (metric: string, val: number, target: number) => {
    if (metric === 'daily_revenue') {
      return `${Math.round(val / 1000)}k / ${Math.round(target / 1000)}k`;
    }
    if (metric === 'no_burnt_pork') {
      return val >= target ? 'Đạt chuẩn!' : 'Chờ hết ngày (0 cháy)';
    }
    return `${Math.min(target, val)} / ${target}`;
  };

  return (
    <BottomSheetModal
      ariaLabelledBy="quest-modal-title"
      header={
        <div className="flex items-center justify-between gap-3 border-b border-[#D6CCB9] bg-[#231D18] px-4 py-3 text-[#F6F1E7] sm:px-6 sm:py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <Trophy className="h-5 w-5 shrink-0 text-[#FCD34D]" aria-hidden="true" />
            <div className="min-w-0">
              <h2 id="quest-modal-title" className="font-display text-lg font-bold sm:text-xl">
                Nhiệm Vụ & Thành Tích Chủ Quán
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#D6CBB8]">
                <span className="rounded bg-[#D97706] px-1.5 py-0.5 font-mono-num text-[11px] font-extrabold text-white">
                  LV.{ownerLevel}
                </span>
                <div className="h-2 w-24 overflow-hidden rounded-full bg-[#3A3129]">
                  <div
                    className="h-full bg-[#FCD34D] transition-all"
                    style={{ width: `${xpPct}%` }}
                  />
                </div>
                <span className="font-mono-num text-[11px] font-semibold text-[#FDE68A]">
                  {ownerXp}/{xpNeeded} XP
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg p-1.5 text-[#D6CBB8] hover:bg-[#352E28] hover:text-white"
            aria-label="Đóng hộp thoại Nhiệm vụ và Thành tích"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      }
      bodyClassName="flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#27211D] px-5 text-sm font-bold text-[#F6F1E7] hover:bg-[#3A3129]"
        >
          Đóng
        </button>
      }
    >
      {/* 2 Clear Tabs */}
      <div
        className="mb-4 grid grid-cols-2 gap-2 rounded-xl border border-[#D6CCB9] bg-[#EFE9DC] p-1"
        role="tablist"
        aria-label="Chọn mục Nhiệm vụ hoặc Thành tích"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'daily'}
          onClick={() => setActiveTab('daily')}
          className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors ${
            activeTab === 'daily'
              ? 'bg-[#27211D] text-white shadow-xs'
              : 'text-[#574C40] hover:bg-white/60'
          }`}
        >
          <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Nhiệm Vụ Ngày {day}</span>
          {claimableDailyCount > 0 && (
            <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-[#DC2626] px-1.5 py-0.5 font-mono-num text-[10px] font-extrabold text-white">
              {claimableDailyCount}
            </span>
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'achievements'}
          onClick={() => setActiveTab('achievements')}
          className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors ${
            activeTab === 'achievements'
              ? 'bg-[#1F5E55] text-white shadow-xs'
              : 'text-[#574C40] hover:bg-white/60'
          }`}
        >
          <Award className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Thành Tích ({claimedAchievements.length}/{ACHIEVEMENT_CATALOG.length})
          </span>
          {claimableAchCount > 0 && (
            <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-[#DC2626] px-1.5 py-0.5 font-mono-num text-[10px] font-extrabold text-white">
              {claimableAchCount}
            </span>
          )}
        </button>
      </div>

      {activeTab === 'daily' ? (
        <div className="space-y-3">
          {dailyQuests.map((q) => {
            const pct = q.failed
              ? 0
              : Math.min(100, Math.round((q.progress / q.target) * 100));
            const canClaim = q.completed && !q.claimed && !q.failed;

            return (
              <div
                key={q.id}
                className={`rounded-xl border p-3.5 transition-colors ${
                  q.claimed
                    ? 'border-[#D6CCB9] bg-[#EFE9DC]/65'
                    : q.failed
                      ? 'border-[#FCA5A5] bg-[#FEF2F2]/75'
                      : canClaim
                        ? 'border-[#34D399] bg-[#ECFDF5] ring-1 ring-[#10B981]'
                        : 'border-[#D6CCB9] bg-white'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-[#231C16]">{q.title}</div>
                    <p className="mt-0.5 text-xs text-[#65594C]">{q.description}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-bold">
                      <span className="rounded bg-[#FEF3C7] px-2 py-0.5 font-mono-num text-[#92400E]">
                        +{formatVND(q.rewardCash)}
                      </span>
                      <span className="rounded bg-[#E0F2FE] px-2 py-0.5 font-mono-num text-[#0369A1]">
                        +{q.rewardXp} XP
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {q.claimed ? (
                      <span className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#D1FAE5] px-3 text-xs font-bold text-[#065F46]">
                        <Check className="h-3.5 w-3.5" /> Đã nhận
                      </span>
                    ) : q.failed ? (
                      <span className="inline-flex h-9 items-center rounded-lg bg-[#FEE2E2] px-3 text-xs font-bold text-[#991B1B]">
                        Lỡ cháy sườn
                      </span>
                    ) : canClaim ? (
                      <button
                        type="button"
                        onClick={() => claimDailyQuest(q.id)}
                        className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#16A34A] px-3.5 text-xs font-extrabold text-white shadow-xs hover:bg-[#15803D]"
                      >
                        <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Nhận thưởng</span>
                      </button>
                    ) : (
                      <span className="font-mono-num text-xs font-bold text-[#65594C]">
                        {formatQuestProgress(q.metric, q.progress, q.target)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#E5DEC9]">
                  <div
                    className={`h-full transition-all ${
                      q.failed
                        ? 'bg-[#EF4444]'
                        : q.completed
                          ? 'bg-[#16A34A]'
                          : 'bg-[#D97706]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {sortedAchievements.map((def) => {
            const rawProgress = def.getProgress({
              career: careerStats,
              ownerLevel,
            });
            const clampedProgress = Math.min(def.target, rawProgress);
            const isUnlocked = unlockedAchievements.includes(def.id);
            const isClaimed = claimedAchievements.includes(def.id);
            const canClaim = isUnlocked && !isClaimed;
            const pct = Math.min(100, Math.round((clampedProgress / def.target) * 100));

            return (
              <div
                key={def.id}
                className={`flex flex-col justify-between rounded-xl border p-3.5 ${
                  isClaimed
                    ? 'border-[#D6CCB9] bg-[#EFE9DC]/65'
                    : canClaim
                      ? 'border-[#34D399] bg-[#ECFDF5] ring-1 ring-[#10B981]'
                      : 'border-[#D6CCB9] bg-white'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xl" aria-hidden="true">
                        {def.badge}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-[#231C16]">
                          {def.title}
                        </div>
                        <div className="font-mono-num text-[11px] font-semibold text-[#65594C]">
                          {def.id === 'millionaire_5m'
                            ? `${Math.round(clampedProgress / 1000).toLocaleString('vi-VN')}k / 5.000k`
                            : `${clampedProgress} / ${def.target}`}
                        </div>
                      </div>
                    </div>

                    {isClaimed ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[#D1FAE5] px-2 py-0.5 text-[11px] font-bold text-[#065F46]">
                        <CheckCircle2 className="h-3 w-3" /> Đã nhận
                      </span>
                    ) : canClaim ? (
                      <button
                        type="button"
                        onClick={() => claimAchievement(def.id)}
                        className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg bg-[#16A34A] px-2.5 text-xs font-extrabold text-white hover:bg-[#15803D]"
                      >
                        <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Nhận thưởng</span>
                      </button>
                    ) : (
                      <span className="font-mono-num text-[11px] font-bold text-[#7A6E61]">
                        {pct}%
                      </span>
                    )}
                  </div>

                  <p className="mt-1.5 text-xs text-[#65594C]">{def.description}</p>

                  <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-bold">
                    <span className="rounded bg-[#FEF3C7] px-1.5 py-0.5 font-mono-num text-[#92400E]">
                      +{formatVND(def.rewardCash)}
                    </span>
                    {def.rewardXp > 0 && (
                      <span className="rounded bg-[#E0F2FE] px-1.5 py-0.5 font-mono-num text-[#0369A1]">
                        +{def.rewardXp} XP
                      </span>
                    )}
                    {def.rewardReputation && (
                      <span className="rounded bg-[#FCE7F3] px-1.5 py-0.5 font-mono-num text-[#9D174D]">
                        +{def.rewardReputation.toFixed(2)}★
                      </span>
                    )}
                    {def.rewardFurniture && (
                      <span className="rounded bg-[#DCFCE7] px-1.5 py-0.5 text-[#15803D]">
                        🎁 {def.rewardFurniture.name}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E5DEC9]">
                  <div
                    className={`h-full transition-all ${
                      isUnlocked ? 'bg-[#16A34A]' : 'bg-[#D4841A]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </BottomSheetModal>
  );
}

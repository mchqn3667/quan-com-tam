import { useEffect, useRef, useState } from 'react';
import { Flame, HelpCircle, Sparkles, Trash2 } from 'lucide-react';
import { ECONOMY_CONFIG } from '../data/menu';
import { getWarmingTrayCapacity, useGameStore } from '../store/useGameStore';
import { useIsCoarsePointer } from '../utils/device';

export function GrillPanel() {
  const isCoarsePointer = useIsCoarsePointer();
  const [showHelp, setShowHelp] = useState(false);

  const grills = useGameStore((s) => s.grills);
  const warmingTrayCount = useGameStore((s) => s.warmingTrayCount);
  const upgrades = useGameStore((s) => s.upgrades);
  const furniture = useGameStore((s) => s.furniture);
  const warmingTrayLevel = useGameStore((s) => s.warmingTrayLevel);
  const inventory = useGameStore((s) => s.inventory);
  const interactGrill = useGameStore((s) => s.interactGrill);
  const fillAllEmptyGrills = useGameStore((s) => s.fillAllEmptyGrills);
  const collectAllGoldenGrills = useGameStore((s) => s.collectAllGoldenGrills);

  const hasEmptyGrill = grills.some((g) => g.status === 'empty');
  const hasGoldenGrill = grills.some((g) => g.status === 'golden');

  const barRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const pctRefs = useRef<Record<string, HTMLSpanElement | null>>({});

  const trayCapacity = getWarmingTrayCapacity(upgrades, furniture, warmingTrayLevel);
  const hasHoney = upgrades.includes('honey_marinade');
  const goldenStart = hasHoney
    ? ECONOMY_CONFIG.grillZones.honeyGoldenStart
    : ECONOMY_CONFIG.grillZones.defaultGoldenStart;
  const goldenEnd = hasHoney
    ? ECONOMY_CONFIG.grillZones.honeyGoldenEnd
    : ECONOMY_CONFIG.grillZones.defaultGoldenEnd;

  useEffect(() => {
    const syncBars = () => {
      const latestGrills = useGameStore.getState().grills;
      for (const g of latestGrills) {
        const barEl = barRefs.current[g.id];
        if (barEl) {
          const ratio =
            g.status === 'empty' ? 0 : Math.min(1, Math.max(0, g.progress / 100));
          barEl.style.transform = `scaleX(${ratio})`;
        }
        const pctEl = pctRefs.current[g.id];
        if (pctEl) {
          pctEl.textContent = g.status === 'empty' ? '—' : `${Math.round(g.progress)}%`;
        }
      }
    };

    syncBars();
    const timer = window.setInterval(syncBars, 80);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section
      data-tutorial-target="grill-panel"
      aria-label="Bếp than"
      className="border-b border-[#D6CCB9] bg-[#F6F2EA] px-3 py-2 text-[#231C16] md:border-b-0 lg:border-b lg:px-3.5 xl:px-4"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Flame className="h-4 w-4 text-[#C84B24]" aria-hidden="true" />
          <h2 className="text-sm font-bold text-[#231C16]">Bếp than</h2>
          <button
            type="button"
            onClick={() => setShowHelp((v) => !v)}
            aria-label="Mẹo nướng sườn"
            className="flex h-6 w-6 items-center justify-center rounded-full text-[#7A6E61] hover:bg-[#EAE3D5] hover:text-[#231C16]"
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2.5 text-xs text-[#65594C] whitespace-nowrap">
          <span>
            Sườn:{' '}
            <strong
              className={`font-mono-num font-bold ${
                inventory.suon <= 3 ? 'text-[#DC2626]' : 'text-[#231C16]'
              }`}
            >
              {inventory.suon}
            </strong>
          </span>
          <span className="flex items-center gap-1">
            <span>Khay:</span>
            <strong
              className={`font-mono-num text-sm font-bold ${
                warmingTrayCount === 0
                  ? 'text-[#C84B24]'
                  : warmingTrayCount >= trayCapacity
                    ? 'text-[#D4841A]'
                    : 'text-[#1F5E55]'
              }`}
            >
              {warmingTrayCount}/{trayCapacity}
            </strong>
          </span>
        </div>
      </div>

      {showHelp && (
        <p className="mb-2 rounded-lg border border-[#E5DEC9] bg-white px-2.5 py-1.5 text-[11px] text-[#574C40]">
          Canh vạch <strong>Vàng ({goldenStart}–{goldenEnd}%)</strong> gắp vào khay để nhận{' '}
          <strong>x1.2 tip</strong>. Quá {goldenEnd}% sườn sẽ cháy!
        </p>
      )}

      {/* Quick 1-Tap Batch Actions */}
      <div className={`mb-2 grid grid-cols-2 gap-2 ${isCoarsePointer ? '' : 'md:hidden'}`}>
        <button
          type="button"
          onClick={fillAllEmptyGrills}
          disabled={!hasEmptyGrill}
          className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[#27211D] px-2.5 text-xs font-bold text-[#F6F1E7] transition-colors active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Flame className="h-3.5 w-3.5 text-[#FB923C]" aria-hidden="true" />
          <span>Đặt đầy</span>
        </button>

        <button
          type="button"
          onClick={collectAllGoldenGrills}
          disabled={!hasGoldenGrill}
          className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-bold transition-colors active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 ${
            hasGoldenGrill
              ? 'bg-[#D4841A] text-white'
              : 'border border-[#D6CCB9] bg-white text-[#65594C]'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Gắp vàng</span>
        </button>
      </div>

      <div
        className={`grid grid-cols-3 gap-2 ${
          grills.length > 3 ? 'md:max-h-[210px] md:overflow-y-auto md:pr-0.5' : ''
        }`}
      >
        {grills.map((g) => {
          const statusLabel =
            g.status === 'empty'
              ? 'Trống'
              : g.status === 'burnt'
                ? 'Cháy'
                : g.isAboutToBurn
                  ? '🔥 Sắp cháy'
                  : g.status === 'golden'
                    ? 'Vàng'
                    : 'Sống';

          const actionText =
            g.status === 'empty'
              ? 'Đặt'
              : g.status === 'burnt'
                ? 'Bỏ'
                : g.status === 'golden'
                  ? g.isAboutToBurn
                    ? 'Gắp!'
                    : 'Gắp'
                  : 'Nướng...';

          const cardTone =
            g.status === 'burnt'
              ? 'border-[#DC2626] bg-[#FEF2F2]'
              : g.isAboutToBurn
                ? 'border-2 border-[#EF4444] bg-[#FFF7ED] ring-2 ring-[#EA580C]/45 animate-pulse'
                : g.status === 'golden'
                  ? 'border-[#D4841A] bg-[#FFFBEB]'
                  : 'border-[#D6CCB9] bg-white';

          const btnTone =
            g.status === 'empty'
              ? 'bg-[#27211D] text-[#F6F1E7] hover:bg-[#3A3129]'
              : g.status === 'burnt'
                ? 'bg-[#DC2626] text-white hover:bg-[#B91C1C]'
                : g.isAboutToBurn
                  ? 'bg-[#EA580C] text-white hover:bg-[#C2410C]'
                  : g.status === 'golden'
                    ? 'bg-[#D4841A] text-white hover:bg-[#B86E10]'
                    : 'bg-[#EAE3D5] text-[#65594C]';

          const barFillTone =
            g.status === 'burnt'
              ? 'bg-[#DC2626]'
              : g.isAboutToBurn
                ? 'bg-[#EA580C]'
                : g.status === 'golden'
                  ? 'bg-[#D4841A]'
                  : 'bg-[#D97757]';

          return (
            <div
              key={g.id}
              className={`flex flex-col justify-between rounded-lg border p-2 transition-colors ${cardTone}`}
            >
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-bold text-[#231C16]">
                  {g.label}
                  <span className="ml-0.5 font-mono-num text-[10px] font-medium text-[#7A6E61]">
                    [{g.hotkey}]
                  </span>
                </span>
                <span
                  ref={(el) => {
                    pctRefs.current[g.id] = el;
                  }}
                  className="font-mono-num text-[11px] font-semibold text-[#65594C]"
                >
                  {g.status === 'empty' ? '—' : `${Math.round(g.progress)}%`}
                </span>
              </div>

              <div className="relative mb-1 h-2 w-full overflow-hidden rounded bg-[#E7DFD1]">
                <div
                  className="absolute top-0 bottom-0 bg-[#F59E0B]/30"
                  style={{ left: `${goldenStart}%`, width: `${goldenEnd - goldenStart}%` }}
                  aria-hidden="true"
                />
                <div
                  className="absolute top-0 bottom-0 bg-[#EF4444]/25"
                  style={{ left: `${goldenEnd}%`, right: 0 }}
                  aria-hidden="true"
                />
                <div
                  ref={(el) => {
                    barRefs.current[g.id] = el;
                  }}
                  className={`h-full w-full origin-left ${barFillTone}`}
                  style={{
                    transform: `scaleX(${g.status === 'empty' ? 0 : g.progress / 100})`,
                    transition: 'transform 75ms linear',
                  }}
                />
              </div>

              <div className="mb-1.5 text-[11px]">
                <span
                  className={`font-semibold ${
                    g.status === 'burnt'
                      ? 'text-[#DC2626]'
                      : g.isAboutToBurn
                        ? 'font-extrabold text-[#EA580C]'
                        : g.status === 'golden'
                          ? 'text-[#B45309]'
                          : 'text-[#65594C]'
                  }`}
                >
                  {statusLabel}
                </span>
              </div>

              <button
                type="button"
                onClick={() => interactGrill(g.id)}
                className={`flex min-h-[40px] w-full items-center justify-center gap-1 rounded-md px-2 text-xs font-bold transition-colors whitespace-nowrap ${btnTone}`}
              >
                {g.status === 'burnt' && <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                <span>{actionText}</span>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

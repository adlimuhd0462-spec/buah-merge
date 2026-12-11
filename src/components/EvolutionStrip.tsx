import { ChevronRight } from 'lucide-react';
import { FRUIT_TIERS } from '../game/fruits';
import { FruitBadge } from './FruitBadge';

interface EvolutionStripProps {
  highestTierReached: number;
}

export function EvolutionStrip({ highestTierReached }: EvolutionStripProps) {
  return (
    <section
      aria-label="Fruit evolution chain"
      className="w-full max-w-[820px] mx-auto px-3 pt-1 pb-2"
    >
      <div className="rounded-2xl bg-[#162C22]/90 border border-emerald-900/60 px-3 py-2.5 shadow-lg">
        <div className="flex items-center justify-between gap-4 mb-2 px-1">
          <span className="text-[11px] font-semibold tracking-wide text-emerald-200/80">
            Merge Evolution Chain
          </span>
          <span className="text-[11px] text-emerald-200/60 tabular-nums">
            {highestTierReached + 1} / {FRUIT_TIERS.length} Unlocked
          </span>
        </div>

        <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 items-center">
          {FRUIT_TIERS.map((fruit, idx) => {
            const unlocked = idx <= highestTierReached;
            const isHighest = idx === highestTierReached;
            // Scale icon gently from smaller citrus to larger durian while staying compact
            const iconSize = Math.round(22 + idx * 1.4);

            return (
              <div
                key={fruit.id}
                title={`${fruit.name} (${fruit.malayName}) — ${fruit.points} pts`}
                className={`relative flex flex-col items-center justify-center rounded-xl px-1 py-1.5 transition-colors ${
                  isHighest
                    ? 'bg-amber-500/15 ring-1 ring-amber-400/50'
                    : unlocked
                      ? 'bg-emerald-950/50'
                      : 'bg-emerald-950/25 opacity-60'
                }`}
              >
                <div className="h-9 flex items-center justify-center">
                  <FruitBadge tier={fruit.id} size={iconSize} />
                </div>
                <span
                  className={`mt-0.5 text-[10px] leading-tight font-medium text-center truncate w-full ${
                    isHighest ? 'text-amber-300' : unlocked ? 'text-[#FBF7EE]' : 'text-emerald-200/60'
                  }`}
                >
                  {fruit.shortName}
                </span>
                <span className="text-[9px] leading-tight text-emerald-200/50 truncate w-full text-center hidden md:block">
                  {fruit.malayName}
                </span>

                {idx < FRUIT_TIERS.length - 1 && (
                  <ChevronRight
                    className="hidden sm:block absolute -right-1.5 top-4 w-3 h-3 text-emerald-400/35 pointer-events-none z-10"
                    aria-hidden="true"
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

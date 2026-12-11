import { Award, Eye, RotateCcw, Trophy } from 'lucide-react';
import { FRUIT_TIERS } from '../game/fruits';
import { FruitBadge } from './FruitBadge';

interface GameOverModalProps {
  score: number;
  bestScore: number;
  isNewBest: boolean;
  highestTierReached: number;
  durianCount: number;
  doubleDurianCount: number;
  onInspectBasket: () => void;
  onPlayAgain: () => void;
}

function getDurianAchievementTitle(durianCount: number, doubleDurianCount: number): string {
  if (doubleDurianCount > 0) return 'Supreme Musang King';
  if (durianCount >= 3) return 'Durian Orchard Master';
  if (durianCount === 2) return 'Twin King Collector';
  if (durianCount === 1) return 'King Maker';
  return 'Orchard Challenger';
}

export function GameOverModal({
  score,
  bestScore,
  isNewBest,
  highestTierReached,
  durianCount,
  doubleDurianCount,
  onInspectBasket,
  onPlayAgain,
}: GameOverModalProps) {
  const highestFruit = FRUIT_TIERS[highestTierReached] ?? FRUIT_TIERS[0];
  const achievementTitle = getDurianAchievementTitle(durianCount, doubleDurianCount);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-over-title"
    >
      <div className="animate-modal-pop w-full max-w-sm rounded-3xl bg-[#162C22] border border-emerald-800/70 p-6 shadow-2xl text-center">
        <p className="text-xs font-semibold tracking-wide text-amber-300/90">
          Harvest Complete
        </p>
        <h2
          id="game-over-title"
          className="mt-1 text-3xl font-extrabold tracking-tight text-[#FBF7EE]"
        >
          Basket Full!
        </h2>

        {/* Score summary */}
        <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-[#0F2019] p-4 border border-emerald-900/60">
          <div className="text-left">
            <div className="text-xs text-emerald-200/65">Final Score</div>
            <div className="mt-0.5 text-2xl font-extrabold text-[#FBF7EE] tabular-nums">
              {score.toLocaleString()}
            </div>
          </div>

          <div className="text-right">
            <div className="flex items-center justify-end gap-1 text-xs text-emerald-200/65">
              <Trophy className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              <span>{isNewBest ? 'New Best!' : 'Best Score'}</span>
            </div>
            <div
              className={`mt-0.5 text-2xl font-extrabold tabular-nums ${
                isNewBest ? 'text-amber-300' : 'text-emerald-100'
              }`}
            >
              {bestScore.toLocaleString()}
            </div>
          </div>
        </div>

        {/* King Durian Achievement */}
        <div
          className={`mt-3 flex items-center gap-3.5 rounded-2xl px-4 py-3 border text-left ${
            durianCount > 0
              ? 'bg-amber-500/12 border-amber-400/40'
              : 'bg-[#0F2019]/80 border-emerald-900/50'
          }`}
        >
          <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-[#FAF3E3] shrink-0 shadow-inner">
            <FruitBadge tier={9} size={40} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-xs text-amber-300/90 font-semibold">
              <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{achievementTitle}</span>
            </div>
            <div className="text-base font-bold text-[#FBF7EE] tabular-nums mt-0.5">
              {durianCount === 1
                ? '1 King Durian Harvested'
                : `${durianCount} King Durians Harvested`}
            </div>
            {doubleDurianCount > 0 && (
              <div className="text-xs text-amber-300/85 tabular-nums">
                {doubleDurianCount}× Double Durian Bonus
              </div>
            )}
          </div>
        </div>

        {/* Highest Fruit Reached */}
        <div className="mt-3 flex items-center gap-3.5 rounded-2xl bg-[#0F2019]/80 px-4 py-3 border border-emerald-900/50 text-left">
          <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-[#FAF3E3] shrink-0 shadow-inner">
            <FruitBadge tier={highestFruit.id} size={40} />
          </div>
          <div className="min-w-0">
            <div className="text-xs text-emerald-200/65">Highest Fruit Reached</div>
            <div className="text-base font-bold text-[#FBF7EE] truncate">
              {highestFruit.name}
            </div>
            <div className="text-xs text-amber-300/85 truncate">
              {highestFruit.malayName} · Tier {highestFruit.id + 1} / {FRUIT_TIERS.length}
            </div>
          </div>
        </div>

        {/* Actions: Inspect Basket toggle & Main Lagi */}
        <div className="mt-5 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onInspectBasket}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F2019] hover:bg-[#1A3529] border border-emerald-800/80 text-emerald-100 font-semibold text-sm py-3 px-4 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 whitespace-nowrap"
          >
            <Eye className="w-4 h-4" aria-hidden="true" />
            <span>See Basket</span>
          </button>

          <button
            type="button"
            onClick={onPlayAgain}
            autoFocus
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-[#14231B] font-bold text-sm py-3 px-4 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Main Lagi</span>
          </button>
        </div>
      </div>
    </div>
  );
}

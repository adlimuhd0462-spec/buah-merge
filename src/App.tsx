import { useCallback, useEffect, useState } from 'react';
import { Eye, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { FRUIT_TIERS, pickRandomDropTier } from './game/fruits';
import { MergeEvent } from './game/physics';
import { soundEngine } from './game/sound';
import { EvolutionStrip } from './components/EvolutionStrip';
import { FruitBadge } from './components/FruitBadge';
import { GameCanvas } from './components/GameCanvas';
import { GameOverModal } from './components/GameOverModal';

const BEST_SCORE_KEY = 'buah_merge_best_score_v1';

function readSavedBestScore(): number {
  try {
    const raw = localStorage.getItem(BEST_SCORE_KEY);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export default function App() {
  const [gameKey, setGameKey] = useState(1);
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState<number>(() => readSavedBestScore());
  const [isNewBest, setIsNewBest] = useState(false);

  const [currentTier, setCurrentTier] = useState<number>(() => pickRandomDropTier());
  const [nextTier, setNextTier] = useState<number>(() => pickRandomDropTier());
  const [highestTierReached, setHighestTierReached] = useState<number>(0);
  const [durianCount, setDurianCount] = useState<number>(0);
  const [doubleDurianCount, setDoubleDurianCount] = useState<number>(0);

  const [hasDroppedOnce, setHasDroppedOnce] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isInspectingBasket, setIsInspectingBasket] = useState(false);
  const [isMuted, setIsMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [celebrationBanner, setCelebrationBanner] = useState<string | null>(null);

  useEffect(() => {
    if (score > bestScore) {
      setBestScore(score);
      setIsNewBest(true);
      try {
        localStorage.setItem(BEST_SCORE_KEY, String(score));
      } catch {
        // Ignore storage errors
      }
    }
  }, [score, bestScore]);

  useEffect(() => {
    if (!celebrationBanner) return;
    const timer = window.setTimeout(() => setCelebrationBanner(null), 2600);
    return () => window.clearTimeout(timer);
  }, [celebrationBanner]);

  const handleDropFruit = useCallback(() => {
    setHasDroppedOnce(true);
    setHighestTierReached((prev) => Math.max(prev, currentTier));
    setCurrentTier(nextTier);
    setNextTier(pickRandomDropTier());
  }, [currentTier, nextTier]);

  const handleMerge = useCallback((ev: MergeEvent) => {
    setScore((prev) => prev + ev.pointsAwarded);
    setHighestTierReached((prev) => Math.max(prev, ev.newTier));

    if (ev.isDoubleDurianBonus) {
      setDoubleDurianCount((prev) => prev + 1);
      setCelebrationBanner(`Musang King Double Bonus! +${ev.pointsAwarded} pts`);
    } else if (ev.isDurianCreation) {
      setDurianCount((prev) => prev + 1);
      setCelebrationBanner('King Durian Unlocked! Long live Musang King!');
    }
  }, []);

  const handleGameOver = useCallback(() => {
    setIsInspectingBasket(false);
    setIsGameOver(true);
  }, []);

  const handleRestart = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    setGameKey((k) => k + 1);
    setScore(0);
    setIsNewBest(false);
    setCurrentTier(pickRandomDropTier());
    setNextTier(pickRandomDropTier());
    setHighestTierReached(0);
    setDurianCount(0);
    setDoubleDurianCount(0);
    setHasDroppedOnce(false);
    setIsGameOver(false);
    setIsInspectingBasket(false);
    setCelebrationBanner(null);
  }, []);

  const handleToggleMute = useCallback(() => {
    const nextMuted = soundEngine.toggleMute();
    setIsMuted(nextMuted);
  }, []);

  const nextFruit = FRUIT_TIERS[nextTier];

  return (
    <div className="min-h-dvh flex flex-col justify-between bg-[#0F2019] text-[#FBF7EE]">
      {/* Top HUD Bar */}
      <header className="w-full max-w-[820px] mx-auto px-4 pt-3 pb-2 flex items-center justify-between gap-4">
        {/* Brand Title */}
        <div className="shrink-0">
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#FBF7EE] whitespace-nowrap">
            Buah Merge
          </h1>
        </div>

        {/* Live Score & Best Score */}
        <div className="flex items-center gap-5 sm:gap-7">
          <div className="text-right sm:text-left">
            <div className="text-[11px] font-medium text-emerald-200/65">Score</div>
            <div className="text-lg sm:text-xl font-extrabold text-[#FBF7EE] tabular-nums leading-tight">
              {score.toLocaleString()}
            </div>
          </div>

          <div className="h-7 w-px bg-emerald-800/60" aria-hidden="true" />

          <div className="text-right sm:text-left">
            <div className="text-[11px] font-medium text-emerald-200/65">Best</div>
            <div className="text-lg sm:text-xl font-extrabold text-amber-300 tabular-nums leading-tight">
              {bestScore.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Next Fruit Bubble + Utility Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          <div
            className="flex items-center gap-2 rounded-xl bg-[#162C22] border border-emerald-800/70 px-2.5 py-1.5"
            title={`Next fruit: ${nextFruit.name} (${nextFruit.malayName})`}
          >
            <div className="hidden sm:block text-right">
              <div className="text-[10px] font-medium text-emerald-200/65 leading-none">
                Next
              </div>
              <div className="text-xs font-semibold text-[#FBF7EE] leading-tight mt-0.5 whitespace-nowrap">
                {nextFruit.shortName}
              </div>
            </div>
            <div className="w-8 h-8 rounded-lg bg-[#FAF3E3] flex items-center justify-center shadow-inner">
              <FruitBadge tier={nextTier} size={28} />
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={isMuted ? 'Unmute sound effects' : 'Mute sound effects'}
            title={isMuted ? 'Unmute audio' : 'Mute audio'}
            className="w-10 h-10 rounded-xl bg-[#162C22] hover:bg-[#1D392C] border border-emerald-800/70 flex items-center justify-center text-emerald-100 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-emerald-200/60" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4 text-amber-300" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={handleRestart}
            aria-label="Restart game"
            title="Restart game"
            className="w-10 h-10 rounded-xl bg-[#162C22] hover:bg-[#1D392C] border border-emerald-800/70 flex items-center justify-center text-emerald-100 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Main Fruit Drop Arena */}
      <main className="flex-1 flex flex-col items-center justify-center px-3 py-1 relative">
        {celebrationBanner && (
          <div
            role="status"
            className="animate-modal-pop absolute top-2 left-1/2 -translate-x-1/2 z-20 pointer-events-none whitespace-nowrap rounded-xl bg-amber-500 text-[#14231B] px-4 py-1.5 text-sm font-extrabold shadow-lg"
          >
            {celebrationBanner}
          </div>
        )}

        <GameCanvas
          gameKey={gameKey}
          currentTier={currentTier}
          isGameOver={isGameOver}
          hasDroppedOnce={hasDroppedOnce}
          onDropFruit={handleDropFruit}
          onMerge={handleMerge}
          onGameOver={handleGameOver}
        />
      </main>

      {/* Mini Evolution Reference Strip */}
      <EvolutionStrip highestTierReached={highestTierReached} />

      {/* Floating bar when inspecting the full basket after Game Over */}
      {isGameOver && isInspectingBasket && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 rounded-2xl bg-[#162C22]/95 border border-emerald-700/80 px-3 py-2 shadow-2xl backdrop-blur-xs">
          <span className="text-xs font-semibold text-emerald-100/90 px-2 whitespace-nowrap">
            Basket Inspection
          </span>
          <button
            type="button"
            onClick={() => setIsInspectingBasket(false)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2019] hover:bg-[#1D392C] border border-emerald-800/80 px-3 py-2 text-xs font-semibold text-[#FBF7EE] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>View Summary</span>
          </button>
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 px-3 py-2 text-xs font-bold text-[#14231B] transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Main Lagi</span>
          </button>
        </div>
      )}

      {/* Game Over Modal */}
      {isGameOver && !isInspectingBasket && (
        <GameOverModal
          score={score}
          bestScore={bestScore}
          isNewBest={isNewBest}
          highestTierReached={highestTierReached}
          durianCount={durianCount}
          doubleDurianCount={doubleDurianCount}
          onInspectBasket={() => setIsInspectingBasket(true)}
          onPlayAgain={handleRestart}
        />
      )}
    </div>
  );
}

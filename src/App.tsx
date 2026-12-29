import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { History, Trash2, UtensilsCrossed } from 'lucide-react';
import restaurantsData from './data/restaurants.json';
import { WeatherCard } from './components/WeatherCard';
import { FilterCard } from './components/FilterCard';
import { CandidatePoolCard } from './components/CandidatePoolCard';
import { SlotMachineCard, type ReelState } from './components/SlotMachineCard';
import { MobileActionBar } from './components/MobileActionBar';
import {
  createInitialWeatherState,
  createManualWeather,
  fetchWestBundWeather,
} from './services/weather';
import {
  clearHistory,
  getRecentPickCounts,
  loadRecentHistory,
  recordPick,
} from './utils/storage';
import {
  buildReelStrip,
  buildWeChatShareCopy,
  computeWeightedCandidates,
  filterRestaurants,
  pickWeightedRestaurant,
} from './utils/decisionEngine';
import { launchConfetti } from './utils/confetti';
import type {
  DecisionOutcome,
  FilterState,
  GroupSize,
  HistoryEntry,
  ManualWeatherPreset,
  Restaurant,
  WeatherState,
} from './types';

const ALL_RESTAURANTS = restaurantsData as Restaurant[];

const DEFAULT_FILTERS: FilterState = {
  groupSize: 'medium',
  indoorOnly: false,
};

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    textarea.remove();
    return ok;
  } catch {
    return false;
  }
}

export default function App() {
  const [weather, setWeather] = useState<WeatherState>(() => createInitialWeatherState());
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [blacklistedIds, setBlacklistedIds] = useState<Set<string>>(() => new Set());
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadRecentHistory());

  const [isSpinning, setIsSpinning] = useState(false);
  const [reel, setReel] = useState<ReelState | null>(null);
  const [decision, setDecision] = useState<DecisionOutcome | null>(null);
  const [rerollCount, setRerollCount] = useState(0);
  const [copied, setCopied] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  const weatherRequestRef = useRef<AbortController | null>(null);
  const pendingOutcomeRef = useRef<{ reelId: number; outcome: DecisionOutcome } | null>(null);
  const hasDrawnOnceRef = useRef(false);
  const reelIdCounterRef = useRef(0);
  const confettiCleanupRef = useRef<(() => void) | null>(null);
  const copyResetTimerRef = useRef<number | null>(null);

  const loadLiveWeather = useCallback(async () => {
    weatherRequestRef.current?.abort();
    const controller = new AbortController();
    weatherRequestRef.current = controller;

    setWeather((prev) => ({
      ...prev,
      status: 'loading',
      conditionLabel: '获取中',
      errorMessage: undefined,
    }));

    try {
      const liveState = await fetchWestBundWeather(controller.signal, 5000);
      if (controller.signal.aborted) return;
      setWeather(liveState);
    } catch (err) {
      if (controller.signal.aborted) return;
      const message =
        err instanceof Error && err.message
          ? err.message
          : '实时天气拉取失败，可手动点选下方天气状态。';
      setWeather((prev) => ({
        ...prev,
        status: 'error',
        condition: prev.status === 'manual' ? prev.condition : 'sunny',
        conditionLabel: prev.status === 'manual' ? prev.conditionLabel : '未获取',
        isManualOverride: false,
        broadcast: '气象台信号掉线了，不妨先凭窗外体感手动点一下天气状态吧。',
        errorMessage: message,
      }));
    }
  }, []);

  useEffect(() => {
    void loadLiveWeather();
    return () => {
      weatherRequestRef.current?.abort();
      confettiCleanupRef.current?.();
      if (copyResetTimerRef.current !== null) {
        window.clearTimeout(copyResetTimerRef.current);
      }
    };
  }, [loadLiveWeather]);

  const handleSelectManualWeather = useCallback((preset: ManualWeatherPreset) => {
    weatherRequestRef.current?.abort();
    const manualState = createManualWeather(preset);
    setWeather(manualState);
    setAnnouncement(`已切换为手动天气：${manualState.conditionLabel}`);
  }, []);

  const recentCounts = useMemo(() => getRecentPickCounts(history), [history]);

  const matchedRestaurants = useMemo(
    () => filterRestaurants(ALL_RESTAURANTS, filters),
    [filters],
  );

  const eligibleRestaurants = useMemo(
    () => matchedRestaurants.filter((item) => !blacklistedIds.has(item.id)),
    [matchedRestaurants, blacklistedIds],
  );

  const weightedCandidates = useMemo(
    () => computeWeightedCandidates(eligibleRestaurants, weather.condition, recentCounts),
    [eligibleRestaurants, weather.condition, recentCounts],
  );

  const handleChangeGroupSize = useCallback((groupSize: GroupSize) => {
    setFilters((prev) => ({ ...prev, groupSize }));
  }, []);

  const handleToggleIndoorOnly = useCallback((indoorOnly: boolean) => {
    setFilters((prev) => ({ ...prev, indoorOnly }));
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setAnnouncement('已重置筛选条件');
  }, []);

  const handleToggleBlacklist = useCallback((id: string) => {
    setBlacklistedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const handleRestoreBlacklist = useCallback(() => {
    setBlacklistedIds(new Set());
    setAnnouncement('已恢复今日所有被拉黑的餐厅');
  }, []);

  const handleClearHistory = useCallback(() => {
    clearHistory();
    setHistory([]);
    setAnnouncement('已清空近3天抽签记录');
  }, []);

  const handleSpin = useCallback(() => {
    if (isSpinning || weightedCandidates.length === 0) return;

    const picked = pickWeightedRestaurant(weightedCandidates, decision?.restaurant.id);
    if (!picked) return;

    const nextRerollCount = hasDrawnOnceRef.current ? rerollCount + 1 : 0;
    hasDrawnOnceRef.current = true;
    setRerollCount(nextRerollCount);
    setCopied(false);

    const { items, winnerIndex } = buildReelStrip(eligibleRestaurants, picked.restaurant);
    const nextReelId = reelIdCounterRef.current + 1;
    reelIdCounterRef.current = nextReelId;

    pendingOutcomeRef.current = {
      reelId: nextReelId,
      outcome: {
        restaurant: picked.restaurant,
        weatherBoosted: picked.weatherBoosted,
        recentCount: picked.recentCount,
        decidedAt: Date.now(),
      },
    };

    setReel({ id: nextReelId, items, winnerIndex });
    setIsSpinning(true);
  }, [decision?.restaurant.id, eligibleRestaurants, isSpinning, rerollCount, weightedCandidates]);

  const handleSpinAndScroll = useCallback(() => {
    handleSpin();
    const stage = document.getElementById('decision-stage');
    if (stage) {
      const prefersReducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches;
      stage.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  }, [handleSpin]);

  const handleSpinAnimationDone = useCallback((reelId: number) => {
    const pending = pendingOutcomeRef.current;
    if (!pending || pending.reelId !== reelId) return;

    pendingOutcomeRef.current = null;
    setIsSpinning(false);
    setDecision(pending.outcome);
    setHistory(recordPick(pending.outcome.restaurant.id));
    setAnnouncement(`今日天选午饭：${pending.outcome.restaurant.name}`);

    confettiCleanupRef.current?.();
    const stageEl = document.getElementById('decision-stage');
    const rect = stageEl?.getBoundingClientRect();
    confettiCleanupRef.current = launchConfetti(
      rect
        ? {
            x: rect.left + rect.width / 2,
            y: Math.max(80, Math.min(window.innerHeight * 0.45, rect.top + 140)),
          }
        : undefined,
    );
  }, []);

  const shareCopy = useMemo(() => {
    if (!decision) return '';
    return buildWeChatShareCopy({
      restaurant: decision.restaurant,
      weather,
      groupSize: filters.groupSize,
      rerollCount,
    });
  }, [decision, filters.groupSize, rerollCount, weather]);

  const handleCopyShare = useCallback(async () => {
    if (!shareCopy) return;
    const ok = await copyTextToClipboard(shareCopy);
    if (ok) {
      setCopied(true);
      setAnnouncement('已复制微信群甩锅文案');
      if (copyResetTimerRef.current !== null) {
        window.clearTimeout(copyResetTimerRef.current);
      }
      copyResetTimerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 2500);
    } else {
      setAnnouncement('自动复制失败，请长按或选中下方文案预览复制');
    }
  }, [shareCopy]);

  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-4 pt-6 pb-28 sm:px-6 sm:pt-8 lg:pb-12">
      {/* Screen reader live region */}
      <div className="visually-hidden" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {/* Header */}
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand text-white shadow-[0_6px_16px_-6px_rgba(242,92,42,0.65)]">
            <UtensilsCrossed className="size-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-ink sm:text-3xl">
              传媒港吃什么
            </h1>
            <p className="mt-0.5 text-sm font-medium text-ink-soft">
              上海徐汇 · 西岸传媒港午饭决策机
            </p>
          </div>
        </div>

        {history.length > 0 && (
          <div className="flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs text-ink-soft">
            <History className="size-3.5 text-citrus" aria-hidden="true" />
            <span className="tabular-nums">已记忆近3天 {history.length} 次抽签</span>
            <button
              type="button"
              onClick={handleClearHistory}
              className="ml-1 inline-flex cursor-pointer items-center gap-1 rounded-full bg-surface-muted px-2 py-0.5 font-semibold text-ink-soft transition-colors hover:bg-brand-soft hover:text-brand-deep"
            >
              <Trash2 className="size-3" aria-hidden="true" />
              清空
            </button>
          </div>
        )}
      </header>

      {/* Main Bento Grid */}
      <main className="grid flex-1 grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-7">
          <WeatherCard
            weather={weather}
            onSelectManualWeather={handleSelectManualWeather}
            onRefreshLive={() => void loadLiveWeather()}
          />
          <FilterCard
            filters={filters}
            weatherCondition={weather.condition}
            onChangeGroupSize={handleChangeGroupSize}
            onToggleIndoorOnly={handleToggleIndoorOnly}
          />
          <CandidatePoolCard
            matchedRestaurants={matchedRestaurants}
            blacklistedIds={blacklistedIds}
            recentCounts={recentCounts}
            onToggleBlacklist={handleToggleBlacklist}
            onRestoreBlacklist={handleRestoreBlacklist}
            onResetFilters={handleResetFilters}
          />
        </div>

        <div className="lg:sticky lg:top-6 lg:col-span-5">
          <SlotMachineCard
            eligibleCount={eligibleRestaurants.length}
            isSpinning={isSpinning}
            reel={reel}
            decision={decision}
            rerollCount={rerollCount}
            weather={weather}
            shareCopy={shareCopy}
            copied={copied}
            onSpin={handleSpin}
            onCopyShare={() => void handleCopyShare()}
            onSpinAnimationDone={handleSpinAnimationDone}
          />
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-xs text-ink-muted">
        <p>
          餐厅清单独立存放在 <code className="rounded bg-surface-muted px-1.5 py-0.5 text-ink-soft">src/data/restaurants.json</code>，随时自由增删私藏好店。
        </p>
        <p>祝西岸打工人今天干饭愉快，下午不犯困</p>
      </footer>

      {/* Mobile Sticky Action Bar */}
      <MobileActionBar
        eligibleCount={eligibleRestaurants.length}
        hasDecision={Boolean(decision)}
        isSpinning={isSpinning}
        copied={copied}
        onSpinAndScroll={handleSpinAndScroll}
        onCopyShare={() => void handleCopyShare()}
      />
    </div>
  );
}

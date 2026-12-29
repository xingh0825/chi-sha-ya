import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import restaurantsData from './data/restaurants.json';
import { HoverCollapsible } from './components/HoverCollapsible';
import { WeatherCard } from './components/WeatherCard';
import { FilterCard } from './components/FilterCard';
import { CandidatePoolCard } from './components/CandidatePoolCard';
import { SlotMachineCard, type ReelState } from './components/SlotMachineCard';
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
  getRecommendationReason,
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
            y: Math.max(80, Math.min(window.innerHeight * 0.45, rect.top + 120)),
          }
        : undefined,
    );
  }, []);

  const recommendationReason = useMemo(() => {
    if (!decision) return '';
    return getRecommendationReason(decision.restaurant, weather);
  }, [decision, weather]);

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
      setAnnouncement('自动复制失败，请展开查看文案后手动复制');
    }
  }, [shareCopy]);

  const blacklistedInMatchCount = matchedRestaurants.length - eligibleRestaurants.length;
  const blacklistSummary =
    blacklistedInMatchCount > 0
      ? `已拉黑 ${blacklistedInMatchCount} 家 · 剩 ${eligibleRestaurants.length} 家`
      : `全部 ${eligibleRestaurants.length} 家参与`;

  const headerWeatherLabel =
    weather.status === 'loading'
      ? '天气获取中'
      : weather.status === 'error'
        ? '天气获取失败'
        : `${Math.round(weather.temperature)}° ${weather.conditionLabel}`;

  const weatherRowSummary =
    weather.status === 'loading'
      ? '获取中'
      : weather.status === 'error'
        ? '获取失败 · 移入切换'
        : `${weather.isManualOverride ? '手动' : '实时'} · ${Math.round(weather.temperature)}° ${weather.conditionLabel}`;

  const preferencesSummary = `室内限定：${filters.indoorOnly ? '开' : '关'}${
    history.length > 0 ? ` · 记忆 ${history.length} 次` : ''
  }`;

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-4 py-8 sm:px-6 sm:py-14">
      {/* Screen reader live region */}
      <div className="visually-hidden" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {/* Minimal Header */}
      <header className="mb-6 flex items-baseline justify-between gap-4">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <h1 className="font-serif text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            传媒港吃什么
          </h1>
          <span className="text-xs text-ink-muted">西岸传媒港</span>
        </div>

        <span className="shrink-0 text-xs text-ink-soft tabular-nums">
          {headerWeatherLabel}
        </span>
      </header>

      {/* Single-Column Simplified Main Content */}
      <main className="flex flex-col gap-4">
        <SlotMachineCard
          groupSize={filters.groupSize}
          eligibleCount={eligibleRestaurants.length}
          isSpinning={isSpinning}
          reel={reel}
          decision={decision}
          rerollCount={rerollCount}
          recommendationReason={recommendationReason}
          shareCopy={shareCopy}
          copied={copied}
          onChangeGroupSize={handleChangeGroupSize}
          onRestoreBlacklist={handleRestoreBlacklist}
          onSpin={handleSpin}
          onCopyShare={() => void handleCopyShare()}
          onSpinAnimationDone={handleSpinAnimationDone}
        />

        {/* Hover-to-expand secondary settings */}
        <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          <HoverCollapsible label="今日拉黑" summary={blacklistSummary}>
            <CandidatePoolCard
              matchedRestaurants={matchedRestaurants}
              blacklistedIds={blacklistedIds}
              recentCounts={recentCounts}
              onToggleBlacklist={handleToggleBlacklist}
              onRestoreBlacklist={handleRestoreBlacklist}
            />
          </HoverCollapsible>

          <HoverCollapsible label="天气播报与手动切换" summary={weatherRowSummary}>
            <WeatherCard
              weather={weather}
              onSelectManualWeather={handleSelectManualWeather}
              onRefreshLive={() => void loadLiveWeather()}
            />
          </HoverCollapsible>

          <HoverCollapsible label="偏好与记录" summary={preferencesSummary}>
            <FilterCard
              indoorOnly={filters.indoorOnly}
              historyCount={history.length}
              onToggleIndoorOnly={handleToggleIndoorOnly}
              onClearHistory={handleClearHistory}
            />
          </HoverCollapsible>
        </div>
      </main>

      {/* Minimal Footer */}
      <footer className="mt-8 text-center text-xs text-ink-muted">
        备选数据位于 <code className="rounded bg-surface-subtle px-1.5 py-0.5 text-ink-soft">src/data/restaurants.json</code>
      </footer>
    </div>
  );
}

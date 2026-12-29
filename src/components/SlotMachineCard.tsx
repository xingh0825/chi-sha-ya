import { useEffect, useRef } from 'react';
import {
  Check,
  Clock,
  Copy,
  Dices,
  Footprints,
  MapPin,
  PartyPopper,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import type { DecisionOutcome, Restaurant, WeatherState } from '../types';
import {
  getRecommendationReason,
  getRerollEasterEgg,
} from '../utils/decisionEngine';

const ROW_HEIGHT = 52;
const SPIN_DURATION_MS = 1500;

export interface ReelState {
  id: number;
  items: Restaurant[];
  winnerIndex: number;
}

interface SlotMachineCardProps {
  eligibleCount: number;
  isSpinning: boolean;
  reel: ReelState | null;
  decision: DecisionOutcome | null;
  rerollCount: number;
  weather: WeatherState;
  shareCopy: string;
  copied: boolean;
  onSpin: () => void;
  onCopyShare: () => void;
  onSpinAnimationDone: (reelId: number) => void;
}

export function SlotMachineCard({
  eligibleCount,
  isSpinning,
  reel,
  decision,
  rerollCount,
  weather,
  shareCopy,
  copied,
  onSpin,
  onCopyShare,
  onSpinAnimationDone,
}: SlotMachineCardProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const doneCallbackRef = useRef(onSpinAnimationDone);
  doneCallbackRef.current = onSpinAnimationDone;

  useEffect(() => {
    if (!reel || !isSpinning) return;

    const targetY = -Math.max(0, reel.winnerIndex - 1) * ROW_HEIGHT;
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    const track = trackRef.current;
    if (!track || prefersReducedMotion) {
      if (track) {
        track.style.transform = `translate3d(0, ${targetY}px, 0)`;
      }
      const timer = window.setTimeout(() => {
        doneCallbackRef.current(reel.id);
      }, 60);
      return () => window.clearTimeout(timer);
    }

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      track.style.transform = `translate3d(0, ${targetY}px, 0)`;
      doneCallbackRef.current(reel.id);
    };

    const animation = track.animate(
      [
        { transform: 'translate3d(0, 0px, 0)' },
        { transform: `translate3d(0, ${targetY}px, 0)` },
      ],
      {
        duration: SPIN_DURATION_MS,
        easing: 'cubic-bezier(0.12, 0.85, 0.22, 1)',
        fill: 'forwards',
      },
    );

    const onFinish = () => finish();
    animation.addEventListener('finish', onFinish, { once: true });
    // Safety fallback in case the animation event is suppressed in background tabs
    const safetyTimer = window.setTimeout(finish, SPIN_DURATION_MS + 180);

    return () => {
      animation.removeEventListener('finish', onFinish);
      animation.cancel();
      window.clearTimeout(safetyTimer);
    };
  }, [reel, isSpinning]);

  const easterEgg = getRerollEasterEgg(rerollCount);
  const canSpin = !isSpinning && eligibleCount > 0;
  const idleNames = ['今天午饭吃点啥？', '点击下方「帮我决定」', '传媒港美食转盘待命中'];

  return (
    <section
      id="decision-stage"
      className="bento-card-warm p-5 sm:p-6"
      aria-labelledby="decision-heading"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Dices className="size-5 text-brand" aria-hidden="true" />
          <h2 id="decision-heading" className="text-base font-bold text-ink">
            命运老虎机
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {rerollCount > 0 && (
            <span className="rounded-full bg-citrus-soft px-2.5 py-0.5 text-xs font-bold text-[#9E5A00] tabular-nums">
              已反悔 {rerollCount} 次
            </span>
          )}
          <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-xs font-semibold text-ink-soft tabular-nums">
            池内 {eligibleCount} 家
          </span>
        </div>
      </div>

      {/* Slot Machine Viewport */}
      <div className="slot-viewport" aria-label="餐厅滚动抽签区">
        <div className="slot-highlight-band" aria-hidden="true" />
        <div
          className="pointer-events-none absolute inset-y-0 left-2 flex items-center text-brand"
          aria-hidden="true"
        >
          <span className="size-2 rounded-full bg-brand" />
        </div>
        <div
          className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-brand"
          aria-hidden="true"
        >
          <span className="size-2 rounded-full bg-brand" />
        </div>

        <div className="slot-mask">
          <div ref={trackRef} className="will-change-transform">
            {reel
              ? reel.items.map((item, idx) => (
                  <div key={`${reel.id}-${item.id}-${idx}`} className="slot-row">
                    <span
                      className={`truncate text-base font-extrabold sm:text-lg ${
                        !isSpinning && idx === reel.winnerIndex
                          ? 'text-brand-deep'
                          : 'text-ink'
                      }`}
                    >
                      {item.name}
                    </span>
                  </div>
                ))
              : idleNames.map((text, idx) => (
                  <div key={text} className="slot-row">
                    <span
                      className={`truncate ${
                        idx === 1
                          ? 'text-base font-extrabold text-brand-deep'
                          : 'text-sm font-medium text-ink-muted'
                      }`}
                    >
                      {text}
                    </span>
                  </div>
                ))}
          </div>
        </div>
      </div>

      {/* Primary Action Button */}
      <button
        type="button"
        onClick={onSpin}
        disabled={!canSpin}
        className="cta-button mt-4 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-base font-extrabold"
      >
        <Sparkles className="size-5" aria-hidden="true" />
        <span>
          {isSpinning
            ? '正在翻牌...'
            : eligibleCount === 0
              ? '先恢复或放宽候选池'
              : decision
                ? '换一家'
                : '帮我决定'}
        </span>
      </button>

      {/* 3rd Reroll Easter Egg Banner */}
      {easterEgg && (
        <div
          role="status"
          className="mt-4 rounded-2xl border border-[#F5CB76] bg-[#FFF7E2] px-4 py-3 text-left"
        >
          <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#9A5B00]">
            <PartyPopper className="size-4 shrink-0" aria-hidden="true" />
            <span>{easterEgg.title}</span>
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#7A4B00]">
            {easterEgg.body}
          </p>
        </div>
      )}

      {/* Revealed Result Card */}
      {decision && !isSpinning && (
        <article
          key={decision.decidedAt}
          className="result-reveal mt-5 rounded-2xl border border-line bg-surface p-4 sm:p-5"
          aria-labelledby="result-restaurant-name"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-brand">今日天选午饭</p>
              <h3
                id="result-restaurant-name"
                className="mt-1 text-xl font-black tracking-tight text-ink"
              >
                {decision.restaurant.name}
              </h3>
            </div>
            <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-brand-deep">
              {decision.restaurant.category}
            </span>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
            {decision.restaurant.indoor ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-indoor-soft px-2.5 py-0.5 font-semibold text-indoor">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                室内/地下直达
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2.5 py-0.5 font-semibold text-ink-soft">
                <Footprints className="size-3.5" aria-hidden="true" />
                露天步行
              </span>
            )}
            {decision.restaurant.location && (
              <span className="inline-flex items-center gap-1 text-ink-muted">
                <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                {decision.restaurant.location}
              </span>
            )}
          </div>

          {/* 2-Stat Strip */}
          <dl className="mt-4 grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-surface-warm px-2.5 py-2 text-center">
              <dt className="flex items-center justify-center gap-1 text-[11px] font-medium text-ink-muted">
                <Clock className="size-3" aria-hidden="true" />
                步行
              </dt>
              <dd className="mt-0.5 text-xs font-extrabold text-ink tabular-nums">
                约 {decision.restaurant.walkMinutes} 分钟
              </dd>
            </div>
            <div className="rounded-xl bg-surface-warm px-2.5 py-2 text-center">
              <dt className="flex items-center justify-center gap-1 text-[11px] font-medium text-ink-muted">
                <Users className="size-3" aria-hidden="true" />
                人数
              </dt>
              <dd className="mt-0.5 text-xs font-extrabold text-ink tabular-nums">
                {decision.restaurant.minPeople}-{decision.restaurant.maxPeople} 人
              </dd>
            </div>
          </dl>

          {/* Tags */}
          {decision.restaurant.tags.length > 0 && (
            <ul role="list" className="tag-cloud mt-3.5">
              {decision.restaurant.tags.map((tag) => (
                <li
                  key={tag}
                  className="rounded-lg border border-line bg-surface-warm px-2 py-0.5 text-[11px] font-semibold text-ink-soft"
                >
                  #{tag}
                </li>
              ))}
            </ul>
          )}

          {/* Recommendation Reason */}
          <div className="mt-3.5 rounded-xl bg-surface-warm/80 px-3.5 py-2.5">
            <p className="text-[11px] font-bold text-ink-muted">推荐理由</p>
            <p className="mt-1 text-xs leading-relaxed font-medium text-ink">
              {getRecommendationReason(decision.restaurant, weather)}
            </p>
          </div>

          {/* Weight Explanation Pills */}
          {(decision.weatherBoosted || decision.recentCount > 0) && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {decision.weatherBoosted && (
                <span className="rounded-full bg-indoor-soft px-2.5 py-0.5 text-[11px] font-semibold text-indoor">
                  {weather.conditionLabel}室内权重加成命中
                </span>
              )}
              {decision.recentCount > 0 && (
                <span className="rounded-full bg-citrus-soft px-2.5 py-0.5 text-[11px] font-semibold text-[#9E5A00]">
                  已降低近3天吃过店权重仍被翻牌
                </span>
              )}
            </div>
          )}

          {/* One-Click WeChat Share Button */}
          <button
            type="button"
            onClick={onCopyShare}
            className={`mt-4 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition-colors ${
              copied
                ? 'border-indoor bg-indoor-soft text-indoor'
                : 'border-ink bg-ink text-white hover:opacity-90'
            }`}
          >
            {copied ? (
              <>
                <Check className="size-4" aria-hidden="true" />
                <span>已复制！去群里甩锅</span>
              </>
            ) : (
              <>
                <Copy className="size-4" aria-hidden="true" />
                <span>复制发微信群</span>
              </>
            )}
          </button>

          {/* Preview of generated share copy */}
          <div className="mt-3 rounded-xl border border-dashed border-line bg-canvas/70 px-3 py-2.5">
            <p className="mb-1 text-[11px] font-semibold text-ink-muted">
              甩锅文案预览
            </p>
            <pre className="m-0 whitespace-pre-wrap break-words font-sans text-[11px] leading-relaxed text-ink-soft">
              {shareCopy}
            </pre>
          </div>
        </article>
      )}
    </section>
  );
}

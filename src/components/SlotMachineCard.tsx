import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, Copy, RotateCcw } from 'lucide-react';
import type { DecisionOutcome, GroupSize, Restaurant } from '../types';
import {
  GROUP_SIZE_OPTIONS,
  getRerollEasterEgg,
} from '../utils/decisionEngine';

const ROW_HEIGHT = 46;
const SPIN_DURATION_MS = 1500;

export interface ReelState {
  id: number;
  items: Restaurant[];
  winnerIndex: number;
}

interface SlotMachineCardProps {
  groupSize: GroupSize;
  eligibleCount: number;
  isSpinning: boolean;
  reel: ReelState | null;
  decision: DecisionOutcome | null;
  rerollCount: number;
  recommendationReason: string;
  shareCopy: string;
  copied: boolean;
  onChangeGroupSize: (size: GroupSize) => void;
  onRestoreBlacklist: () => void;
  onSpin: () => void;
  onCopyShare: () => void;
  onSpinAnimationDone: (reelId: number) => void;
}

export function SlotMachineCard({
  groupSize,
  eligibleCount,
  isSpinning,
  reel,
  decision,
  rerollCount,
  recommendationReason,
  shareCopy,
  copied,
  onChangeGroupSize,
  onRestoreBlacklist,
  onSpin,
  onCopyShare,
  onSpinAnimationDone,
}: SlotMachineCardProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const doneCallbackRef = useRef(onSpinAnimationDone);
  doneCallbackRef.current = onSpinAnimationDone;

  const previewId = useId();
  const previewInnerRef = useRef<HTMLDivElement | null>(null);
  const leaveTimerRef = useRef<number | null>(null);
  const [previewHovered, setPreviewHovered] = useState(false);
  const [previewPinned, setPreviewPinned] = useState(false);
  const previewOpen = previewHovered || previewPinned;

  useEffect(() => {
    setPreviewHovered(false);
    setPreviewPinned(false);
  }, [decision?.decidedAt]);

  useEffect(() => {
    const el = previewInnerRef.current;
    if (!el) return;
    if (previewOpen) {
      el.removeAttribute('inert');
    } else {
      el.setAttribute('inert', '');
    }
  }, [previewOpen]);

  useEffect(() => {
    return () => {
      if (leaveTimerRef.current !== null) {
        window.clearTimeout(leaveTimerRef.current);
      }
    };
  }, []);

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
    const safetyTimer = window.setTimeout(finish, SPIN_DURATION_MS + 180);

    return () => {
      animation.removeEventListener('finish', onFinish);
      animation.cancel();
      window.clearTimeout(safetyTimer);
    };
  }, [reel, isSpinning]);

  const easterEgg = getRerollEasterEgg(rerollCount);
  const canSpin = !isSpinning && eligibleCount > 0;
  const idleNames = ['今天午饭吃什么', '点下方按钮决定', `${eligibleCount} 家备选待命中`];

  const handlePreviewEnter = () => {
    if (leaveTimerRef.current !== null) {
      window.clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
    setPreviewHovered(true);
  };

  const handlePreviewLeave = () => {
    if (leaveTimerRef.current !== null) {
      window.clearTimeout(leaveTimerRef.current);
    }
    leaveTimerRef.current = window.setTimeout(() => {
      setPreviewHovered(false);
    }, 160);
  };

  return (
    <section
      id="decision-stage"
      className="rounded-2xl border border-line bg-surface p-5 sm:p-6"
      aria-label="午饭抽签"
    >
      {/* Minimal Group Size Segmented Control */}
      <fieldset className="m-0 border-0 p-0">
        <legend className="visually-hidden">选择聚餐人数</legend>
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-surface-subtle p-1">
          {GROUP_SIZE_OPTIONS.map((option) => {
            const checked = groupSize === option.id;
            return (
              <label
                key={option.id}
                htmlFor={`group-${option.id}`}
                className={`radio-option items-center justify-center rounded-lg px-2 py-2 text-center text-sm transition-colors ${
                  checked
                    ? 'bg-surface font-semibold text-ink shadow-[0_1px_2px_rgba(20,20,19,0.06)]'
                    : 'font-normal text-ink-soft hover:text-ink'
                }`}
              >
                <input
                  id={`group-${option.id}`}
                  type="radio"
                  name="groupSize"
                  value={option.id}
                  checked={checked}
                  onChange={() => onChangeGroupSize(option.id)}
                  className="sr-only"
                />
                <span>{option.label}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Slot Machine Viewport */}
      <div className="slot-viewport mt-4" aria-label="餐厅滚动抽签区">
        <div className="slot-highlight-band" aria-hidden="true" />
        <div className="slot-mask">
          <div ref={trackRef} className="will-change-transform">
            {reel
              ? reel.items.map((item, idx) => (
                  <div key={`${reel.id}-${item.id}-${idx}`} className="slot-row">
                    <span
                      className={`truncate text-base sm:text-lg ${
                        !isSpinning && idx === reel.winnerIndex
                          ? 'font-serif font-bold text-ink'
                          : 'font-medium text-ink-soft'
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
                          ? 'font-medium text-ink'
                          : 'text-sm text-ink-muted'
                      }`}
                    >
                      {text}
                    </span>
                  </div>
                ))}
          </div>
        </div>
      </div>

      {/* Primary CTA */}
      <button
        type="button"
        onClick={onSpin}
        disabled={!canSpin}
        className="cta-button mt-4 inline-flex w-full cursor-pointer items-center justify-center rounded-xl px-5 py-3 text-sm font-medium"
      >
        {isSpinning
          ? '正在挑选…'
          : eligibleCount === 0
            ? '当前没有可用备选'
            : decision
              ? '换一家'
              : '帮我决定'}
      </button>

      {/* Subtle status / empty pool / reroll count */}
      <div className="mt-2.5 flex min-h-5 items-center justify-between gap-2 text-xs text-ink-muted">
        {eligibleCount === 0 ? (
          <>
            <span>候选池已清空</span>
            <button
              type="button"
              onClick={onRestoreBlacklist}
              className="inline-flex cursor-pointer items-center gap-1 font-medium text-accent-ink hover:underline"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              恢复全部
            </button>
          </>
        ) : (
          <>
            <span className="tabular-nums">当前共 {eligibleCount} 家备选</span>
            {rerollCount > 0 && (
              <span className="tabular-nums">已反悔 {rerollCount} 次</span>
            )}
          </>
        )}
      </div>

      {/* 3rd Reroll Easter Egg (understated left border note) */}
      {easterEgg && (
        <div
          role="status"
          className="mt-3 border-l-2 border-accent bg-surface-subtle px-3.5 py-2.5"
        >
          <p className="text-xs font-medium text-ink">{easterEgg.title}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
            {easterEgg.body}
          </p>
        </div>
      )}

      {/* Revealed Result Section (flat divider, no nested card box) */}
      {decision && !isSpinning && (
        <article
          key={decision.decidedAt}
          className="result-reveal mt-5 border-t border-line pt-5"
          aria-labelledby="result-restaurant-name"
        >
          <p className="text-xs text-ink-muted">今天就吃</p>
          <h3
            id="result-restaurant-name"
            className="mt-1 font-serif text-2xl font-bold tracking-tight text-ink"
          >
            {decision.restaurant.name}
          </h3>

          <p className="mt-2 text-xs text-ink-soft tabular-nums">
            {decision.restaurant.category} · 步行约 {decision.restaurant.walkMinutes} 分钟 ·{' '}
            {decision.restaurant.minPeople}-{decision.restaurant.maxPeople} 人
            {decision.restaurant.indoor ? ' · 室内直达' : ''}
          </p>

          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            {recommendationReason}
          </p>

          {decision.restaurant.tags.length > 0 && (
            <p className="mt-2.5 text-xs text-ink-muted">
              {decision.restaurant.tags.map((tag) => `#${tag}`).join('  ')}
            </p>
          )}

          {/* Action Row + Hover/Click Preview Toggle */}
          <div
            className="mt-4"
            onMouseEnter={handlePreviewEnter}
            onMouseLeave={handlePreviewLeave}
          >
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onCopyShare}
                className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${
                  copied
                    ? 'border-accent bg-accent-soft text-accent-ink'
                    : 'border-line-strong bg-surface text-ink hover:bg-surface-subtle'
                }`}
              >
                {copied ? (
                  <>
                    <Check className="size-4" aria-hidden="true" />
                    <span>已复制</span>
                  </>
                ) : (
                  <>
                    <Copy className="size-4" aria-hidden="true" />
                    <span>复制发微信群</span>
                  </>
                )}
              </button>

              <button
                type="button"
                aria-expanded={previewOpen}
                aria-controls={previewId}
                onClick={() => setPreviewPinned((prev) => !prev)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-line bg-surface px-3 py-2.5 text-xs font-medium text-ink-soft transition-colors hover:bg-surface-subtle hover:text-ink"
              >
                <span>查看文案</span>
                <ChevronDown
                  className={`size-3.5 transition-transform duration-200 ${
                    previewOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
            </div>

            <div
              id={previewId}
              data-open={previewOpen}
              aria-hidden={!previewOpen}
              className="collapsible-content"
            >
              <div ref={previewInnerRef} className="collapsible-inner">
                <pre className="m-0 mt-2.5 whitespace-pre-wrap break-words rounded-xl bg-surface-subtle px-3.5 py-3 font-sans text-xs leading-relaxed text-ink-soft">
                  {shareCopy}
                </pre>
              </div>
            </div>
          </div>
        </article>
      )}
    </section>
  );
}

import { Check, Copy, Sparkles } from 'lucide-react';

interface MobileActionBarProps {
  eligibleCount: number;
  hasDecision: boolean;
  isSpinning: boolean;
  copied: boolean;
  onSpinAndScroll: () => void;
  onCopyShare: () => void;
}

export function MobileActionBar({
  eligibleCount,
  hasDecision,
  isSpinning,
  copied,
  onSpinAndScroll,
  onCopyShare,
}: MobileActionBarProps) {
  const canSpin = !isSpinning && eligibleCount > 0;

  return (
    <div className="mobile-action-bar lg:hidden" role="region" aria-label="快捷操作">
      <div className="mx-auto flex max-w-lg items-center gap-2.5">
        <button
          type="button"
          onClick={onSpinAndScroll}
          disabled={!canSpin}
          className="cta-button inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-2xl px-4 py-3 text-sm font-extrabold"
        >
          <Sparkles className="size-4 shrink-0" aria-hidden="true" />
          <span>
            {isSpinning
              ? '正在翻牌...'
              : eligibleCount === 0
                ? '候选池为空'
                : hasDecision
                  ? `换一家（剩 ${eligibleCount} 家）`
                  : `帮我决定（剩 ${eligibleCount} 家）`}
          </span>
        </button>

        {hasDecision && !isSpinning && (
          <button
            type="button"
            onClick={onCopyShare}
            className={`inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border px-3.5 py-3 text-sm font-bold transition-colors ${
              copied
                ? 'border-indoor bg-indoor-soft text-indoor'
                : 'border-ink bg-ink text-white'
            }`}
          >
            {copied ? (
              <>
                <Check className="size-4 shrink-0" aria-hidden="true" />
                <span>已复制</span>
              </>
            ) : (
              <>
                <Copy className="size-4 shrink-0" aria-hidden="true" />
                <span>复制发群</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}

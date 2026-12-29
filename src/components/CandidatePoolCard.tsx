import { Ban, RotateCcw, Undo2 } from 'lucide-react';
import type { Restaurant } from '../types';

interface CandidatePoolCardProps {
  matchedRestaurants: Restaurant[];
  blacklistedIds: Set<string>;
  recentCounts: Map<string, number>;
  onToggleBlacklist: (id: string) => void;
  onRestoreBlacklist: () => void;
  onResetFilters: () => void;
}

export function CandidatePoolCard({
  matchedRestaurants,
  blacklistedIds,
  recentCounts,
  onToggleBlacklist,
  onRestoreBlacklist,
  onResetFilters,
}: CandidatePoolCardProps) {
  const remainingCount = matchedRestaurants.filter(
    (item) => !blacklistedIds.has(item.id),
  ).length;
  const hasBlacklistedInMatch = matchedRestaurants.some((item) =>
    blacklistedIds.has(item.id),
  );

  return (
    <section className="bento-card p-5 sm:p-6" aria-labelledby="pool-heading">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="pool-heading" className="text-base font-bold text-ink">
            今日拉黑
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            点击任意餐厅标签可一票否决，不参与今天抽签
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full bg-surface-muted px-3 py-1 text-xs font-bold text-ink-soft tabular-nums">
            剩余 {remainingCount} / {matchedRestaurants.length} 家
          </span>
          {hasBlacklistedInMatch && (
            <button
              type="button"
              onClick={onRestoreBlacklist}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-1 text-xs font-semibold text-brand-deep transition-colors hover:border-brand/40 hover:bg-brand-soft"
            >
              <Undo2 className="size-3.5" aria-hidden="true" />
              恢复全部
            </button>
          )}
        </div>
      </div>

      {matchedRestaurants.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-surface-warm/60 px-4 py-8 text-center">
          <p className="text-sm font-bold text-ink">当前筛选条件下没有匹配餐厅</p>
          <p className="mt-1 text-xs text-ink-muted">
            可以调整聚餐人数，或关闭“仅看室内/地下直达”再试试。
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            重置筛选条件
          </button>
        </div>
      ) : (
        <>
          <ul role="list" className="tag-cloud mt-4">
            {matchedRestaurants.map((restaurant) => {
              const isBlacklisted = blacklistedIds.has(restaurant.id);
              const recentPickCount = recentCounts.get(restaurant.id) ?? 0;

              return (
                <li key={restaurant.id}>
                  <button
                    type="button"
                    aria-pressed={isBlacklisted}
                    onClick={() => onToggleBlacklist(restaurant.id)}
                    className={`inline-flex cursor-pointer flex-wrap items-center gap-1.5 rounded-2xl border px-3 py-2 text-left text-xs font-semibold transition-all ${
                      isBlacklisted
                        ? 'border-dashed border-[#D3C7B8] bg-surface-muted/70 text-ink-muted line-through decoration-brand-deep/70 opacity-65 hover:opacity-90'
                        : 'border-line bg-surface text-ink hover:border-brand/45 hover:bg-brand-soft/45'
                    }`}
                  >
                    {isBlacklisted && (
                      <Ban
                        className="size-3.5 shrink-0 text-brand-deep no-underline"
                        aria-hidden="true"
                      />
                    )}
                    <span>{restaurant.name}</span>
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium no-underline ${
                        isBlacklisted
                          ? 'bg-surface text-ink-muted'
                          : 'bg-surface-muted text-ink-soft'
                      }`}
                    >
                      {restaurant.category}
                    </span>
                    {restaurant.indoor && (
                      <span className="rounded-md bg-indoor-soft px-1.5 py-0.5 text-[11px] font-semibold text-indoor no-underline">
                        室内
                      </span>
                    )}
                    {recentPickCount > 0 && (
                      <span className="rounded-md bg-citrus-soft px-1.5 py-0.5 text-[11px] font-semibold text-[#9E5A00] no-underline">
                        近3天吃过
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>

          {remainingCount === 0 && (
            <div className="mt-4 flex flex-col items-center justify-between gap-3 rounded-2xl border border-[#F3C8B8] bg-[#FFF2ED] px-4 py-3 sm:flex-row">
              <p className="text-xs font-bold text-[#9B2E17]">
                全都被你拉黑啦，今天只能喝西北风咯～
              </p>
              <button
                type="button"
                onClick={onRestoreBlacklist}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-brand-deep px-3.5 py-1.5 text-xs font-bold text-white transition-opacity hover:opacity-90"
              >
                <Undo2 className="size-3.5" aria-hidden="true" />
                恢复今日候选
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

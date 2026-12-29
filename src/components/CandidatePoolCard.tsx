import type { Restaurant } from '../types';

interface CandidatePoolCardProps {
  matchedRestaurants: Restaurant[];
  blacklistedIds: Set<string>;
  recentCounts: Map<string, number>;
  onToggleBlacklist: (id: string) => void;
  onRestoreBlacklist: () => void;
}

export function CandidatePoolCard({
  matchedRestaurants,
  blacklistedIds,
  recentCounts,
  onToggleBlacklist,
  onRestoreBlacklist,
}: CandidatePoolCardProps) {
  const hasBlacklistedInMatch = matchedRestaurants.some((item) =>
    blacklistedIds.has(item.id),
  );

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2 text-xs text-ink-muted">
        <span>点击餐厅即可临时划掉，不参与本次抽签</span>
        {hasBlacklistedInMatch && (
          <button
            type="button"
            onClick={onRestoreBlacklist}
            className="shrink-0 cursor-pointer font-medium text-accent-ink hover:underline"
          >
            恢复全部
          </button>
        )}
      </div>

      {matchedRestaurants.length === 0 ? (
        <p className="text-xs text-ink-muted">当前筛选下没有匹配的餐厅。</p>
      ) : (
        <ul role="list" className="tag-cloud">
          {matchedRestaurants.map((restaurant) => {
            const isBlacklisted = blacklistedIds.has(restaurant.id);
            const recentPickCount = recentCounts.get(restaurant.id) ?? 0;

            return (
              <li key={restaurant.id}>
                <button
                  type="button"
                  aria-pressed={isBlacklisted}
                  onClick={() => onToggleBlacklist(restaurant.id)}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1.5 text-xs transition-colors ${
                    isBlacklisted
                      ? 'border-dashed border-line-strong bg-transparent text-ink-muted line-through decoration-accent/80 hover:text-ink-soft'
                      : 'border-line bg-surface-subtle/60 text-ink hover:border-line-strong hover:bg-surface-subtle'
                  }`}
                >
                  <span>{restaurant.name}</span>
                  {recentPickCount > 0 && !isBlacklisted && (
                    <span className="text-[11px] text-ink-muted">· 近3天吃过</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

import { ShieldCheck, Users } from 'lucide-react';
import { GROUP_SIZE_OPTIONS } from '../utils/decisionEngine';
import type { FilterState, GroupSize, WeatherCondition } from '../types';
import { getWeatherConditionMeta } from '../services/weather';

interface FilterCardProps {
  filters: FilterState;
  weatherCondition: WeatherCondition;
  onChangeGroupSize: (size: GroupSize) => void;
  onToggleIndoorOnly: (indoorOnly: boolean) => void;
}

export function FilterCard({
  filters,
  weatherCondition,
  onChangeGroupSize,
  onToggleIndoorOnly,
}: FilterCardProps) {
  const weatherMeta = getWeatherConditionMeta(weatherCondition);

  return (
    <section className="bento-card p-5 sm:p-6" aria-labelledby="filter-heading">
      <h2 id="filter-heading" className="mb-5 text-base font-bold text-ink">
        筛选条件
      </h2>

      <div className="flex flex-col gap-5">
        {/* Group Size Radio Group */}
        <fieldset className="m-0 border-0 p-0">
          <legend className="mb-2.5 flex items-center gap-1.5 text-sm font-semibold text-ink-soft">
            <Users className="size-4 text-brand" aria-hidden="true" />
            聚餐人数
          </legend>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {GROUP_SIZE_OPTIONS.map((option) => {
              const checked = filters.groupSize === option.id;
              return (
                <label
                  key={option.id}
                  htmlFor={`group-${option.id}`}
                  className={`radio-option flex-col items-start justify-center rounded-2xl border px-4 py-3 transition-colors ${
                    checked
                      ? 'border-brand bg-brand-soft text-brand-deep shadow-[inset_0_0_0_1px_#F25C2A]'
                      : 'border-line bg-surface-warm/60 text-ink hover:border-brand/40 hover:bg-surface-warm'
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
                  <span className="text-sm font-extrabold">{option.label}</span>
                  <span
                    className={`mt-0.5 text-xs ${
                      checked ? 'font-medium text-brand-deep/85' : 'text-ink-muted'
                    }`}
                  >
                    {option.subtitle}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* Indoor Only Native Switch */}
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-surface-warm/80 px-4 py-3.5">
          <div className="min-w-0">
            <label
              htmlFor="indoor-only-switch"
              className="flex cursor-pointer items-center gap-1.5 text-sm font-bold text-ink"
            >
              <ShieldCheck className="size-4 shrink-0 text-indoor" aria-hidden="true" />
              <span>仅看室内/地下直达（防淋雨防晒）</span>
            </label>
            <p className="mt-1 text-xs text-ink-muted">
              {filters.indoorOnly
                ? '已过滤露天步行餐厅，只从室内/连廊可达店铺里抽取。'
                : weatherMeta.isAdverse
                  ? `未开启强制过滤，但当前天气已自动为室内店加成 ×${weatherMeta.boostFactor.toFixed(1)}。`
                  : '关闭时室内外都会入选，晴天散步去滨江也不错。'}
            </p>
          </div>
          <input
            id="indoor-only-switch"
            type="checkbox"
            role={
              typeof HTMLInputElement !== 'undefined' && 'switch' in HTMLInputElement.prototype
                ? undefined
                : 'switch'
            }
            checked={filters.indoorOnly}
            onChange={(event) => onToggleIndoorOnly(event.target.checked)}
            {...({ switch: '' } as Record<string, string>)}
          />
        </div>
      </div>
    </section>
  );
}

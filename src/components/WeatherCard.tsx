import {
  CloudRain,
  Droplets,
  Flame,
  MapPin,
  RefreshCw,
  Snowflake,
  Sun,
  Wind,
} from 'lucide-react';
import {
  MANUAL_WEATHER_PRESETS,
  getWeatherConditionMeta,
} from '../services/weather';
import type { ManualWeatherPreset, WeatherCondition, WeatherState } from '../types';

interface WeatherCardProps {
  weather: WeatherState;
  onSelectManualWeather: (preset: ManualWeatherPreset) => void;
  onRefreshLive: () => void;
}

function WeatherIcon({
  condition,
  className = 'size-6',
}: {
  condition: WeatherCondition;
  className?: string;
}) {
  switch (condition) {
    case 'rain':
      return <CloudRain className={className} aria-hidden="true" />;
    case 'windy':
      return <Wind className={className} aria-hidden="true" />;
    case 'hot':
      return <Flame className={className} aria-hidden="true" />;
    case 'cold':
      return <Snowflake className={className} aria-hidden="true" />;
    case 'sunny':
    default:
      return <Sun className={className} aria-hidden="true" />;
  }
}

function getConditionTint(condition: WeatherCondition): string {
  switch (condition) {
    case 'rain':
      return 'bg-[#EAF3FB] text-[#1D5D8C] border-[#CCE2F4]';
    case 'windy':
      return 'bg-[#EDF5F3] text-[#1E6659] border-[#CBE3DE]';
    case 'hot':
      return 'bg-[#FFF0E8] text-[#C83B17] border-[#FAD4C0]';
    case 'cold':
      return 'bg-[#EEF2FA] text-[#3B558C] border-[#D3DDF2]';
    case 'sunny':
    default:
      return 'bg-[#FFF6E0] text-[#B86A00] border-[#F8E2A8]';
  }
}

export function WeatherCard({
  weather,
  onSelectManualWeather,
  onRefreshLive,
}: WeatherCardProps) {
  const meta = getWeatherConditionMeta(weather.condition);
  const activeManualPreset: ManualWeatherPreset | null =
    weather.condition === 'cold' ? null : weather.condition;

  return (
    <section
      className="bento-card weather-container p-5 sm:p-6"
      aria-labelledby="weather-heading"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 id="weather-heading" className="text-base font-bold text-ink">
            传媒港午饭气象播报
          </h2>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              weather.status === 'live'
                ? 'bg-indoor-soft text-indoor'
                : weather.status === 'loading'
                  ? 'bg-surface-muted text-ink-soft'
                  : 'bg-citrus-soft text-[#9E5A00]'
            }`}
          >
            {weather.status === 'live' && '实时'}
            {weather.status === 'loading' && '获取中'}
            {weather.status === 'manual' && '手动模拟'}
            {weather.status === 'error' && '待手动选择'}
          </span>
        </div>

        <button
          type="button"
          onClick={onRefreshLive}
          disabled={weather.status === 'loading'}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line bg-surface-warm px-3 py-1.5 text-xs font-semibold text-ink-soft transition-colors hover:border-brand/40 hover:text-brand disabled:cursor-wait disabled:opacity-60"
        >
          <RefreshCw
            className={`size-3.5 ${weather.status === 'loading' ? 'motion-safe:animate-spin' : ''}`}
            aria-hidden="true"
          />
          {weather.isManualOverride ? '切回实时天气' : '刷新天气'}
        </button>
      </div>

      {weather.status === 'error' && (
        <div
          role="alert"
          className="mb-4 rounded-2xl border border-[#F3C8B8] bg-[#FFF2ED] px-3.5 py-2.5 text-xs leading-relaxed text-[#9B2E17]"
        >
          {weather.errorMessage ?? '实时天气拉取失败，可手动点选下方天气状态。'}
        </div>
      )}

      <div className="weather-layout">
        {/* Left: Temperature + Metrics */}
        <div className="flex flex-col justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div
              className={`grid size-14 shrink-0 place-items-center rounded-2xl border ${getConditionTint(weather.condition)}`}
            >
              <WeatherIcon condition={weather.condition} className="size-7" />
            </div>

            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-extrabold tracking-tight text-ink tabular-nums">
                  {weather.status === 'loading' ? '--' : Math.round(weather.temperature)}°
                </span>
                <span className="text-sm font-bold text-ink-soft">
                  {weather.conditionLabel}
                </span>
              </div>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-muted">
                <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                <span>上海徐汇 · 西岸传媒港</span>
                {weather.updatedAt && (
                  <span className="tabular-nums">· {weather.updatedAt}</span>
                )}
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-surface-warm px-3 py-2">
              <dt className="flex items-center gap-1 text-[11px] font-medium text-ink-muted">
                <Droplets className="size-3.5 text-[#3B82B6]" aria-hidden="true" />
                降水量
              </dt>
              <dd className="mt-0.5 text-sm font-bold text-ink tabular-nums">
                {weather.status === 'loading' ? '--' : `${weather.precipitation.toFixed(1)} mm`}
              </dd>
            </div>
            <div className="rounded-xl bg-surface-warm px-3 py-2">
              <dt className="flex items-center gap-1 text-[11px] font-medium text-ink-muted">
                <Wind className="size-3.5 text-indoor" aria-hidden="true" />
                风速
              </dt>
              <dd className="mt-0.5 text-sm font-bold text-ink tabular-nums">
                {weather.status === 'loading' ? '--' : `${Math.round(weather.windSpeed)} km/h`}
              </dd>
            </div>
          </dl>
        </div>

        {/* Right: Broadcast Copy + Weight Boost Hint */}
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#F1E2CF] bg-surface-warm p-4">
          <p className="text-sm leading-relaxed font-medium text-ink">
            “{weather.broadcast}”
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
                meta.isAdverse
                  ? 'bg-indoor-soft text-indoor'
                  : 'bg-surface-muted text-ink-soft'
              }`}
            >
              {meta.boostDescription}
            </span>
          </div>
        </div>
      </div>

      {/* Manual Weather Override Switcher */}
      <div className="mt-4 border-t border-line pt-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-xs font-semibold text-ink-muted">
            手动切换天气（试算权重 / 离线兜底）
          </span>
          <div className="grid grid-cols-4 gap-2" role="group" aria-label="手动切换天气状态">
            {MANUAL_WEATHER_PRESETS.map((preset) => {
              const isSelected = activeManualPreset === preset.id && weather.status !== 'loading';
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectManualWeather(preset.id)}
                  className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                    isSelected
                      ? 'border-brand bg-brand-soft text-brand-deep'
                      : 'border-line bg-surface text-ink-soft hover:border-brand/35 hover:bg-surface-warm hover:text-ink'
                  }`}
                >
                  <WeatherIcon condition={preset.id} className="size-3.5" />
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

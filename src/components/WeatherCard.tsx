import { RefreshCw } from 'lucide-react';
import {
  MANUAL_WEATHER_PRESETS,
  getWeatherConditionMeta,
} from '../services/weather';
import type { ManualWeatherPreset, WeatherState } from '../types';

interface WeatherCardProps {
  weather: WeatherState;
  onSelectManualWeather: (preset: ManualWeatherPreset) => void;
  onRefreshLive: () => void;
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
    <div className="flex flex-col gap-3">
      {weather.status === 'error' && (
        <p role="alert" className="text-xs leading-relaxed text-accent-ink">
          {weather.errorMessage ?? '实时天气拉取失败，请手动点选下方天气状态。'}
        </p>
      )}

      <p className="text-sm leading-relaxed text-ink-soft">
        “{weather.broadcast}”
      </p>

      <p className="text-xs text-ink-muted tabular-nums">
        {weather.status === 'loading'
          ? '正在获取实时数据…'
          : `降水 ${weather.precipitation.toFixed(1)} mm · 风速 ${Math.round(weather.windSpeed)} km/h`}
        {meta.isAdverse ? ` · ${meta.boostDescription}` : ''}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="手动切换天气状态">
          {MANUAL_WEATHER_PRESETS.map((preset) => {
            const isSelected =
              activeManualPreset === preset.id && weather.status !== 'loading';
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectManualWeather(preset.id)}
                className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  isSelected
                    ? 'border-accent bg-accent-soft text-accent-ink'
                    : 'border-line bg-surface text-ink-soft hover:border-line-strong hover:text-ink'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onRefreshLive}
          disabled={weather.status === 'loading'}
          className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-ink-muted transition-colors hover:text-ink disabled:cursor-wait disabled:opacity-60"
        >
          <RefreshCw
            className={`size-3.5 ${weather.status === 'loading' ? 'motion-safe:animate-spin' : ''}`}
            aria-hidden="true"
          />
          {weather.isManualOverride ? '切回实时' : '刷新'}
        </button>
      </div>
    </div>
  );
}

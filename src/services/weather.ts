import type { ManualWeatherPreset, WeatherCondition, WeatherState } from '../types';

export const WEST_BUND_COORDS = {
  latitude: 31.167,
  longitude: 121.458,
} as const;

interface OpenMeteoResponse {
  current?: {
    time?: string;
    temperature_2m?: number;
    apparent_temperature?: number;
    precipitation?: number;
    weather_code?: number;
    wind_speed_10m?: number;
  };
}

export interface WeatherMeta {
  label: string;
  shortLabel: string;
  boostFactor: number;
  boostDescription: string;
  isAdverse: boolean;
}

const WEATHER_META: Record<WeatherCondition, WeatherMeta> = {
  sunny: {
    label: '晴朗舒爽',
    shortLabel: '晴',
    boostFactor: 1,
    boostDescription: '体感宜人，室内外权重均衡',
    isAdverse: false,
  },
  rain: {
    label: '下雨天',
    shortLabel: '雨',
    boostFactor: 3.0,
    boostDescription: '雨天已提升室内/地下直达权重（×3.0）',
    isAdverse: true,
  },
  windy: {
    label: '大风',
    shortLabel: '大风',
    boostFactor: 2.2,
    boostDescription: '江边风大，已提升室内直达权重（×2.2）',
    isAdverse: true,
  },
  hot: {
    label: '暴晒高温',
    shortLabel: '暴晒',
    boostFactor: 2.2,
    boostDescription: '户外炙烤，已提升空调室内权重（×2.2）',
    isAdverse: true,
  },
  cold: {
    label: '寒风低温',
    shortLabel: '低温',
    boostFactor: 2.2,
    boostDescription: '气温偏低，已提升暖气室内权重（×2.2）',
    isAdverse: true,
  },
};

export const MANUAL_WEATHER_PRESETS: Array<{
  id: ManualWeatherPreset;
  label: string;
  description: string;
}> = [
  { id: 'sunny', label: '晴', description: '舒适晴天' },
  { id: 'rain', label: '雨', description: '下雨避雨' },
  { id: 'windy', label: '大风', description: '滨江大风' },
  { id: 'hot', label: '暴晒', description: '高温酷暑' },
];

export function isAdverseWeather(condition: WeatherCondition): boolean {
  return WEATHER_META[condition].isAdverse;
}

export function getWeatherConditionMeta(condition: WeatherCondition): WeatherMeta {
  return WEATHER_META[condition];
}

function isRainOrStormCode(code: number): boolean {
  return (
    (code >= 51 && code <= 67) ||
    (code >= 71 && code <= 77) ||
    (code >= 80 && code <= 86) ||
    (code >= 95 && code <= 99)
  );
}

export function classifyWeather(params: {
  temperature: number;
  precipitation: number;
  windSpeed: number;
  weatherCode: number;
}): WeatherCondition {
  const { temperature, precipitation, windSpeed, weatherCode } = params;
  if (precipitation > 0.1 || isRainOrStormCode(weatherCode)) {
    return 'rain';
  }
  if (temperature >= 31 || (weatherCode <= 1 && temperature >= 29)) {
    return 'hot';
  }
  if (temperature <= 7) {
    return 'cold';
  }
  if (windSpeed >= 22) {
    return 'windy';
  }
  return 'sunny';
}

export function buildWeatherBroadcast(
  condition: WeatherCondition,
  temperature: number,
  windSpeed: number,
  precipitation: number,
): string {
  const tempText = `${Math.round(temperature)}°C`;
  switch (condition) {
    case 'rain':
      return precipitation > 2
        ? `传媒港雨势有点猛（${precipitation.toFixed(1)}mm），别跟鞋子和发型过不去，老实钻 B1 连廊找吃的吧。`
        : `西岸飘雨啦（${tempText}），此刻出门打伞属于勇者行为，系统已悄悄把室内直达店往前排。`;
    case 'hot':
      return `外面 ${tempText} 太阳要把人烤成孜然味了，珍惜空调房的每一秒，室内店权重已加满。`;
    case 'cold':
      return `徐汇滨江只有 ${tempText}，出门走一趟灵魂都要被冻出窍，赶紧找家热腾腾的室内店续命。`;
    case 'windy':
      return `江边阵风 ${Math.round(windSpeed)} km/h，发际线保卫战打响！建议优先选地下或商场直达餐厅。`;
    case 'sunny':
    default:
      return `${tempText} 的好天气，西岸江风刚刚好！既可以下楼散步晒太阳，也适合随便挑一家放飞胃口。`;
  }
}

export function createManualWeather(preset: ManualWeatherPreset): WeatherState {
  const nowText = new Date().toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const presetMap: Record<
    ManualWeatherPreset,
    { temperature: number; precipitation: number; windSpeed: number; condition: WeatherCondition }
  > = {
    sunny: { temperature: 22, precipitation: 0, windSpeed: 9, condition: 'sunny' },
    rain: { temperature: 17, precipitation: 2.6, windSpeed: 16, condition: 'rain' },
    windy: { temperature: 15, precipitation: 0, windSpeed: 28, condition: 'windy' },
    hot: { temperature: 34, precipitation: 0, windSpeed: 7, condition: 'hot' },
  };

  const sample = presetMap[preset];
  const meta = getWeatherConditionMeta(sample.condition);

  return {
    status: 'manual',
    condition: sample.condition,
    conditionLabel: meta.label,
    temperature: sample.temperature,
    apparentTemperature: sample.temperature,
    precipitation: sample.precipitation,
    windSpeed: sample.windSpeed,
    broadcast: buildWeatherBroadcast(
      sample.condition,
      sample.temperature,
      sample.windSpeed,
      sample.precipitation,
    ),
    isManualOverride: true,
    updatedAt: nowText,
  };
}

export function createInitialWeatherState(): WeatherState {
  return {
    status: 'loading',
    condition: 'sunny',
    conditionLabel: '获取中',
    temperature: 20,
    precipitation: 0,
    windSpeed: 0,
    broadcast: '正在呼叫西岸传媒港实时气象台，看看今天午饭该躲室内还是出门晒太阳…',
    isManualOverride: false,
  };
}

export async function fetchWestBundWeather(
  userSignal?: AbortSignal,
  timeoutMs = 5000,
): Promise<WeatherState> {
  const endpoint = new URL('https://api.open-meteo.com/v1/forecast');
  endpoint.searchParams.set('latitude', String(WEST_BUND_COORDS.latitude));
  endpoint.searchParams.set('longitude', String(WEST_BUND_COORDS.longitude));
  endpoint.searchParams.set(
    'current',
    'temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m',
  );
  endpoint.searchParams.set('timezone', 'Asia/Shanghai');

  const signal = userSignal
    ? AbortSignal.any([userSignal, AbortSignal.timeout(timeoutMs)])
    : AbortSignal.timeout(timeoutMs);

  let response: Response;
  try {
    response = await fetch(endpoint, { signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'TimeoutError') {
      throw new Error('气象接口响应超时，已为你开启手动天气切换', { cause: err });
    }
    throw err;
  }

  if (!response.ok) {
    throw new Error(`气象接口返回异常状态 (${response.status})`);
  }

  const data = (await response.json()) as OpenMeteoResponse;
  const current = data.current;
  if (!current || typeof current.temperature_2m !== 'number') {
    throw new Error('气象数据格式不完整');
  }

  const temperature = current.temperature_2m;
  const apparentTemperature =
    typeof current.apparent_temperature === 'number' ? current.apparent_temperature : temperature;
  const precipitation = typeof current.precipitation === 'number' ? current.precipitation : 0;
  const windSpeed = typeof current.wind_speed_10m === 'number' ? current.wind_speed_10m : 0;
  const weatherCode = typeof current.weather_code === 'number' ? current.weather_code : 0;

  const condition = classifyWeather({
    temperature,
    precipitation,
    windSpeed,
    weatherCode,
  });
  const meta = getWeatherConditionMeta(condition);

  const updatedAt = current.time
    ? current.time.slice(11, 16)
    : new Date().toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });

  return {
    status: 'live',
    condition,
    conditionLabel: meta.label,
    temperature,
    apparentTemperature,
    precipitation,
    windSpeed,
    weatherCode,
    broadcast: buildWeatherBroadcast(condition, temperature, windSpeed, precipitation),
    isManualOverride: false,
    updatedAt,
  };
}

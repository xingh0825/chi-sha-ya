import type {
  FilterState,
  GroupSize,
  Restaurant,
  WeatherCondition,
  WeatherState,
  WeightedCandidate,
} from '../types';
import { getWeatherConditionMeta } from '../services/weather';

export const GROUP_SIZE_OPTIONS: Array<{
  id: GroupSize;
  label: string;
  subtitle: string;
  fullLabel: string;
}> = [
  { id: 'small', label: '1-2人', subtitle: '快速解决', fullLabel: '1-2人（快速解决）' },
  { id: 'medium', label: '3-5人', subtitle: '小聚', fullLabel: '3-5人（小聚）' },
  { id: 'large', label: '6人+', subtitle: '大桌团建', fullLabel: '6人+（大桌团建）' },
];

export function getGroupSizeLabel(groupSize: GroupSize): string {
  return GROUP_SIZE_OPTIONS.find((item) => item.id === groupSize)?.fullLabel ?? '3-5人（小聚）';
}

export function getRecommendationReason(restaurant: Restaurant, weather: WeatherState): string {
  if (restaurant.reason && restaurant.reason.trim().length > 0) {
    return restaurant.reason;
  }
  const tagText = restaurant.tags.length > 0 ? restaurant.tags.slice(0, 2).join('、') : restaurant.category;
  if (restaurant.indoor && getWeatherConditionMeta(weather.condition).isAdverse) {
    return `今天${weather.conditionLabel}，这家室内/地下直达不用折腾，主打${tagText}，步行约 ${restaurant.walkMinutes} 分钟即到。`;
  }
  return `主打${tagText}，步行约 ${restaurant.walkMinutes} 分钟，非常适合今天这波干饭小分队。`;
}

export function matchesGroupSize(restaurant: Restaurant, groupSize: GroupSize): boolean {
  switch (groupSize) {
    case 'small':
      return restaurant.minPeople <= 2 && restaurant.maxPeople >= 1;
    case 'medium':
      return restaurant.minPeople <= 5 && restaurant.maxPeople >= 3;
    case 'large':
      return restaurant.maxPeople >= 6;
  }
}

export function filterRestaurants(restaurants: Restaurant[], filters: FilterState): Restaurant[] {
  return restaurants.filter((restaurant) => {
    if (!matchesGroupSize(restaurant, filters.groupSize)) return false;
    if (filters.indoorOnly && !restaurant.indoor) return false;
    return true;
  });
}

export function computeWeightedCandidates(
  eligible: Restaurant[],
  weatherCondition: WeatherCondition,
  recentCounts: Map<string, number>,
): WeightedCandidate[] {
  const raw = eligible.map((restaurant) => {
    const baseWeight = restaurant.weight > 0 ? restaurant.weight : 10;
    let multiplier = 1;
    let weatherBoosted = false;

    if (weatherCondition === 'rain') {
      if (restaurant.indoor) {
        multiplier *= 3.0;
        weatherBoosted = true;
      } else {
        multiplier *= 0.5;
      }
    } else if (
      weatherCondition === 'hot' ||
      weatherCondition === 'windy' ||
      weatherCondition === 'cold'
    ) {
      if (restaurant.indoor) {
        multiplier *= 2.2;
        weatherBoosted = true;
      } else {
        multiplier *= 0.7;
      }
    }

    const recentCount = recentCounts.get(restaurant.id) ?? 0;
    if (recentCount > 0) {
      multiplier *= Math.max(0.1, Math.pow(0.25, recentCount));
    }

    return {
      restaurant,
      effectiveWeight: Math.max(0.5, baseWeight * multiplier),
      weatherBoosted,
      recentCount,
    };
  });

  const totalWeight = raw.reduce((sum, item) => sum + item.effectiveWeight, 0);

  return raw.map((item) => ({
    ...item,
    probabilityPct: totalWeight > 0 ? (item.effectiveWeight / totalWeight) * 100 : 0,
  }));
}

export function pickWeightedRestaurant(
  candidates: WeightedCandidate[],
  excludeId?: string,
): WeightedCandidate | null {
  if (candidates.length === 0) return null;

  const pool =
    candidates.length > 1 && excludeId
      ? candidates.filter((item) => item.restaurant.id !== excludeId)
      : candidates;

  const totalWeight = pool.reduce((sum, item) => sum + item.effectiveWeight, 0);
  if (totalWeight <= 0) return pool[0];

  let target = Math.random() * totalWeight;
  for (const item of pool) {
    target -= item.effectiveWeight;
    if (target <= 0) {
      return item;
    }
  }
  return pool[pool.length - 1];
}

export function buildReelStrip(
  eligible: Restaurant[],
  winner: Restaurant,
): { items: Restaurant[]; winnerIndex: number } {
  const totalItems = 21;
  const winnerIndex = 19;
  const items: Restaurant[] = [];

  if (eligible.length === 0) {
    return { items: [winner], winnerIndex: 0 };
  }

  for (let i = 0; i < totalItems; i += 1) {
    if (i === winnerIndex) {
      items.push(winner);
      continue;
    }
    const prevId = i > 0 ? items[i - 1].id : undefined;
    let pick = eligible[Math.floor(Math.random() * eligible.length)];
    if (eligible.length > 1 && (pick.id === prevId || (i === winnerIndex - 1 && pick.id === winner.id))) {
      const alt = eligible.filter(
        (item) => item.id !== prevId && !(i === winnerIndex - 1 && item.id === winner.id),
      );
      if (alt.length > 0) {
        pick = alt[Math.floor(Math.random() * alt.length)];
      }
    }
    items.push(pick);
  }

  return { items, winnerIndex };
}

export function getRerollEasterEgg(rerollCount: number): { title: string; body: string } | null {
  if (rerollCount < 3) return null;
  if (rerollCount === 3) {
    return {
      title: '达成隐藏成就：传媒港顶级纠结王',
      body: '第 3 次反悔了朋友！你不是饿，你是在用午饭决策逃避下午的会——再点一次我可要帮你盲选楼下全家关东煮了。',
    };
  }
  return {
    title: `已反悔第 ${rerollCount} 次 · 命运已翻白眼`,
    body: '选择权已经交给你这么多次还拿不定主意，不如谁先喊一声就听谁的，再拖黄浦江边饭点都要过了！',
  };
}

export function buildWeChatShareCopy(params: {
  restaurant: Restaurant;
  weather: WeatherState;
  groupSize: GroupSize;
  rerollCount: number;
}): string {
  const { restaurant, weather, groupSize, rerollCount } = params;
  const routeNote = restaurant.indoor ? '室内/地下直达不折腾' : '需要走一小段露天路线';
  const tempText = `${Math.round(weather.temperature)}°C`;
  const regretLine =
    rerollCount >= 3
      ? `（虽然反悔了 ${rerollCount} 次，但这次真的定啦！）`
      : rerollCount > 0
        ? `（经过 ${rerollCount} 轮激烈博弈最终胜出）`
        : '';

  const lines = [
    `【西岸传媒港 · 今日午饭召集令】`,
    `天气：${weather.conditionLabel} ${tempText}${weather.isManualOverride ? '（手动播报）' : ''}`,
    `阵容：${getGroupSizeLabel(groupSize)}`,
    `今天吃：${restaurant.name}${regretLine}`,
    `详情：${restaurant.category}｜步行约 ${restaurant.walkMinutes} 分钟（${routeNote}）`,
    `理由：${getRecommendationReason(restaurant, weather)}`,
    `本结果由「传媒港吃什么」加权抽签钦定，好吃算我功劳，踩雷怪天气和随机数，11:55 电梯口集合！`,
  ];

  return lines.join('\n');
}

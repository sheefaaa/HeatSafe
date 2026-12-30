import type {
  EnvironmentalAssessment,
  Profile,
  RiskAssessment,
  RiskLevel,
  RiskResult,
  WeatherSnapshot,
} from './types';

const SEVERITY: Record<RiskLevel, number> = {
  Low: 0,
  Moderate: 1,
  High: 2,
  Dangerous: 3,
};

function maxLevel(a: RiskLevel, b: RiskLevel): RiskLevel {
  return SEVERITY[a] >= SEVERITY[b] ? a : b;
}

function vulnerableToAir(profile: Profile): boolean {
  return (
    profile.ageGroup === 'senior' ||
    profile.ageGroup === 'child' ||
    profile.ageGroup === 'pregnant' ||
    profile.conditions.asthma ||
    profile.conditions.heart ||
    profile.conditions.diabetes
  );
}

function levelFromHeatScore(score: number): RiskLevel {
  if (score >= 70) return 'Dangerous';
  if (score >= 45) return 'High';
  if (score >= 22) return 'Moderate';
  return 'Low';
}

/**
 * PERSONAL HEAT RISK — independent of air quality.
 *
 * Documented thresholds (apparent / feels-like temperature):
 *   < 27°C  : no meaningful heat stress
 *   27–31.9 : caution (warm)
 *   32–38.9 : heat watch
 *   39–44.9 : heat warning
 *   >= 45°C : extreme heat emergency
 * Humidity (>= 60%, >= 75%) and UV (>= 8, >= 11) add stress; profile
 * vulnerabilities add points. AQI is deliberately NOT included here.
 */
export function assessHeatRisk(profile: Profile, weather: WeatherSnapshot): RiskAssessment {
  const feels = weather.feelsLikeC;
  const humidity = weather.humidity;
  const uv = weather.uvIndex;

  if (feels == null) {
    return {
      level: 'Low',
      score: 0,
      summary: 'Heat data unavailable',
      explanation:
        'Open-Meteo did not return a temperature value. Heat risk is not estimated — check your local weather advisory.',
      factors: ['Temperature unavailable'],
      actions: ['Check a local weather source before spending extended time outdoors.'],
      available: false,
    };
  }

  let score = 0;
  const factors: string[] = [];
  const actions: string[] = [];

  if (feels >= 45) {
    score += 75;
    factors.push(`Feels like ${Math.round(feels)}°C — extreme heat emergency (≥45°C)`);
  } else if (feels >= 39) {
    score += 55;
    factors.push(`Feels like ${Math.round(feels)}°C — heat warning (39–44.9°C)`);
  } else if (feels >= 32) {
    score += 35;
    factors.push(`Feels like ${Math.round(feels)}°C — heat watch (32–38.9°C)`);
  } else if (feels >= 27) {
    score += 15;
    factors.push(`Feels like ${Math.round(feels)}°C — warm conditions (27–31.9°C)`);
  } else {
    factors.push(`Feels like ${Math.round(feels)}°C — below the 27°C heat-stress threshold`);
  }

  if (humidity != null && humidity >= 75 && feels >= 28) {
    score += 14;
    factors.push(`Humidity ${Math.round(humidity)}% — sweat evaporates slowly (≥75%)`);
  } else if (humidity != null && humidity >= 60 && feels >= 28) {
    score += 8;
    factors.push(`Humidity ${Math.round(humidity)}% — adds heat stress (≥60%)`);
  }

  if (uv != null && uv >= 11) {
    score += 12;
    factors.push(`UV index ${Math.round(uv)} — extreme sun exposure (≥11)`);
  } else if (uv != null && uv >= 8) {
    score += 8;
    factors.push(`UV index ${Math.round(uv)} — very high sun exposure (≥8)`);
  }

  if (profile.ageGroup === 'senior') {
    score += 16;
    factors.push('Older adults sense heat and thirst more slowly');
    actions.push('Sip water every 20–30 minutes, even if you do not feel thirsty.');
  } else if (profile.ageGroup === 'child') {
    score += 10;
    factors.push('Children heat up faster than adults');
    actions.push('Schedule outdoor play before 10 AM or after 6 PM.');
  } else if (profile.ageGroup === 'pregnant') {
    score += 12;
    factors.push('Pregnancy increases heat sensitivity');
    actions.push('Take shade breaks and avoid strenuous activity in peak heat.');
  }

  if (profile.conditions.heart) {
    score += 16;
    factors.push('Heart condition — heat adds cardiovascular strain');
    actions.push('Avoid sudden exertion; seek medical help for chest discomfort or dizziness.');
  }
  if (profile.conditions.diabetes) {
    score += 8;
    factors.push('Diabetes can affect hydration and temperature regulation');
    actions.push('Check hydration and monitor blood sugar more often in heat.');
  }
  if (profile.outdoorWorker) {
    score += 12;
    factors.push('Outdoor exposure raises heat load');
    actions.push('Take shaded breaks away from peak sun and use a buddy system.');
  }
  if (!profile.hasCooling) {
    score += 12;
    factors.push('No reliable cooling at home');
    actions.push('Identify a nearby air-conditioned space before temperatures peak.');
  }
  if (profile.livesAlone && feels >= 27) {
    score += 8;
    factors.push('Living alone — symptoms may go unnoticed');
    actions.push('Set a safety check-in so someone can reach you.');
  }

  const clamped = Math.min(Math.round(score), 100);
  const level = levelFromHeatScore(clamped);

  if (feels >= 32) {
    actions.push('Drink water regularly; avoid alcohol and sugary drinks.');
    actions.push('Wear loose, light clothing and seek shade or air conditioning.');
  } else if (feels >= 27) {
    actions.push('Keep hydrated and take shade breaks during peak sun.');
  }
  if (uv != null && uv >= 6) {
    actions.push('Use sunscreen, a hat, and sunglasses when outside.');
  }
  if (actions.length === 0) {
    actions.push('Heat stress is low for your profile today. Keep up normal hydration.');
  }

  return {
    level,
    score: clamped,
    summary: `${level} personal heat risk`,
    explanation: `Based on feels-like temperature (${Math.round(feels)}°C), humidity, UV, and your profile. Heat scoring bands: <27°C low, 32°C heat watch, 39°C heat warning, ≥45°C extreme. Air quality is assessed separately.`,
    factors,
    actions: unique(actions),
    available: true,
  };
}

/**
 * AIR-QUALITY RISK — independent of heat. Uses US EPA AQI bands (US AQI scale).
 *
 *   0–50    Good                               → Low (baseline 5)
 *   51–100  Moderate                           → Moderate (baseline 28)
 *   101–150 Unhealthy for Sensitive Groups     → Moderate (healthy), High (sensitive) (baseline 58)
 *   151–200 Unhealthy                          → High for everyone (baseline 78)
 *   201–300 Very Unhealthy                     → Dangerous (baseline 92)
 *   301+    Hazardous                          → Dangerous (baseline 100)
 *
 * Conservative rule: a sensitive profile raises the level by one step but never
 * lowers the level below the EPA band minimum. An unhealthy AQI can therefore
 * never be reported as Low, no matter how comfortable the temperature is.
 */
export function assessAirRisk(profile: Profile, weather: WeatherSnapshot): RiskAssessment {
  const aqi = weather.aqi;

  if (aqi == null) {
    return {
      level: 'Moderate',
      score: 0,
      summary: 'Air quality unavailable',
      explanation:
        'Open-Meteo did not return a US AQI value for this location. We will not guess an air-quality level — check your local air-quality advisory.',
      factors: ['US AQI unavailable'],
      actions: ['Check a local air-quality advisory before prolonged outdoor activity.'],
      available: false,
    };
  }

  const sensitive = vulnerableToAir(profile);
  const rounded = Math.round(aqi);
  let band: string;
  let baselineScore: number;
  let bandLevel: RiskLevel;
  let meaning: string;

  if (aqi <= 50) {
    band = 'Good (0–50)';
    baselineScore = 5;
    bandLevel = 'Low';
    meaning = 'Air quality is satisfactory and poses little or no risk.';
  } else if (aqi <= 100) {
    band = 'Moderate (51–100)';
    baselineScore = 28;
    bandLevel = 'Moderate';
    meaning = 'Acceptable for most people; unusually sensitive people should reduce prolonged outdoor exertion.';
  } else if (aqi <= 150) {
    band = 'Unhealthy for Sensitive Groups (101–150)';
    baselineScore = 58;
    bandLevel = sensitive ? 'High' : 'Moderate';
    meaning = sensitive
      ? 'Your profile is in a sensitive group — reduce prolonged outdoor exertion.'
      : 'Children, older adults, and people with breathing or heart conditions should reduce outdoor exertion.';
  } else if (aqi <= 200) {
    band = 'Unhealthy (151–200)';
    baselineScore = 78;
    bandLevel = 'High';
    meaning = 'Everyone may begin to experience health effects; sensitive groups should avoid prolonged outdoor exertion.';
  } else if (aqi <= 300) {
    band = 'Very Unhealthy (201–300)';
    baselineScore = 92;
    bandLevel = 'Dangerous';
    meaning = 'Health alert: everyone may experience serious effects. Avoid outdoor exertion.';
  } else {
    band = 'Hazardous (301+)';
    baselineScore = 100;
    bandLevel = 'Dangerous';
    meaning = 'Emergency conditions: the entire population is likely to be affected.';
  }

  const factors = [`US AQI ${rounded} — ${band}`, meaning];
  if (sensitive && aqi > 50) {
    factors.push('Your profile is more sensitive to air pollution');
  }

  const actions: string[] = [];
  if (aqi > 100) {
    actions.push('Limit prolonged outdoor activity and choose indoor, filtered spaces.');
    actions.push('Keep windows closed and use indoor filtration if available.');
  } else if (aqi > 50) {
    actions.push('If you are sensitive to pollution, ease off prolonged outdoor exertion.');
  } else {
    actions.push('Air quality is good — a good time for outdoor activity if heat allows.');
  }
  if (profile.conditions.asthma && aqi > 50) {
    actions.push('Keep your rescue inhaler with you and follow your asthma action plan.');
  }

  return {
    level: bandLevel,
    score: Math.min(baselineScore + (sensitive && aqi > 50 ? 8 : 0), 100),
    summary: `${bandLevel} air quality`,
    explanation: `US EPA AQI band: ${band}. ${meaning} Air quality is scored independently of heat so an unhealthy AQI is never hidden by a comfortable temperature.`,
    factors,
    actions: unique(actions),
    available: true,
  };
}

/**
 * OVERALL ENVIRONMENTAL SAFETY = the more severe of personal heat risk and
 * air-quality risk. A Low heat result can never mask an unhealthy AQI warning.
 */
export function assessEnvironment(
  profile: Profile,
  weather: WeatherSnapshot
): EnvironmentalAssessment {
  const heat = assessHeatRisk(profile, weather);
  const air = assessAirRisk(profile, weather);
  const level = maxLevel(heat.level, air.level);
  const dominant = SEVERITY[air.level] > SEVERITY[heat.level] ? 'air quality' : 'heat';

  const summary =
    level === 'Low'
      ? 'Low overall environmental risk'
      : `${level} overall risk — driven by ${dominant}`;

  const explanation =
    `Overall status takes the more serious of the two independent results: personal heat risk (${heat.level}) ` +
    `and air-quality risk (${air.level}${air.available ? '' : ' — data unavailable, not estimated'}). ` +
    `Using the conservative rule, a low heat score never overrides an unhealthy air-quality warning.`;

  const factors = [
    `Personal heat: ${heat.level}${heat.available ? ` · ${heat.score}/100` : ' · no data'}`,
    `Air quality (US AQI): ${air.level}${air.available ? ` · ${Math.round(weather.aqi ?? 0)}` : ' · no data'}`,
  ];

  let alert: string | null = null;
  if (air.available && SEVERITY[air.level] >= SEVERITY.High) {
    alert =
      `Air-quality alert: US AQI ${Math.round(weather.aqi ?? 0)} is ${air.level.toLowerCase()} ` +
      `(${weather.aqi != null && weather.aqi <= 200 ? 'Unhealthy' : 'Very unhealthy / hazardous'}) ` +
      'even if the temperature feels mild. Reduce prolonged outdoor activity.';
  } else if (heat.available && SEVERITY[heat.level] >= SEVERITY.High) {
    alert = `Heat alert: ${heat.summary}. Follow your heat action plan and check on others.`;
  } else if (!air.available) {
    alert = 'Air-quality data is unavailable. We will not estimate it — check a local advisory.';
  }

  const overall: RiskAssessment = {
    level,
    score: Math.max(heat.score, air.score),
    summary,
    explanation,
    factors,
    actions: unique([...heat.actions, ...air.actions]).slice(0, 6),
    available: heat.available && air.available,
  };

  return { heat, air, overall, actions: overall.actions, alert };
}

function unique(items: string[]): string[] {
  return Array.from(new Set(items));
}

/** Backward-compatible wrapper: returns personal heat risk (plus merged actions). */
export function assessRisk(profile: Profile, weather: WeatherSnapshot): RiskResult {
  const assessment = assessEnvironment(profile, weather);
  return {
    score: assessment.heat.score,
    level: assessment.heat.level,
    reasons: assessment.heat.factors,
    actions: assessment.actions,
  };
}

export function riskColors(level: RiskLevel) {
  switch (level) {
    case 'Dangerous':
      return { bg: '#7A1C1C', soft: '#FDE8E8', text: '#FFFFFF', badge: '#B42318' };
    case 'High':
      return { bg: '#C2410C', soft: '#FFF1E6', text: '#FFFFFF', badge: '#D9480F' };
    case 'Moderate':
      return { bg: '#B7791F', soft: '#FFFBEB', text: '#FFFFFF', badge: '#B7791F' };
    default:
      return { bg: '#1F7A4D', soft: '#ECFDF3', text: '#FFFFFF', badge: '#1F7A4D' };
  }
}

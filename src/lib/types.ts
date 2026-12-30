export type AgeGroup = 'child' | 'adult' | 'senior' | 'pregnant';
export type RiskLevel = 'Low' | 'Moderate' | 'High' | 'Dangerous';

export type Profile = {
  name: string;
  ageGroup: AgeGroup;
  conditions: {
    asthma: boolean;
    heart: boolean;
    diabetes: boolean;
  };
  livesAlone: boolean;
  outdoorWorker: boolean;
  hasCooling: boolean;
  trustedContactName: string;
  trustedContactPhone: string;
  cityId: string;
  emergencyNumber: string;
};

/** Nullable fields mean "not returned by the data source" — never fabricated. */
export type WeatherSnapshot = {
  temperatureC: number | null;
  humidity: number | null;
  feelsLikeC: number | null;
  uvIndex: number | null;
  aqi: number | null; // US AQI scale (US EPA)
  condition: string;
  isDemo: boolean;
  locationLabel: string;
  observedAt: string | null; // Open-Meteo observation timestamp
  fetchedAt: string; // When the app last received data
  source: 'Open-Meteo' | 'Demo';
  locationSource: 'gps' | 'selected-city' | 'demo-city';
};

export type RiskAssessment = {
  level: RiskLevel;
  score: number;
  summary: string;
  /** Plain-language explanation including the documented thresholds used. */
  explanation: string;
  factors: string[];
  actions: string[];
  /** False when the underlying measurement was not available. */
  available: boolean;
};

export type EnvironmentalAssessment = {
  heat: RiskAssessment;
  air: RiskAssessment;
  overall: RiskAssessment;
  /** Deduplicated, prioritized actions from both domains. */
  actions: string[];
  /** High-priority warning that must never be hidden by a low heat score. */
  alert: string | null;
};

/** Kept for backward compatibility with existing callers. */
export type RiskResult = {
  score: number;
  level: RiskLevel;
  reasons: string[];
  actions: string[];
};

export type CheckIn = {
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  status: 'safe' | 'missed' | 'sms_opened';
  checkedInAt?: string; // ISO timestamp of successful check-in
  nextCheckInAt?: string; // ISO timestamp of next suggested check-in
  note?: string;
};

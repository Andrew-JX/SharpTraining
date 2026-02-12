import {
  AppSettings,
  BodyMetric,
  FoodEntry,
  PeriodRecord,
  Profile,
  WaterEntry,
  WorkoutSession,
  WorkoutTemplate,
} from './types';

const KEY = {
  profile: 'ruilian.profile.v1',
  settings: 'ruilian.settings.v1',
  food: 'ruilian.food.v1',
  water: 'ruilian.water.v1',
  body: 'ruilian.body.v1',
  sessions: 'ruilian.sessions.v1',
  templates: 'ruilian.templates.v1',
  period: 'ruilian.period.v1',
};

export const defaultProfile: Profile = {
  nickname: '锐练用户',
  goal: 'health',
  heightCm: 170,
  weightUnit: 'kg',
};

export const defaultSettings: AppSettings = {
  ai: {
    endpoint: '',
    apiKey: '',
  },
  sync: {
    enabled: true,
    spaceId: 'public',
  },
  account: {
    token: '',
    user: undefined,
  },
};


function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    const data = JSON.parse(raw) as unknown;
    return data as T;
  } catch {
    return fallback;
  }
}

export function loadProfile(): Profile {
  return {
    ...defaultProfile,
    ...safeParse<Partial<Profile>>(localStorage.getItem(KEY.profile), {}),
  };
}

export function saveProfile(p: Profile) {
  localStorage.setItem(KEY.profile, JSON.stringify(p));
}

export function loadSettings(): AppSettings {
  const raw = safeParse<Partial<AppSettings>>(localStorage.getItem(KEY.settings), {});
  return {
    ...defaultSettings,
    ...raw,
    ai: {
      ...defaultSettings.ai,
      ...(raw.ai ?? {}),
    },
    sync: {
      ...defaultSettings.sync,
      ...(raw.sync ?? {}),
    },
    account: {
      ...defaultSettings.account,
      ...(raw.account ?? {}),
    },
  };
}



export function saveSettings(s: AppSettings) {
  localStorage.setItem(KEY.settings, JSON.stringify(s));
}

export function loadFood(): FoodEntry[] {
  return safeParse<FoodEntry[]>(localStorage.getItem(KEY.food), []);
}

export function saveFood(list: FoodEntry[]) {
  localStorage.setItem(KEY.food, JSON.stringify(list));
}

export function loadWater(): WaterEntry[] {
  return safeParse<WaterEntry[]>(localStorage.getItem(KEY.water), []);
}

export function saveWater(list: WaterEntry[]) {
  localStorage.setItem(KEY.water, JSON.stringify(list));
}

export function loadBodyMetrics(): BodyMetric[] {
  return safeParse<BodyMetric[]>(localStorage.getItem(KEY.body), []);
}

export function saveBodyMetrics(list: BodyMetric[]) {
  localStorage.setItem(KEY.body, JSON.stringify(list));
}

export function loadSessions(): WorkoutSession[] {
  return safeParse<WorkoutSession[]>(localStorage.getItem(KEY.sessions), []);
}

export function saveSessions(list: WorkoutSession[]) {
  localStorage.setItem(KEY.sessions, JSON.stringify(list));
}

export function loadTemplates(): WorkoutTemplate[] {
  return safeParse<WorkoutTemplate[]>(localStorage.getItem(KEY.templates), []);
}

export function saveTemplates(list: WorkoutTemplate[]) {
  localStorage.setItem(KEY.templates, JSON.stringify(list));
}

export function loadPeriod(): PeriodRecord[] {
  return safeParse<PeriodRecord[]>(localStorage.getItem(KEY.period), []);
}

export function savePeriod(list: PeriodRecord[]) {
  localStorage.setItem(KEY.period, JSON.stringify(list));
}

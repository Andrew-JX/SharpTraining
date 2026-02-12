export type NavKey = 'train' | 'moves' | 'quick' | 'history' | 'me';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface Macro {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface FoodEntry {
  id: string;
  date: string; // YYYY-MM-DD
  meal: MealType;
  name: string;
  macro: Macro;
  createdAt: string; // ISO
}

export interface WaterEntry {
  id: string;
  date: string; // YYYY-MM-DD
  ml: number;
  createdAt: string; // ISO
}

export interface BodyMetric {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg?: number;
  bodyFatPct?: number;
  notes?: string;
  createdAt: string; // ISO
}

export type WorkoutType = 'strength' | 'cardio' | 'hiit';
export type WeightUnit = 'kg' | 'lb';

export interface SetEntry {
  id: string;
  reps: number;
  weight: number;
  unit: WeightUnit;
  kind: 'warmup' | 'work';
}

export interface ExerciseRef {
  id: string;
  name: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
}

export interface WorkoutExercise {
  id: string;
  exercise: ExerciseRef;
  sets: SetEntry[];
  notes?: string;
}

export interface WorkoutSession {
  id: string;
  date: string; // YYYY-MM-DD
  type: WorkoutType;
  title: string;
  durationMin?: number;
  exercises: WorkoutExercise[];
  notes?: string;
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

export interface WorkoutTemplate {
  id: string;
  title: string;
  type: WorkoutType;
  exercises: Array<{
    id: string;
    exercise: ExerciseRef;
    targetSets: number;
    targetRepsText: string;
  }>;
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

export interface PeriodRecord {
  id: string;
  date: string; // YYYY-MM-DD
  phase: 'period' | 'ovulation' | 'pms' | 'follicular' | 'luteal';
  symptoms: string[];
  notes?: string;
  createdAt: string; // ISO
}

export interface Profile {
  nickname: string;
  goal: 'fatloss' | 'muscle' | 'performance' | 'health';
  heightCm?: number;
  weightUnit: WeightUnit;
}

export interface AiSettings {
  endpoint: string; // e.g. https://...
  apiKey: string;
}

export interface SyncSettings {
  enabled: boolean;
  spaceId: string; // 当前同步空间：public（演示/作业模式）或“受权限控制的 Space ID”
}

export interface AccountInfo {
  id: string;
  email: string;
  nickname: string;
}

export interface AccountSettings {
  token: string; // JWT
  user?: AccountInfo;
}

export interface AppSettings {
  ai: AiSettings;
  sync: SyncSettings;
  account: AccountSettings;
}



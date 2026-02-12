import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AppSettings,
  BodyMetric,
  FoodEntry,
  NavKey,
  PeriodRecord,
  Profile,
  WaterEntry,
  WorkoutSession,
  WorkoutTemplate,
} from './types';
import {
  loadBodyMetrics,
  loadFood,
  loadPeriod,
  loadProfile,
  loadSessions,
  loadSettings,
  loadTemplates,
  loadWater,
  saveBodyMetrics,
  saveFood,
  savePeriod,
  saveProfile,
  saveSessions,
  saveSettings,
  saveTemplates,
  saveWater,
} from './storage';
import { nowIso } from './date';

type Snapshot = {
  profile: Profile;
  settings: AppSettings;
  food: FoodEntry[];
  water: WaterEntry[];
  body: BodyMetric[];
  sessions: WorkoutSession[];
  templates: WorkoutTemplate[];
  period: PeriodRecord[];
};

const CLIENT_KEY = 'ruilian.clientId.v1';

function getOrCreateClientId(): string {
  const existing = localStorage.getItem(CLIENT_KEY);
  if (existing) return existing;
  const next =
    (typeof crypto !== 'undefined' && 'randomUUID' in crypto && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
  localStorage.setItem(CLIENT_KEY, next);
  return next;
}

function normalizeSnapshot(raw: any, fallback: Snapshot): Snapshot {
  const nextSettings: AppSettings = {
    ...fallback.settings,
    ...(raw?.settings ?? {}),
    ai: {
      ...fallback.settings.ai,
      ...(raw?.settings?.ai ?? {}),
    },
    sync: {
      ...fallback.settings.sync,
      ...(raw?.settings?.sync ?? {}),
    },
  };

  return {
    profile: { ...fallback.profile, ...(raw?.profile ?? {}) },
    settings: nextSettings,
    food: Array.isArray(raw?.food) ? (raw.food as FoodEntry[]) : fallback.food,
    water: Array.isArray(raw?.water) ? (raw.water as WaterEntry[]) : fallback.water,
    body: Array.isArray(raw?.body) ? (raw.body as BodyMetric[]) : fallback.body,
    sessions: Array.isArray(raw?.sessions) ? (raw.sessions as WorkoutSession[]) : fallback.sessions,
    templates: Array.isArray(raw?.templates) ? (raw.templates as WorkoutTemplate[]) : fallback.templates,
    period: Array.isArray(raw?.period) ? (raw.period as PeriodRecord[]) : fallback.period,
  };
}

export function useRuilian() {
  const [nav, setNav] = useState<NavKey>('train');

  const [profile, setProfile] = useState<Profile>(() => loadProfile());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());

  const [food, setFood] = useState<FoodEntry[]>(() => loadFood());
  const [water, setWater] = useState<WaterEntry[]>(() => loadWater());
  const [body, setBody] = useState<BodyMetric[]>(() => loadBodyMetrics());
  const [sessions, setSessions] = useState<WorkoutSession[]>(() => loadSessions());
  const [templates, setTemplates] = useState<WorkoutTemplate[]>(() => loadTemplates());
  const [period, setPeriod] = useState<PeriodRecord[]>(() => loadPeriod());

  useEffect(() => saveProfile(profile), [profile]);
  useEffect(() => saveSettings(settings), [settings]);
  useEffect(() => saveFood(food), [food]);
  useEffect(() => saveWater(water), [water]);
  useEffect(() => saveBodyMetrics(body), [body]);
  useEffect(() => saveSessions(sessions), [sessions]);
  useEffect(() => saveTemplates(templates), [templates]);
  useEffect(() => savePeriod(period), [period]);

  const clientIdRef = useRef<string>('');
  if (!clientIdRef.current) clientIdRef.current = getOrCreateClientId();

  const cloudVersionRef = useRef<number>(0);
  const cloudReadyRef = useRef<boolean>(false);
  const suppressCloudPushRef = useRef<boolean>(false);
  const pushTimerRef = useRef<number | undefined>(undefined);

  function buildSnapshot(): Snapshot {
    return {
      profile,
      settings,
      food,
      water,
      body,
      sessions,
      templates,
      period,
    };
  }

  function applyRemoteSnapshot(remote: Snapshot) {
    suppressCloudPushRef.current = true;
    try {
      setProfile(remote.profile);
      setSettings(remote.settings);
      setFood(remote.food);
      setWater(remote.water);
      setBody(remote.body);
      setSessions(remote.sessions);
      setTemplates(remote.templates);
      setPeriod(remote.period);
    } finally {
      // setState 是异步的，但我们只需要在 effect 触发前防抖期内避免二次 push
      window.setTimeout(() => {
        suppressCloudPushRef.current = false;
      }, 0);
    }
  }

  const syncEnabled = Boolean(settings.sync?.enabled);
  const spaceId = (settings.sync?.spaceId || 'public').trim() || 'public';
  const token = (settings.account?.token || '').trim();
  const needsAuth = spaceId !== 'public';
  const canUseCloudSync =
    typeof window !== 'undefined' && (window.location.protocol === 'http:' || window.location.protocol === 'https:');
  const canUseThisSpace = !needsAuth || Boolean(token);

  useEffect(() => {
    if (!syncEnabled) return;
    // file:// 直接打开 dist/index.html 时，禁用云端请求，避免控制台报错/影响输入体验
    if (!canUseCloudSync) return;
    // 受权限控制的空间必须登录后才能同步
    if (!canUseThisSpace) return;

    let cancelled = false;
    cloudReadyRef.current = false;

    async function bootstrap() {
      try {
        const headers: Record<string, string> = {};
        if (needsAuth && token) headers.Authorization = `Bearer ${token}`;

        const r = await fetch(`/api/state/${encodeURIComponent(spaceId)}`, Object.keys(headers).length ? { headers } : undefined);
        if (!r.ok) return;
        const state = (await r.json()) as { version: number; data: unknown };
        if (cancelled) return;

        cloudVersionRef.current = Number(state.version || 0);
        cloudReadyRef.current = true;

        const local = buildSnapshot();
        const serverData = state.data as any;
        const isServerEmpty = !serverData || (typeof serverData === 'object' && Object.keys(serverData).length === 0);

        if (cloudVersionRef.current === 0 && isServerEmpty) {
          // 云端是空的：用当前本地数据初始化云端（方便你“第一次上线就同步”）
          await fetch(`/api/state/${encodeURIComponent(spaceId)}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              ...(needsAuth && token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({ baseVersion: 0, data: local, clientId: clientIdRef.current }),
          });
          return;
        }

        const normalized = normalizeSnapshot(serverData, local);
        applyRemoteSnapshot(normalized);
      } catch {
        // 离线/后端不可用时：继续使用本地数据
      }
    }

    bootstrap();

    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const wsUrl = `${proto}://${window.location.host}/ws?spaceId=${encodeURIComponent(spaceId)}&clientId=${encodeURIComponent(
      clientIdRef.current,
    )}${needsAuth && token ? `&token=${encodeURIComponent(token)}` : ''}`;
    const ws = new WebSocket(wsUrl);

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data)) as any;
        if (msg?.type !== 'state') return;
        if (String(msg.spaceId || '') !== spaceId) return;
        if (msg.clientId && String(msg.clientId) === clientIdRef.current) return;

        const nextVersion = Number(msg.version || 0);
        if (!Number.isFinite(nextVersion) || nextVersion <= cloudVersionRef.current) return;

        const local = buildSnapshot();
        const normalized = normalizeSnapshot(msg.data, local);
        cloudVersionRef.current = nextVersion;
        cloudReadyRef.current = true;
        applyRemoteSnapshot(normalized);
      } catch {
        // ignore
      }
    };

    return () => {
      cancelled = true;
      ws.close();
    };
  }, [syncEnabled, spaceId]);

  useEffect(() => {
    if (!syncEnabled) return;
    if (!cloudReadyRef.current) return;
    if (suppressCloudPushRef.current) return;

    if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);

    pushTimerRef.current = window.setTimeout(async () => {
      const snapshot = buildSnapshot();

      async function pushOnce(baseVersion: number) {
        const r = await fetch(`/api/state/${encodeURIComponent(spaceId)}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            ...(needsAuth && token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ baseVersion, data: snapshot, clientId: clientIdRef.current }),
        });

        if (r.status === 409) {
          const conflict = (await r.json()) as any;
          const latest = conflict?.latest as any;
          const latestVersion = Number(latest?.version || 0);
          cloudVersionRef.current = latestVersion;

          // 简单策略：自动用“本地最新”覆盖一次（Last-Write-Wins），保证你这次改动不会丢
          return pushOnce(latestVersion);
        }

        if (!r.ok) return;
        const next = (await r.json()) as { version: number };
        cloudVersionRef.current = Number(next.version || cloudVersionRef.current);
      }

      try {
        await pushOnce(cloudVersionRef.current);
      } catch {
        // ignore
      }
    }, 800);
  }, [
    syncEnabled,
    spaceId,
    profile,
    settings,
    food,
    water,
    body,
    sessions,
    templates,
    period,
  ]);

  const sortedSessions = useMemo(() => {
    return [...sessions].sort((a, b) => (a.date === b.date ? b.updatedAt.localeCompare(a.updatedAt) : b.date.localeCompare(a.date)));
  }, [sessions]);

  function upsertSession(next: WorkoutSession) {
    setSessions((prev) => {
      const idx = prev.findIndex((x) => x.id === next.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...next, updatedAt: nowIso() };
        return copy;
      }
      return [{ ...next, updatedAt: nowIso(), createdAt: nowIso() }, ...prev];
    });
  }

  function removeSession(id: string) {
    setSessions((prev) => prev.filter((x) => x.id !== id));
  }

  function upsertTemplate(next: WorkoutTemplate) {
    setTemplates((prev) => {
      const idx = prev.findIndex((x) => x.id === next.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...next, updatedAt: nowIso() };
        return copy;
      }
      return [{ ...next, updatedAt: nowIso(), createdAt: nowIso() }, ...prev];
    });
  }

  function removeTemplate(id: string) {
    setTemplates((prev) => prev.filter((x) => x.id !== id));
  }

  return {
    nav,
    setNav,
    profile,
    setProfile,
    settings,
    setSettings,
    food,
    setFood,
    water,
    setWater,
    body,
    setBody,
    sessions: sortedSessions,
    setSessions,
    templates,
    setTemplates,
    period,
    setPeriod,
    upsertSession,
    removeSession,
    upsertTemplate,
    removeTemplate,
  };
}


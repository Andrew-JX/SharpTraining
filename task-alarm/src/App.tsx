import { useMemo, useState } from 'react';
import { Button, Space } from 'tdesign-react';
import { AddIcon } from 'tdesign-icons-react';
import { BottomNav } from './ui/BottomNav';
import { TopBrand } from './ui/TopBrand';
import { useRuilian } from './app/useRuilian';
import { todayStr } from './app/date';
import { FoodEntry, WaterEntry, WorkoutTemplate, WorkoutSession } from './app/types';
import { TrainingPage } from './pages/TrainingPage';
import { MovementsPage } from './pages/MovementsPage';
import { QuickPage } from './pages/QuickPage';
import { HistoryPage } from './pages/HistoryPage';
import { MePage } from './pages/MePage';

function makeId() {
  return crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
}

export default function App() {
  const store = useRuilian();
  const [activeDate, setActiveDate] = useState(todayStr());

  const dateFood = useMemo(() => store.food, [store.food]);
  const dateWater = useMemo(() => store.water, [store.water]);

  function addFood(e: FoodEntry) {
    store.setFood((prev) => [e, ...prev]);
  }

  function addWater(e: WaterEntry) {
    store.setWater((prev) => [e, ...prev]);
  }

  function removeFood(id: string) {
    store.setFood((prev) => prev.filter((x) => x.id !== id));
  }

  function createTemplate(t: WorkoutTemplate) {
    store.upsertTemplate(t);
  }

  function startTemplate(t: WorkoutTemplate) {
    const now = new Date().toISOString();
    const s: WorkoutSession = {
      id: makeId(),
      date: activeDate,
      type: t.type,
      title: t.title.replace(/^模板：/, '').trim() || t.title,
      exercises: t.exercises.map((x) => ({
        id: makeId(),
        exercise: x.exercise,
        sets: Array.from({ length: Math.max(1, x.targetSets) }, () => ({
          id: makeId(),
          reps: Number(x.targetRepsText.split('-')[0]) || 10,
          weight: 0,
          unit: store.profile.weightUnit,
          kind: 'work' as const,
        })),
      })),
      notes: '',
      createdAt: now,
      updatedAt: now,
    };
    store.upsertSession(s);
    store.setNav('history');
  }

  const rightSlot = useMemo(() => {
    return (
      <Space>
        <Button theme="primary" variant="outline" icon={<AddIcon />} onClick={() => store.setNav('quick')}>
          新建
        </Button>
      </Space>
    );
  }, [store]);

  return (
    <div className="h-full">
      <TopBrand rightSlot={rightSlot} />

      <div className="mx-auto h-full max-w-6xl px-3 pt-16 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-4 md:pt-20">
        {store.nav === 'train' && (
          <TrainingPage
            date={activeDate}
            food={dateFood}
            water={dateWater}
            templates={store.templates}
            aiEndpoint={store.settings.ai.endpoint}
            aiKey={store.settings.ai.apiKey}
            onAddFood={addFood}
            onAddWater={addWater}
            onRemoveFood={removeFood}
            onStartTemplate={startTemplate}
            onCreateTemplate={createTemplate}
          />
        )}

        {store.nav === 'moves' && <MovementsPage />}

        {store.nav === 'quick' && (
          <QuickPage
            onGoDiet={() => store.setNav('train')}
            onNewStrength={() => store.setNav('history')}
            onNewCardio={() => store.setNav('history')}
            onNewHiit={() => store.setNav('history')}
            onBody={() => store.setNav('me')}
            onPeriod={() => store.setNav('me')}
          />
        )}

        {store.nav === 'history' && (
          <HistoryPage
            sessions={store.sessions}
            templates={store.templates}
            onUpsertSession={store.upsertSession}
            onRemoveSession={store.removeSession}
            onUpsertTemplate={store.upsertTemplate}
            defaultUnit={store.profile.weightUnit}
          />
        )}

        {store.nav === 'me' && (
          <MePage
            profile={store.profile}
            settings={store.settings}
            body={store.body}
            period={store.period}
            onAddBody={(m) => store.setBody((prev) => [m, ...prev])}
            onAddPeriod={(r) => store.setPeriod((prev) => [r, ...prev])}
            onChangeProfile={store.setProfile}
            onChangeSettings={store.setSettings}
          />
        )}
      </div>

      <BottomNav value={store.nav} onChange={store.setNav} />
    </div>
  );
}

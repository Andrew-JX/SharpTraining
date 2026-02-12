import { Button, Card, Divider, Popconfirm, Statistic, Tag, Typography } from 'tdesign-react';
import { AddIcon, ChatIcon, DeleteIcon, PlusIcon } from 'tdesign-icons-react';
import { useMemo, useState } from 'react';
import { FoodEntry, Macro, WaterEntry, WorkoutTemplate } from '../app/types';
import { todayStr } from '../app/date';
import { FoodQuickDrawer, mealLabel, WaterQuickDrawer } from '../ui/NutritionDrawers';
import { AiAskDrawer } from '../ui/AiAskDrawer';
import { TemplateBuilderDrawer } from '../ui/TemplateBuilderDrawer';

const { Title, Text } = Typography;

function sumMacro(list: FoodEntry[]): Macro {
  return list.reduce(
    (acc, x) => ({
      calories: acc.calories + (x.macro.calories || 0),
      protein: acc.protein + (x.macro.protein || 0),
      carbs: acc.carbs + (x.macro.carbs || 0),
      fat: acc.fat + (x.macro.fat || 0),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

export function TrainingPage(props: {
  date: string;
  food: FoodEntry[];
  water: WaterEntry[];
  templates: WorkoutTemplate[];
  aiEndpoint: string;
  aiKey: string;
  onAddFood: (e: FoodEntry) => void;
  onAddWater: (e: WaterEntry) => void;
  onRemoveFood: (id: string) => void;
  onStartTemplate: (t: WorkoutTemplate) => void;
  onCreateTemplate: (t: WorkoutTemplate) => void;
}) {
  const {
    date,
    food,
    water,
    templates,
    aiEndpoint,
    aiKey,
    onAddFood,
    onAddWater,
    onRemoveFood,
    onStartTemplate,
    onCreateTemplate,
  } = props;

  const dayFood = useMemo(() => food.filter((x) => x.date === date), [food, date]);
  const dayWater = useMemo(() => water.filter((x) => x.date === date), [water, date]);

  const totals = useMemo(() => sumMacro(dayFood), [dayFood]);
  const waterMl = useMemo(() => dayWater.reduce((s, x) => s + (x.ml || 0), 0), [dayWater]);

  const groupedFood = useMemo(() => {
    const m = new Map<string, FoodEntry[]>();
    dayFood.forEach((x) => {
      const k = x.meal;
      const cur = m.get(k) ?? [];
      cur.push(x);
      m.set(k, cur);
    });
    return m;
  }, [dayFood]);

  const [foodOpen, setFoodOpen] = useState(false);
  const [waterOpen, setWaterOpen] = useState(false);
  const [askOpen, setAskOpen] = useState(false);
  const [tplOpen, setTplOpen] = useState(false);

  const officialPlans: WorkoutTemplate[] = useMemo(() => {
    const base = new Date().toISOString();
    return [
      {
        id: 'official-3day-fullbody',
        title: '官方推荐：三天全身（新手打底）',
        type: 'strength',
        exercises: [
          {
            id: 't1',
            exercise: { id: 'barbell-bench-press', name: '杠铃卧推', primaryMuscles: ['胸'], secondaryMuscles: ['三头', '前三角'] },
            targetSets: 3,
            targetRepsText: '8-10',
          },
          {
            id: 't2',
            exercise: { id: 'lat-pulldown', name: '高位下拉', primaryMuscles: ['背'], secondaryMuscles: ['二头'] },
            targetSets: 3,
            targetRepsText: '10-12',
          },
          {
            id: 't3',
            exercise: { id: 'goblet-squat', name: '高脚杯深蹲', primaryMuscles: ['腿'], secondaryMuscles: ['核心'] },
            targetSets: 3,
            targetRepsText: '10',
          },
        ],
        createdAt: base,
        updatedAt: base,
      },
      {
        id: 'official-cut-cardio',
        title: '官方推荐：稳态有氧（30min）',
        type: 'cardio',
        exercises: [],
        createdAt: base,
        updatedAt: base,
      },
    ];
  }, []);

  return (
    <div className="grid grid-cols-1 gap-4">
      <Card className="bg-white/70">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <Title level="h4" className="!m-0">
              今日训练与饮食
            </Title>
            <Text className="text-slate-500">{date === todayStr() ? '今天' : date} · 先记录，再优化</Text>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button theme="default" variant="outline" onClick={() => setWaterOpen(true)}>
              记饮水
            </Button>
            <Button theme="primary" onClick={() => setFoodOpen(true)} icon={<AddIcon />}>
              记饮食
            </Button>
          </div>
        </div>

        <Divider />

        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <div className="rounded-2xl bg-brand-50 p-3">
            <div className="text-sm text-slate-500">热量</div>
            <Statistic value={Math.round(totals.calories)} unit="kcal" />
          </div>
          <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-100">
            <div className="text-sm text-slate-500">蛋白质</div>
            <Statistic value={Math.round(totals.protein)} unit="g" />
          </div>
          <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-100">
            <div className="text-sm text-slate-500">碳水</div>
            <Statistic value={Math.round(totals.carbs)} unit="g" />
          </div>
          <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-100">
            <div className="text-sm text-slate-500">脂肪</div>
            <Statistic value={Math.round(totals.fat)} unit="g" />
          </div>
          <div className="rounded-2xl bg-accent-50 p-3">
            <div className="text-sm text-slate-500">饮水</div>
            <Statistic value={Math.round(waterMl)} unit="ml" />
          </div>
        </div>
      </Card>

      <Card className="bg-white/70">
        <div className="flex items-center justify-between">
          <Title level="h4" className="!m-0">
            今日饮食记录
          </Title>
          <Tag theme="default" variant="outline" className="!border-slate-200 !text-slate-700">
            共 {dayFood.length} 条
          </Tag>
        </div>
        <Divider />

        {dayFood.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white/70 p-4 text-sm text-slate-600">
            还没有饮食记录。建议先从“早餐 + 午餐 + 晚餐”三条开始，坚持一周就能看到趋势。
          </div>
        ) : (
          <div className="space-y-4">
            {(['breakfast', 'lunch', 'dinner', 'snack'] as const).map((m) => {
              const list = groupedFood.get(m) ?? [];
              if (list.length === 0) return null;
              return (
                <div key={m} className="rounded-2xl bg-white/60 p-4 ring-1 ring-slate-100">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="font-semibold">{mealLabel(m)}</div>
                    <Tag theme="primary" variant="light" className="!border-0 !bg-brand-50 !text-brand-700">
                      {list.length} 条
                    </Tag>
                  </div>
                  <div className="space-y-2">
                    {list.map((x) => (
                      <div key={x.id} className="flex items-start justify-between gap-3 rounded-xl bg-white p-3 ring-1 ring-slate-100">
                        <div className="min-w-0">
                          <div className="truncate font-medium text-slate-900">{x.name}</div>
                          <div className="mt-1 text-sm text-slate-500">
                            {Math.round(x.macro.calories)} kcal · P {Math.round(x.macro.protein)}g · C {Math.round(x.macro.carbs)}g · F {Math.round(x.macro.fat)}g
                          </div>
                        </div>
                        <Popconfirm content="确定删除这条记录？" onConfirm={() => onRemoveFood(x.id)}>
                          <Button theme="danger" variant="outline" icon={<DeleteIcon />}>
                            删除
                          </Button>
                        </Popconfirm>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <Card className="bg-white/70 md:col-span-7">
          <Title level="h4" className="!m-0">
            官方推荐计划
          </Title>
          <Text className="text-slate-500">适合忙碌人群的可执行模板：强度刚好、动作清晰</Text>
          <Divider />

          <div className="space-y-3">
            {officialPlans.map((t) => (
              <div key={t.id} className="flex flex-col gap-2 rounded-2xl border border-slate-100 bg-white/70 p-4 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0">
                  <div className="truncate text-base font-semibold text-slate-900">{t.title}</div>
                  <div className="mt-1 text-sm text-slate-500">类型：{t.type === 'strength' ? '力量' : t.type === 'cardio' ? '有氧' : 'HIIT'}</div>
                </div>
                <Button theme="primary" onClick={() => onStartTemplate(t)}>
                  启动
                </Button>
              </div>
            ))}
          </div>
        </Card>

        <Card className="bg-white/70 md:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <Title level="h4" className="!m-0">
                我的模板
              </Title>
              <Text className="text-slate-500">每天健身可直接启动模板</Text>
            </div>
            <Button theme="primary" variant="outline" icon={<PlusIcon />} onClick={() => setTplOpen(true)}>
              创建
            </Button>
          </div>
          <Divider />

          {templates.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white/70 p-4">
              <div className="text-sm text-slate-600">你还没有模板：可以现在创建，也可以在「历史」里复制已有训练为模板。</div>
            </div>
          ) : (
            <div className="space-y-3">
              {templates.slice(0, 6).map((t) => (
                <div key={t.id} className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white/70 p-4">
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{t.title}</div>
                    <div className="mt-1 text-sm text-slate-500">动作数：{t.exercises.length}</div>
                  </div>
                  <Button theme="primary" variant="outline" onClick={() => onStartTemplate(t)}>
                    启动
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="bg-white/70">
        <div className="flex items-center justify-between">
          <div>
            <Title level="h4" className="!m-0">
              AI 快问快答
            </Title>
            <Text className="text-slate-500">训练、饮食、动作选择都可以问（需要你配置接口）</Text>
          </div>
          <Button theme="default" variant="outline" onClick={() => setAskOpen(true)} icon={<ChatIcon />}>
            打开
          </Button>
        </div>
      </Card>

      <FoodQuickDrawer open={foodOpen} date={date} onClose={() => setFoodOpen(false)} onSave={onAddFood} />
      <WaterQuickDrawer open={waterOpen} date={date} onClose={() => setWaterOpen(false)} onSave={onAddWater} />
      <AiAskDrawer open={askOpen} endpoint={aiEndpoint} apiKey={aiKey} onClose={() => setAskOpen(false)} />
      <TemplateBuilderDrawer open={tplOpen} onClose={() => setTplOpen(false)} onSave={onCreateTemplate} />
    </div>
  );
}

import { Button, Card, Divider, Drawer, InputNumber, Popconfirm, Select, Space, Tag, Textarea, Typography } from 'tdesign-react';
import { DeleteIcon, PlusIcon } from 'tdesign-icons-react';
import { useMemo, useState } from 'react';
import { useIsMobile } from '../app/useIsMobile';
import { WeightUnit, WorkoutSession, WorkoutTemplate } from '../app/types';
import { textValue, toOptionalNumber } from '../app/inputValue';
import { nowIso } from '../app/date';
import { BODY_MAP, EXERCISES } from '../data/exercises';


const { Title, Text } = Typography;

function makeId() {
  return crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
}

const unitOptions = [
  { label: 'kg', value: 'kg' },
  { label: 'lb', value: 'lb' },
];

export function WorkoutEditorDrawer(props: {
  open: boolean;
  session: WorkoutSession | null;
  defaultUnit: WeightUnit;
  onClose: () => void;
  onChange: (next: WorkoutSession) => void;
  onSave: () => void;
  onCopyToTemplate: (t: WorkoutTemplate) => void;
  onRemoveSession?: () => void;
}) {
  const { open, session, defaultUnit, onClose, onChange, onSave, onCopyToTemplate, onRemoveSession } = props;
  const isMobile = useIsMobile();


  const [pickOpen, setPickOpen] = useState(false);
  const [cat, setCat] = useState('胸');
  const [sub, setSub] = useState('上胸');
  const [kw, setKw] = useState('');

  const subOptions = useMemo(() => {
    const found = BODY_MAP.find((x) => x.value === cat);
    return (found?.subs ?? []).map((s) => ({ label: s, value: s }));
  }, [cat]);

  const candidates = useMemo(() => {
    const k = kw.trim();
    return EXERCISES.filter((x) => x.category === cat)
      .filter((x) => (sub ? x.subCategory === sub : true))
      .filter((x) => (k ? x.name.includes(k) : true));
  }, [cat, sub, kw]);

  function addExercise(exId: string) {
    if (!session) return;
    const item = EXERCISES.find((x) => x.id === exId);
    if (!item) return;

    const next: WorkoutSession = {
      ...session,
      exercises: [
        ...session.exercises,
        {
          id: makeId(),
          exercise: {
            id: item.id,
            name: item.name,
            primaryMuscles: item.primaryMuscles,
            secondaryMuscles: item.secondaryMuscles,
          },
          sets: [
            {
              id: makeId(),
              reps: 10,
              weight: 0,
              unit: defaultUnit,
              kind: 'work',
            },
          ],
        },
      ],
      updatedAt: nowIso(),
    };
    onChange(next);
    setPickOpen(false);
  }

  function addSet(exIdx: number) {
    if (!session) return;
    const next = { ...session };
    next.exercises[exIdx] = {
      ...next.exercises[exIdx],
      sets: [
        ...next.exercises[exIdx].sets,
        {
          id: makeId(),
          reps: 10,
          weight: 0,
          unit: defaultUnit,
          kind: 'work',
        },
      ],
    };
    next.updatedAt = nowIso();
    onChange(next);
  }

  function removeExercise(exIdx: number) {
    if (!session) return;
    const next = { ...session, exercises: session.exercises.filter((_, i) => i !== exIdx), updatedAt: nowIso() };
    onChange(next);
  }

  function copyTemplate() {
    if (!session) return;
    const t: WorkoutTemplate = {
      id: makeId(),
      title: `模板：${session.title}`,
      type: session.type,
      exercises: session.exercises.map((x) => ({
        id: makeId(),
        exercise: x.exercise,
        targetSets: Math.max(1, x.sets.length),
        targetRepsText: x.sets.length > 0 ? `${x.sets[0].reps}` : '8-12',
      })),
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    onCopyToTemplate(t);
  }

  return (
    <Drawer
      visible={open}
      placement={isMobile ? 'bottom' : 'right'}
      size={isMobile ? '92%' : '760px'}
      header={session ? `编辑训练：${session.date}` : '编辑训练'}
      onClose={onClose}
      footer={
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2">
            {onRemoveSession && (
              <Popconfirm content="确定删除这条训练记录？" onConfirm={onRemoveSession}>
                <Button theme="danger" variant="outline" icon={<DeleteIcon />}>
                  删除
                </Button>
              </Popconfirm>
            )}
          </div>
          <Space>
            <Button theme="default" variant="outline" onClick={copyTemplate}>
              复制为模板
            </Button>
            <Button theme="primary" onClick={onSave}>
              保存
            </Button>
          </Space>
        </div>
      }
    >
      {!session ? null : (
        <div className="space-y-4">
          <Card className="bg-white/70">
            <Title level="h5" className="!m-0">
              基本信息
            </Title>
            <Divider />

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <div className="mb-2 text-sm font-medium text-slate-700">标题</div>
                <Textarea value={session.title} onChange={(v, ctx) => onChange({ ...session, title: textValue(v, ctx) })} />
              </div>
              <div>
                <div className="mb-2 text-sm font-medium text-slate-700">类型</div>
                <Select
                  value={session.type}
                  onChange={(v) => onChange({ ...session, type: v as any })}
                  options={[
                    { label: '力量', value: 'strength' },
                    { label: '有氧', value: 'cardio' },
                    { label: 'HIIT', value: 'hiit' },
                  ]}
                />
                <div className="mt-3">
                  <div className="mb-2 text-sm font-medium text-slate-700">时长（分钟，可选）</div>
                  <InputNumber
                    value={session.durationMin}
                    onChange={(v) => onChange({ ...session, durationMin: toOptionalNumber(v) })}
                    min={0}
                  />
                </div>
              </div>
            </div>
          </Card>

          <Card className="bg-white/70">
            <div className="flex items-center justify-between">
              <div>
                <Title level="h5" className="!m-0">
                  动作与组
                </Title>
                <Text className="text-slate-500">从动作库选择加入训练，支持热身/正式组</Text>
              </div>
              <Button theme="primary" variant="outline" icon={<PlusIcon />} onClick={() => setPickOpen(true)}>
                选择动作
              </Button>
            </div>

            <Divider />

            {session.exercises.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-white/70 p-4 text-sm text-slate-600">
                还没有动作。点击“选择动作”从动作库加入。
              </div>
            ) : (
              <div className="space-y-3">
                {session.exercises.map((ex, exIdx) => (
                  <div key={ex.id} className="rounded-2xl border border-slate-100 bg-white/70 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-semibold text-slate-900">{exIdx + 1}. {ex.exercise.name}</div>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {ex.exercise.primaryMuscles.map((m) => (
                            <Tag key={m} theme="primary" variant="light" className="!border-0 !bg-brand-50 !text-brand-700">
                              主：{m}
                            </Tag>
                          ))}
                          {ex.exercise.secondaryMuscles.slice(0, 3).map((m) => (
                            <Tag key={m} theme="default" variant="outline" className="!border-slate-200 !text-slate-700">
                              辅：{m}
                            </Tag>
                          ))}
                        </div>
                      </div>
                      <Space>
                        <Button theme="default" variant="outline" onClick={() => addSet(exIdx)}>
                          加一组
                        </Button>
                        <Button theme="danger" variant="outline" onClick={() => removeExercise(exIdx)}>
                          移除
                        </Button>
                      </Space>
                    </div>

                    <div className="mt-3 space-y-2">
                      {ex.sets.map((set, i) => (
                        <div key={set.id} className="grid grid-cols-1 gap-2 md:grid-cols-12 md:items-end">
                          <div className="md:col-span-2 text-sm text-slate-500">第 {i + 1} 组</div>
                          <div className="md:col-span-2">
                            <div className="mb-1 text-xs text-slate-500">组别</div>
                            <Select
                              value={set.kind}
                              onChange={(v) => {
                                const next = { ...session };
                                next.exercises[exIdx].sets[i] = { ...set, kind: v as any };
                                onChange(next);
                              }}
                              options={[
                                { label: '热身', value: 'warmup' },
                                { label: '正式', value: 'work' },
                              ]}
                            />
                          </div>
                          <div className="md:col-span-3">
                            <div className="mb-1 text-xs text-slate-500">次数</div>
                            <InputNumber
                              value={set.reps}
                              onChange={(v) => {
                                const n = toOptionalNumber(v) ?? 0;
                                const next = { ...session };
                                next.exercises[exIdx].sets[i] = { ...set, reps: Math.max(0, Math.floor(n)) };
                                onChange(next);
                              }}
                              min={0}
                            />
                          </div>
                          <div className="md:col-span-3">
                            <div className="mb-1 text-xs text-slate-500">重量</div>
                            <InputNumber
                              value={set.weight}
                              onChange={(v) => {
                                const n = toOptionalNumber(v) ?? 0;
                                const next = { ...session };
                                next.exercises[exIdx].sets[i] = { ...set, weight: Math.max(0, n) };
                                onChange(next);
                              }}
                              min={0}
                            />
                          </div>
                          <div className="md:col-span-2">
                            <div className="mb-1 text-xs text-slate-500">单位</div>
                            <Select
                              value={set.unit}
                              onChange={(v) => {
                                const next = { ...session };
                                next.exercises[exIdx].sets[i] = { ...set, unit: v as any };
                                onChange(next);
                              }}
                              options={unitOptions}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="bg-white/70">
            <Title level="h5" className="!m-0">
              心得与备注
            </Title>
            <Divider />
            <Textarea value={session.notes ?? ''} onChange={(v, ctx) => onChange({ ...session, notes: textValue(v, ctx) })} />
            <div className="mt-2 text-sm text-slate-500">建议记录：当天状态、睡眠、RPE、下次加重量/减重量依据。</div>
          </Card>

          <Drawer visible={pickOpen} placement={isMobile ? 'bottom' : 'right'} size={isMobile ? '92%' : '720px'} header="选择动作" onClose={() => setPickOpen(false)}>
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                <div className="md:col-span-4">
                  <div className="mb-2 text-sm font-medium text-slate-700">部位</div>
                  <Select
                    value={cat}
                    onChange={(v) => {
                      const next = String(v);
                      setCat(next);
                      const found = BODY_MAP.find((x) => x.value === next);
                      setSub(found?.subs[0] ?? '');
                    }}
                    options={BODY_MAP.map((x) => ({ label: x.label, value: x.value }))}
                  />
                </div>
                <div className="md:col-span-4">
                  <div className="mb-2 text-sm font-medium text-slate-700">细分</div>
                  <Select value={sub} onChange={(v) => setSub(String(v))} options={subOptions} />
                </div>
                <div className="md:col-span-4">
                  <div className="mb-2 text-sm font-medium text-slate-700">关键词</div>
                  <Textarea value={kw} onChange={(v, ctx) => setKw(textValue(v, ctx))} />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {candidates.map((x) => (
                  <button key={x.id} type="button" className="w-full text-left" onClick={() => addExercise(x.id)}>
                    <Card className="bg-white/70 transition hover:bg-white">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-semibold text-slate-900">{x.name}</div>
                          <div className="mt-1 text-sm text-slate-500">
                            {x.category} · {x.subCategory}
                          </div>
                        </div>
                        <div className="text-sm text-slate-500">加入</div>
                      </div>
                    </Card>
                  </button>
                ))}
              </div>

              {candidates.length === 0 && (
                <Card className="bg-white/70">
                  <Title level="h5" className="!m-0">
                    没找到匹配动作
                  </Title>
                  <Text className="text-slate-500">换个部位或清空关键词试试。</Text>
                </Card>
              )}
            </div>
          </Drawer>
        </div>
      )}
    </Drawer>
  );
}

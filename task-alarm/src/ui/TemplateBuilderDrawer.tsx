import { Button, Card, Divider, Drawer, InputNumber, Select, Tag, Textarea, Typography } from 'tdesign-react';
import { DeleteIcon, PlusIcon } from 'tdesign-icons-react';
import { useMemo, useState } from 'react';
import { useIsMobile } from '../app/useIsMobile';
import { WorkoutTemplate } from '../app/types';
import { textValue, toOptionalNumber } from '../app/inputValue';
import { nowIso } from '../app/date';
import { BODY_MAP, EXERCISES } from '../data/exercises';

const { Title, Text } = Typography;

function makeId() {
  return crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
}

export function TemplateBuilderDrawer(props: {
  open: boolean;
  onClose: () => void;
  onSave: (t: WorkoutTemplate) => void;
}) {
  const { open, onClose, onSave } = props;
  const isMobile = useIsMobile();

  const [title, setTitle] = useState('');
  const [type, setType] = useState<'strength' | 'cardio' | 'hiit'>('strength');

  const [pickOpen, setPickOpen] = useState(false);
  const [cat, setCat] = useState('胸');
  const [sub, setSub] = useState('上胸');
  const [kw, setKw] = useState('');

  const [items, setItems] = useState<WorkoutTemplate['exercises']>([]);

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

  function reset() {
    setTitle('');
    setType('strength');
    setItems([]);
    setCat('胸');
    setSub('上胸');
    setKw('');
  }

  function addExercise(exId: string) {
    const ex = EXERCISES.find((x) => x.id === exId);
    if (!ex) return;

    setItems((prev) => [
      ...prev,
      {
        id: makeId(),
        exercise: {
          id: ex.id,
          name: ex.name,
          primaryMuscles: ex.primaryMuscles,
          secondaryMuscles: ex.secondaryMuscles,
        },
        targetSets: 3,
        targetRepsText: '8-12',
      },
    ]);
    setPickOpen(false);
  }

  function save() {
    const t = title.trim();
    if (!t) return;

    const now = nowIso();
    onSave({
      id: makeId(),
      title: t,
      type,
      exercises: items,
      createdAt: now,
      updatedAt: now,
    });

    reset();
    onClose();
  }

  return (
    <Drawer
      visible={open}
      placement={isMobile ? 'bottom' : 'right'}
      size={isMobile ? '92%' : '760px'}
      header="创建训练模板"
      onClose={() => {
        reset();
        onClose();
      }}
      footer={
        <div className="flex items-center justify-between">
          <Button theme="default" variant="outline" onClick={onClose}>
            取消
          </Button>
          <Button theme="primary" onClick={save} disabled={!title.trim()}>
            保存模板
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Card className="bg-white/70">
          <Title level="h5" className="!m-0">
            模板信息
          </Title>
          <Divider />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <div className="mb-2 text-sm font-medium text-slate-700">模板名称</div>
              <Textarea value={title} onChange={(v, ctx) => setTitle(textValue(v, ctx))} />
              <div className="mt-1 text-sm text-slate-500">建议：训练日 + 目标，例如：推（胸肩三）45 分钟</div>
            </div>
            <div>
              <div className="mb-2 text-sm font-medium text-slate-700">类型</div>
              <Select
                value={type}
                onChange={(v) => setType(v as any)}
                options={[
                  { label: '力量', value: 'strength' },
                  { label: '有氧', value: 'cardio' },
                  { label: 'HIIT', value: 'hiit' },
                ]}
              />
            </div>
          </div>
        </Card>

        <Card className="bg-white/70">
          <div className="flex items-start justify-between gap-3">
            <div>
              <Title level="h5" className="!m-0">
                动作清单
              </Title>
              <Text className="text-slate-500">从动作库选择加入，并设置目标组数与次数范围</Text>
            </div>
            <Button theme="primary" variant="outline" icon={<PlusIcon />} onClick={() => setPickOpen(true)}>
              添加动作
            </Button>
          </div>

          <Divider />

          {items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white/70 p-4 text-sm text-slate-600">
              还没有动作。点击“添加动作”从动作库加入。
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((it, idx) => (
                <div key={it.id} className="rounded-2xl border border-slate-100 bg-white/70 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{idx + 1}. {it.exercise.name}</div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {it.exercise.primaryMuscles.map((m) => (
                          <Tag key={m} theme="primary" variant="light" className="!border-0 !bg-brand-50 !text-brand-700">
                            主：{m}
                          </Tag>
                        ))}
                      </div>
                    </div>
                    <Button
                      theme="danger"
                      variant="outline"
                      icon={<DeleteIcon />}
                      onClick={() => setItems((prev) => prev.filter((x) => x.id !== it.id))}
                    >
                      移除
                    </Button>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <div className="mb-2 text-sm font-medium text-slate-700">目标组数</div>
                      <InputNumber
                        value={it.targetSets}
                        onChange={(v) => {
                          const n = toOptionalNumber(v);
                          setItems((prev) =>
                            prev.map((x) => (x.id === it.id ? { ...x, targetSets: Math.max(1, Math.floor(n ?? 1)) } : x)),
                          );
                        }}
                        min={1}
                      />
                    </div>
                    <div>
                      <div className="mb-2 text-sm font-medium text-slate-700">目标次数范围</div>
                      <Textarea
                        value={it.targetRepsText}
                        onChange={(v, ctx) => {
                          const nextText = textValue(v, ctx);
                          setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, targetRepsText: nextText } : x)));
                        }}
                      />
                      <div className="mt-1 text-sm text-slate-500">例如：6-8 / 8-10 / 10-12</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Drawer
          visible={pickOpen}
          placement={isMobile ? 'bottom' : 'right'}
          size={isMobile ? '92%' : '720px'}
          header="选择动作"
          onClose={() => setPickOpen(false)}
        >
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

        <div className="rounded-2xl bg-accent-50 p-4 text-sm text-slate-700">
          <div className="font-semibold text-accent-700">建议</div>
          <div className="mt-1">模板只记录结构（动作与目标）。真正的重量与完成情况请在「历史」里记录。</div>
        </div>
      </div>
    </Drawer>
  );
}

import { Card, Divider, Drawer, Input, Select, Tag, Typography } from 'tdesign-react';
import { useMemo, useState } from 'react';
import { useIsMobile } from '../app/useIsMobile';
import { textValue } from '../app/inputValue';
import { BODY_MAP, EXERCISES, ExerciseItem } from '../data/exercises';


const { Title, Text } = Typography;

export function MovementsPage() {
  const isMobile = useIsMobile();
  const [cat, setCat] = useState('胸');
  const [sub, setSub] = useState('上胸');
  const [kw, setKw] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<ExerciseItem | null>(null);


  const subOptions = useMemo(() => {
    const found = BODY_MAP.find((x) => x.value === cat);
    return (found?.subs ?? []).map((s) => ({ label: s, value: s }));
  }, [cat]);

  const list = useMemo(() => {
    const k = kw.trim();
    return EXERCISES.filter((x) => x.category === cat)
      .filter((x) => (sub ? x.subCategory === sub : true))
      .filter((x) => (k ? x.name.includes(k) : true));
  }, [cat, sub, kw]);

  function openDetail(x: ExerciseItem) {
    setActive(x);
    setOpen(true);
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <Card className="bg-white/70">
        <Title level="h4" className="!m-0">
          动作库
        </Title>
        <Text className="text-slate-500">按部位快速筛选，点开查看动作讲解与要点</Text>
        <Divider />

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
            <div className="mb-2 text-sm font-medium text-slate-700">搜索</div>
            <Input value={kw} onChange={(v, ctx) => setKw(textValue(v, ctx))} />
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-3">
        {list.map((x) => (
          <button key={x.id} type="button" className="w-full text-left" onClick={() => openDetail(x)}>
            <Card className="bg-white/70 transition hover:bg-white">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-lg font-semibold text-slate-900">{x.name}</div>
                  <div className="mt-1 text-sm text-slate-500">
                    {x.category} · {x.subCategory}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {x.primaryMuscles.map((m) => (
                      <Tag key={m} theme="primary" variant="light" className="!border-0 !bg-brand-50 !text-brand-700">
                        主：{m}
                      </Tag>
                    ))}
                    {x.secondaryMuscles.slice(0, 3).map((m) => (
                      <Tag key={m} theme="default" variant="outline" className="!border-slate-200 !text-slate-700">
                        辅：{m}
                      </Tag>
                    ))}
                  </div>
                </div>
                <div className="text-sm text-slate-500">查看详情</div>
              </div>
            </Card>
          </button>
        ))}

        {list.length === 0 && (
          <Card className="bg-white/70">
            <Title level="h5" className="!m-0">
              暂无匹配动作
            </Title>
            <Text className="text-slate-500">可以切换部位或清空搜索关键词。</Text>
          </Card>
        )}
      </div>

      <Drawer visible={open} placement={isMobile ? 'bottom' : 'right'} size={isMobile ? '90%' : '560px'} header={active?.name ?? '动作详情'} onClose={() => setOpen(false)}>

        {active && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-100">
              <div className="text-sm text-slate-500">分类</div>
              <div className="mt-1 font-semibold">{active.category} · {active.subCategory}</div>
            </div>

            <Card className="bg-white/70">
              <Title level="h5" className="!m-0">
                动作要领
              </Title>
              <Divider />
              <ul className="list-disc space-y-2 pl-5 text-slate-700">
                {active.howTo.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </Card>

            <Card className="bg-white/70">
              <Title level="h5" className="!m-0">
                训练提示
              </Title>
              <Divider />
              <ul className="list-disc space-y-2 pl-5 text-slate-700">
                {active.tips.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </Card>

            <Card className="bg-white/70">
              <Title level="h5" className="!m-0">
                常见错误
              </Title>
              <Divider />
              <ul className="list-disc space-y-2 pl-5 text-slate-700">
                {active.commonMistakes.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </Card>
          </div>
        )}
      </Drawer>
    </div>
  );
}

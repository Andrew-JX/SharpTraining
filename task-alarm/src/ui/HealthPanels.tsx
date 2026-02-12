import { Button, Card, Divider, Tag, Typography } from 'tdesign-react';
import { useMemo, useState } from 'react';
import { BodyMetric, PeriodRecord } from '../app/types';
import { BodyMetricDrawer } from './BodyMetricDrawer';
import { PeriodDrawer } from './PeriodDrawer';

const { Title, Text } = Typography;

function phaseLabel(p: PeriodRecord['phase']) {
  if (p === 'period') return '经期';
  if (p === 'ovulation') return '排卵期';
  if (p === 'pms') return 'PMS';
  if (p === 'follicular') return '卵泡期';
  return '黄体期';
}

export function HealthPanels(props: {
  body: BodyMetric[];
  period: PeriodRecord[];
  onAddBody: (m: BodyMetric) => void;
  onAddPeriod: (r: PeriodRecord) => void;
}) {
  const { body, period, onAddBody, onAddPeriod } = props;

  const [bodyOpen, setBodyOpen] = useState(false);
  const [periodOpen, setPeriodOpen] = useState(false);

  const recentBody = useMemo(() => {
    return [...body]
      .sort((a, b) => (a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date)))
      .slice(0, 5);
  }, [body]);

  const recentPeriod = useMemo(() => {
    return [...period]
      .sort((a, b) => (a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date)))
      .slice(0, 5);
  }, [period]);

  return (
    <>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <Card className="bg-white/70 md:col-span-7">
          <div className="flex items-start justify-between gap-3">
            <div>
              <Title level="h4" className="!m-0">
                身体数据
              </Title>
              <Text className="text-slate-500">体重/体脂/备注，用于观察长期趋势</Text>
            </div>
            <Button theme="primary" variant="outline" onClick={() => setBodyOpen(true)}>
              记录
            </Button>
          </div>
          <Divider />

          {recentBody.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white/70 p-4 text-sm text-slate-600">
              还没有身体数据。建议从“体重”开始，坚持每周记录 3-4 次即可。
            </div>
          ) : (
            <div className="space-y-2">
              {recentBody.map((m) => (
                <div key={m.id} className="flex items-center justify-between rounded-xl bg-white p-3 ring-1 ring-slate-100">
                  <div>
                    <div className="font-medium text-slate-900">{m.date}</div>
                    <div className="mt-1 text-sm text-slate-500">
                      {m.weightKg !== undefined ? `体重 ${m.weightKg}kg` : '体重—'} · {m.bodyFatPct !== undefined ? `体脂 ${m.bodyFatPct}%` : '体脂—'}
                    </div>
                  </div>
                  {m.notes && (
                    <Tag theme="default" variant="outline" className="!border-slate-200 !text-slate-700">
                      有备注
                    </Tag>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="bg-white/70 md:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <Title level="h4" className="!m-0">
                经期记录
              </Title>
              <Text className="text-slate-500">可选记录，用于理解恢复与训练表现</Text>
            </div>
            <Button theme="primary" variant="outline" onClick={() => setPeriodOpen(true)}>
              记录
            </Button>
          </div>
          <Divider />

          {recentPeriod.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white/70 p-4 text-sm text-slate-600">
              这里是可选功能：如果你不需要，完全可以忽略。
            </div>
          ) : (
            <div className="space-y-2">
              {recentPeriod.map((r) => (
                <div key={r.id} className="rounded-xl bg-white p-3 ring-1 ring-slate-100">
                  <div className="flex items-center justify-between">
                    <div className="font-medium text-slate-900">{r.date}</div>
                    <Tag theme="primary" variant="light" className="!border-0 !bg-accent-50 !text-accent-700">
                      {phaseLabel(r.phase)}
                    </Tag>
                  </div>
                  {r.symptoms.length > 0 && <div className="mt-1 text-sm text-slate-500">症状：{r.symptoms.join('、')}</div>}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <BodyMetricDrawer open={bodyOpen} onClose={() => setBodyOpen(false)} onSave={onAddBody} />
      <PeriodDrawer open={periodOpen} onClose={() => setPeriodOpen(false)} onSave={onAddPeriod} />
    </>
  );
}

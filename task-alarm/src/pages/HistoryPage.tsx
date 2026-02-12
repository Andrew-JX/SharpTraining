import { Button, Card, DatePicker, Divider, Tag, Typography } from 'tdesign-react';
import { EditIcon, PlusIcon } from 'tdesign-icons-react';
import { useMemo, useState } from 'react';
import dayjs from 'dayjs';
import { WorkoutSession, WorkoutTemplate, WeightUnit } from '../app/types';
import { formatDayLabel, monthDays, nowIso, todayStr } from '../app/date';
import { MessagePlugin } from 'tdesign-react';
import { WorkoutEditorDrawer } from '../ui/WorkoutEditorDrawer';

const { Title, Text } = Typography;

function makeId() {
  return crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
}

function emptySession(date: string, type: 'strength' | 'cardio' | 'hiit'): WorkoutSession {
  const now = nowIso();
  return {
    id: makeId(),
    date,
    type,
    title: type === 'strength' ? '力量训练' : type === 'cardio' ? '有氧训练' : 'HIIT',
    durationMin: type === 'strength' ? undefined : 30,
    exercises: [],
    notes: '',
    createdAt: now,
    updatedAt: now,
  };
}

export function HistoryPage(props: {
  sessions: WorkoutSession[];
  templates: WorkoutTemplate[];
  onUpsertSession: (s: WorkoutSession) => void;
  onRemoveSession: (id: string) => void;
  onUpsertTemplate: (t: WorkoutTemplate) => void;
  defaultUnit?: WeightUnit;
}) {
  const { sessions, onUpsertSession, onRemoveSession, onUpsertTemplate, defaultUnit = 'kg' } = props;

  const [focusDate, setFocusDate] = useState(todayStr());
  const [month, setMonth] = useState(todayStr());

  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState<WorkoutSession | null>(null);

  const days = useMemo(() => monthDays(month), [month]);
  const byDay = useMemo(() => {
    const m = new Map<string, WorkoutSession[]>();
    sessions.forEach((s) => {
      const cur = m.get(s.date) ?? [];
      cur.push(s);
      m.set(s.date, cur);
    });
    return m;
  }, [sessions]);

  const daySessions = useMemo(() => byDay.get(focusDate) ?? [], [byDay, focusDate]);

  function openNew(type: 'strength' | 'cardio' | 'hiit') {
    setEditing(emptySession(focusDate, type));
    setEditOpen(true);
  }

  function openEdit(s: WorkoutSession) {
    setEditing({ ...s });
    setEditOpen(true);
  }

  function save() {
    if (!editing) return;
    const title = editing.title.trim();
    if (!title) {
      MessagePlugin.warning('请填写训练标题');
      return;
    }
    onUpsertSession({ ...editing, title, updatedAt: nowIso() });
    setEditOpen(false);
    MessagePlugin.success('已保存');
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <Card className="bg-white/70">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <Title level="h4" className="!m-0">
              历史记录
            </Title>
            <Text className="text-slate-500">用日历回看训练：可编辑、可复制为模板</Text>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              theme="default"
              variant="outline"
              onClick={() => {
                const t = todayStr();
                setFocusDate(t);
                setMonth(t);
              }}
            >
              回到今天
            </Button>
            <DatePicker
              value={focusDate}
              onChange={(v) => {
                const d = String(v);
                setFocusDate(d);
                setMonth(d);
              }}
            />
          </div>
        </div>

        <Divider />

        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Button theme="primary" variant="outline" onClick={() => openNew('strength')} icon={<PlusIcon />}>
            新建力量
          </Button>
          <Button theme="default" variant="outline" onClick={() => openNew('cardio')}>
            新建有氧
          </Button>
          <Button theme="default" variant="outline" onClick={() => openNew('hiit')}>
            新建 HIIT
          </Button>
          <Tag theme="primary" variant="light" className="!border-0 !bg-brand-50 !text-brand-700">
            {formatDayLabel(focusDate)}
          </Tag>
        </div>

        <div className="grid grid-cols-7 gap-2">
          {['一', '二', '三', '四', '五', '六', '日'].map((w) => (
            <div key={w} className="text-center text-xs text-slate-500">
              周{w}
            </div>
          ))}
          {(() => {
            const first = dayjs(days[0]);
            const offset = (first.day() + 6) % 7; // 周一=0
            return Array.from({ length: offset }, (_, i) => <div key={`pad-${i}`} />);
          })()}
          {days.map((d) => {
            const count = (byDay.get(d) ?? []).length;
            const active = d === focusDate;
            return (
              <button
                key={d}
                type="button"
                className={
                  'flex flex-col items-center justify-center rounded-xl px-1 py-2 text-sm transition ' +
                  (active
                    ? 'bg-brand-600 text-white'
                    : count > 0
                      ? 'bg-white text-slate-900 ring-1 ring-slate-200 hover:bg-slate-50'
                      : 'bg-white/60 text-slate-600 ring-1 ring-slate-100 hover:bg-white')
                }
                onClick={() => setFocusDate(d)}
              >
                <div className="text-sm font-semibold">{dayjs(d).date()}</div>
                {count > 0 && <div className={active ? 'text-xs opacity-90' : 'text-xs text-accent-700'}>{count} 练</div>}
              </button>
            );
          })}
        </div>
      </Card>

      <Card className="bg-white/70">
        <div className="flex items-center justify-between">
          <Title level="h4" className="!m-0">
            {formatDayLabel(focusDate)}
          </Title>
          <Tag theme="default" variant="outline" className="!border-slate-200 !text-slate-700">
            共 {daySessions.length} 条训练
          </Tag>
        </div>
        <Divider />

        {daySessions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white/70 p-4 text-sm text-slate-600">
            这一天还没有训练记录。建议：先创建一个简短的“全身 45 分钟”，完成后再逐步精细化。
          </div>
        ) : (
          <div className="space-y-3">
            {daySessions.map((s) => (
              <button key={s.id} type="button" className="w-full text-left" onClick={() => openEdit(s)}>
                <Card className="bg-white/70 transition hover:bg-white">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate text-base font-semibold text-slate-900">{s.title}</div>
                      <div className="mt-1 text-sm text-slate-500">类型：{s.type === 'strength' ? '力量' : s.type === 'cardio' ? '有氧' : 'HIIT'} · 动作数：{s.exercises.length}</div>
                    </div>
                    <div className="text-slate-500">
                      <EditIcon />
                    </div>
                  </div>
                </Card>
              </button>
            ))}
          </div>
        )}
      </Card>

      <WorkoutEditorDrawer
        open={editOpen}
        session={editing}
        defaultUnit={defaultUnit}
        onClose={() => setEditOpen(false)}
        onChange={(next) => setEditing(next)}
        onSave={save}
        onCopyToTemplate={onUpsertTemplate}
        onRemoveSession={
          editing
            ? () => {
                onRemoveSession(editing.id);
                setEditOpen(false);
                MessagePlugin.success('已删除');
              }
            : undefined
        }
      />
    </div>
  );
}

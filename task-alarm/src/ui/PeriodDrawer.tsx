import { Button, Divider, Drawer, Select, Textarea, Typography } from 'tdesign-react';
import { useEffect, useState } from 'react';
import { useIsMobile } from '../app/useIsMobile';
import { PeriodRecord } from '../app/types';
import { textValue } from '../app/inputValue';

import { nowIso, todayStr } from '../app/date';
import { MessagePlugin } from 'tdesign-react';

const { Text } = Typography;

function parseSymptoms(text: string) {
  return text
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 10);
}

export function PeriodDrawer(props: {
  open: boolean;
  onClose: () => void;
  onSave: (r: PeriodRecord) => void;
}) {
  const { open, onClose, onSave } = props;
  const isMobile = useIsMobile();

  const [date, setDate] = useState(todayStr());

  const [phase, setPhase] = useState<PeriodRecord['phase']>('period');
  const [symptomsText, setSymptomsText] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    setDate(todayStr());
    setPhase('period');
    setSymptomsText('');
    setNotes('');
  }, [open]);

  function save() {
    if (!date.trim()) {
      MessagePlugin.warning('请填写日期');
      return;
    }

    onSave({
      id: crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
      date,
      phase,
      symptoms: parseSymptoms(symptomsText),
      notes: notes.trim() || undefined,
      createdAt: nowIso(),
    });

    MessagePlugin.success('已保存');
    onClose();
  }

  return (
    <Drawer
      visible={open}
      placement={isMobile ? 'bottom' : 'right'}
      size={isMobile ? '90%' : '560px'}
      header="经期记录"
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between">
          <Button theme="default" variant="outline" onClick={onClose}>
            取消
          </Button>
          <Button theme="primary" onClick={save}>
            保存
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div>
          <div className="mb-2 text-sm font-medium text-slate-700">日期（YYYY-MM-DD）</div>
          <Textarea value={date} onChange={(v, ctx) => setDate(textValue(v, ctx))} />
        </div>

        <div>
          <div className="mb-2 text-sm font-medium text-slate-700">阶段</div>
          <Select
            value={phase}
            onChange={(v) => setPhase(v as any)}
            options={[
              { label: '经期', value: 'period' },
              { label: '排卵期', value: 'ovulation' },
              { label: '经前期（PMS）', value: 'pms' },
              { label: '卵泡期', value: 'follicular' },
              { label: '黄体期', value: 'luteal' },
            ]}
          />
          <Text className="text-slate-500">用于观察训练表现/恢复与周期的相关性（可选记录）。</Text>
        </div>

        <Divider />

        <div>
          <div className="mb-2 text-sm font-medium text-slate-700">症状（英文逗号分隔，可选）</div>
          <Textarea value={symptomsText} onChange={(v, ctx) => setSymptomsText(textValue(v, ctx))} />
          <Text className="text-slate-500">例如：腹痛, 易疲劳, 睡眠差, 食欲增加</Text>
        </div>

        <div>
          <div className="mb-2 text-sm font-medium text-slate-700">备注（可选）</div>
          <Textarea value={notes} onChange={(v, ctx) => setNotes(textValue(v, ctx))} />
          <Text className="text-slate-500">例如：今天把强度下调 1 档，更注重动作控制。</Text>
        </div>
      </div>
    </Drawer>
  );
}

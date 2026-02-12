import { Button, Divider, Drawer, InputNumber, Select, Textarea, Typography } from 'tdesign-react';
import { useEffect, useState } from 'react';
import { useIsMobile } from '../app/useIsMobile';
import { BodyMetric } from '../app/types';
import { textValue, toOptionalNumber } from '../app/inputValue';

import { nowIso, todayStr } from '../app/date';
import { MessagePlugin } from 'tdesign-react';

const { Text } = Typography;

export function BodyMetricDrawer(props: {
  open: boolean;
  onClose: () => void;
  onSave: (m: BodyMetric) => void;
}) {
  const { open, onClose, onSave } = props;
  const isMobile = useIsMobile();

  const [date, setDate] = useState(todayStr());

  const [weight, setWeight] = useState<number | undefined>(undefined);
  const [bf, setBf] = useState<number | undefined>(undefined);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    setDate(todayStr());
    setNotes('');
  }, [open]);

  function save() {
    if (!date.trim()) return;

    if ((weight ?? 0) <= 0 && (bf ?? 0) <= 0 && !notes.trim()) {
      MessagePlugin.warning('至少填写一项：体重 / 体脂 / 备注');
      return;
    }

    onSave({
      id: crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
      date,
      weightKg: weight === undefined ? undefined : Number(weight),
      bodyFatPct: bf === undefined ? undefined : Number(bf),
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
      size={isMobile ? '90%' : '520px'}
      header="身体数据"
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
          <div className="mt-1 text-sm text-slate-500">建议固定在晨起空腹记录，更稳定。</div>
        </div>

        <Divider />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <div className="mb-2 text-sm font-medium text-slate-700">体重（kg）</div>
            <InputNumber value={weight} onChange={(v) => setWeight(toOptionalNumber(v))} min={0} step={0.1} />
          </div>
          <div>
            <div className="mb-2 text-sm font-medium text-slate-700">体脂（%）</div>
            <InputNumber value={bf} onChange={(v) => setBf(toOptionalNumber(v))} min={0} step={0.1} />
          </div>
        </div>

        <div>
          <div className="mb-2 text-sm font-medium text-slate-700">备注（可选）</div>
          <Textarea value={notes} onChange={(v, ctx) => setNotes(textValue(v, ctx))} />
          <Text className="text-slate-500">例如：昨晚睡眠差、盐分偏高、训练腿后侧酸痛。</Text>
        </div>
      </div>
    </Drawer>
  );
}

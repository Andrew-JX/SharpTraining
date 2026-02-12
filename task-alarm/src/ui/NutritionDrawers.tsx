import { Button, Divider, Drawer, InputNumber, Select, Textarea, Typography } from 'tdesign-react';
import { useState } from 'react';
import { useIsMobile } from '../app/useIsMobile';
import { FoodEntry, MealType, Macro, WaterEntry } from '../app/types';
import { textValue, toOptionalNumber } from '../app/inputValue';

import { nowIso } from '../app/date';
import { MessagePlugin } from 'tdesign-react';

const { Text } = Typography;

export function mealLabel(m: MealType) {
  if (m === 'breakfast') return '早餐';
  if (m === 'lunch') return '午餐';
  if (m === 'dinner') return '晚餐';
  return '加餐';
}

const mealOptions: Array<{ label: string; value: MealType }> = [
  { label: '早餐', value: 'breakfast' },
  { label: '午餐', value: 'lunch' },
  { label: '晚餐', value: 'dinner' },
  { label: '加餐', value: 'snack' },
];

export function FoodQuickDrawer(props: {
  open: boolean;
  date: string;
  onClose: () => void;
  onSave: (e: FoodEntry) => void;
}) {
  const { open, date, onClose, onSave } = props;
  const isMobile = useIsMobile();

  const [meal, setMeal] = useState<MealType>('breakfast');

  const [name, setName] = useState('');
  const [cal, setCal] = useState<number | undefined>(undefined);
  const [p, setP] = useState<number | undefined>(undefined);
  const [c, setC] = useState<number | undefined>(undefined);
  const [f, setF] = useState<number | undefined>(undefined);

  function reset() {
    setMeal('breakfast');
    setName('');
    setCal(undefined);
    setP(undefined);
    setC(undefined);
    setF(undefined);
  }

  function save() {
    const n = name.trim();
    if (!n) {
      MessagePlugin.warning('请填写食物/菜品名称');
      return;
    }

    const macro: Macro = {
      calories: Number(cal || 0),
      protein: Number(p || 0),
      carbs: Number(c || 0),
      fat: Number(f || 0),
    };

    onSave({
      id: crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
      date,
      meal,
      name: n,
      macro,
      createdAt: nowIso(),
    });

    MessagePlugin.success('已记录');
    reset();
    onClose();
  }

  return (
    <Drawer
      visible={open}
      placement={isMobile ? 'bottom' : 'right'}
      size={isMobile ? '90%' : '520px'}
      header="饮食快速记录"
      onClose={() => {
        reset();
        onClose();
      }}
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
          <div className="mb-2 text-sm font-medium text-slate-700">餐次</div>
          <Select value={meal} onChange={(v) => setMeal(v as MealType)} options={mealOptions} />
        </div>

        <div>
          <div className="mb-2 text-sm font-medium text-slate-700">食物/菜品</div>
          <Textarea value={name} onChange={(v, ctx) => setName(textValue(v, ctx))} />
          <div className="mt-1 text-sm text-slate-500">建议按“主食 + 蛋白 + 蔬果”写清楚，例如：鸡胸肉 + 米饭 + 西兰花</div>
        </div>

        <Divider />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <div className="mb-2 text-sm font-medium text-slate-700">热量（kcal）</div>
            <InputNumber value={cal} onChange={(v) => setCal(toOptionalNumber(v))} min={0} />
          </div>
          <div>
            <div className="mb-2 text-sm font-medium text-slate-700">蛋白质（g）</div>
            <InputNumber value={p} onChange={(v) => setP(toOptionalNumber(v))} min={0} />
          </div>
          <div>
            <div className="mb-2 text-sm font-medium text-slate-700">碳水（g）</div>
            <InputNumber value={c} onChange={(v) => setC(toOptionalNumber(v))} min={0} />
          </div>
          <div>
            <div className="mb-2 text-sm font-medium text-slate-700">脂肪（g）</div>
            <InputNumber value={f} onChange={(v) => setF(toOptionalNumber(v))} min={0} />
          </div>
        </div>

        <div className="rounded-2xl bg-brand-50 p-4 text-sm text-slate-700">
          <div className="font-semibold text-brand-700">小建议</div>
          <Text className="text-slate-600">先保证“记录”，再去追求精确；长期趋势比单日波动更重要。</Text>
        </div>
      </div>
    </Drawer>
  );
}

export function WaterQuickDrawer(props: {
  open: boolean;
  date: string;
  onClose: () => void;
  onSave: (e: WaterEntry) => void;
}) {
  const { open, date, onClose, onSave } = props;
  const isMobile = useIsMobile();
  const [ml, setMl] = useState<number | undefined>(300);


  function save() {
    const v = Number(ml || 0);
    if (v <= 0) {
      MessagePlugin.warning('请输入有效饮水量');
      return;
    }

    onSave({
      id: crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
      date,
      ml: v,
      createdAt: nowIso(),
    });

    MessagePlugin.success('已记录');
    onClose();
  }

  return (
    <Drawer
      visible={open}
      placement={isMobile ? 'bottom' : 'right'}
      size={isMobile ? '75%' : '420px'}
      header="饮水记录"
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
      <div>
        <div className="mb-2 text-sm font-medium text-slate-700">饮水量（ml）</div>
        <InputNumber value={ml} onChange={(v) => setMl(toOptionalNumber(v))} min={50} step={50} />
        <div className="mt-2 text-sm text-slate-500">建议每次至少 200ml；训练日可以更频繁。</div>
      </div>
    </Drawer>
  );
}

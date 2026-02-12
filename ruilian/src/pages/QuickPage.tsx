import type { ReactNode } from 'react';
import { Card, Typography } from 'tdesign-react';
import { ActivityIcon, AddIcon, CalendarIcon, HeartIcon, SettingIcon } from 'tdesign-icons-react';


const { Title, Text } = Typography;

function ActionCard(props: { icon: ReactNode; title: string; desc: string; onClick: () => void; tone: 'brand' | 'accent' | 'neutral' }) {
  const { icon, title, desc, onClick, tone } = props;

  const iconClass =
    tone === 'brand'
      ? 'bg-brand-600 text-white'
      : tone === 'accent'
        ? 'bg-accent-600 text-white'
        : 'bg-white text-slate-700 ring-1 ring-slate-200';

  return (
    <button type="button" className="w-full text-left" onClick={onClick}>
      <Card className="bg-white/70 transition hover:bg-white">
        <div className="flex items-center gap-3">
          <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconClass}`}>{icon}</div>
          <div>
            <div className="font-semibold">{title}</div>
            <div className="text-sm text-slate-500">{desc}</div>
          </div>
        </div>
      </Card>
    </button>
  );
}

export function QuickPage(props: {
  onGoDiet: () => void;
  onNewStrength: () => void;
  onNewCardio: () => void;
  onNewHiit: () => void;
  onBody: () => void;
  onPeriod: () => void;
}) {
  const { onGoDiet, onNewStrength, onNewCardio, onNewHiit, onBody, onPeriod } = props;

  return (
    <div className="grid grid-cols-1 gap-4">
      <Card className="bg-white/70">
        <Title level="h4" className="!m-0">
          快捷入口
        </Title>
        <Text className="text-slate-500">把最常用的记录动作放到一键直达</Text>
      </Card>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <ActionCard icon={<AddIcon />} title="饮食记录" desc="快速记早餐/午餐/晚餐/加餐与饮水" onClick={onGoDiet} tone="brand" />
        <ActionCard icon={<ActivityIcon />} title="新建力量训练" desc="从动作库选择动作，记录组数、重量与组别" onClick={onNewStrength} tone="accent" />
        <ActionCard icon={<CalendarIcon />} title="新建有氧" desc="记录时长与强度，形成可回看的训练日志" onClick={onNewCardio} tone="neutral" />
        <ActionCard icon={<SettingIcon />} title="新建 HIIT" desc="记录间歇结构、完成情况与感受" onClick={onNewHiit} tone="neutral" />
        <ActionCard icon={<AddIcon />} title="身体数据" desc="体重、体脂与备注（用于长期趋势）" onClick={onBody} tone="neutral" />
        <ActionCard icon={<HeartIcon />} title="经期记录" desc="阶段、症状与训练影响（可选）" onClick={onPeriod} tone="neutral" />
      </div>
    </div>
  );
}

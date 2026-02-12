import { ActivityIcon, AddCircleIcon, CalendarIcon, ListIcon, UserIcon } from 'tdesign-icons-react';
import { NavKey } from '../app/types';

function itemMeta(key: NavKey) {
  if (key === 'train') return { label: '训练', icon: <ActivityIcon /> };
  if (key === 'moves') return { label: '动作', icon: <ListIcon /> };
  if (key === 'quick') return { label: '新建', icon: <AddCircleIcon /> };
  if (key === 'history') return { label: '历史', icon: <CalendarIcon /> };
  return { label: '我的', icon: <UserIcon /> };
}

export function BottomNav(props: { value: NavKey; onChange: (v: NavKey) => void }) {
  const { value, onChange } = props;
  const items: NavKey[] = ['train', 'moves', 'quick', 'history', 'me'];

  return (
    <div className="fixed bottom-0 left-0 z-50 w-full border-t border-slate-200/70 bg-white/90 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-stretch gap-1 px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
        {items.map((k) => {
          const meta = itemMeta(k);
          const active = value === k;
          return (
            <button
              key={k}
              type="button"
              onClick={() => onChange(k)}
              className={
                'flex flex-1 flex-col items-center justify-center rounded-2xl px-1 py-2 transition ' +
                (active ? 'bg-brand-600 text-white' : 'text-slate-700 hover:bg-slate-100')
              }
            >
              <div className={active ? 'text-white' : 'text-slate-700'}>{meta.icon}</div>
              <div className={active ? 'mt-1 text-[11px] leading-none text-white' : 'mt-1 text-[11px] leading-none text-slate-600'}>{meta.label}</div>
            </button>
          );
        })}
      </nav>
    </div>
  );
}


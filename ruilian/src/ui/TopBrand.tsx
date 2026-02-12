import type { ReactNode } from 'react';
import { Badge, Typography } from 'tdesign-react';
import { LightingCircleIcon } from 'tdesign-icons-react';


const { Title, Text } = Typography;

export function TopBrand(props: { rightSlot?: ReactNode }) {
  const { rightSlot } = props;

  return (
    <div className="fixed left-0 top-0 z-50 w-full border-b border-slate-200/70 bg-white/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-brand-600 text-white shadow-soft">
              <LightingCircleIcon />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Title level="h4" className="!m-0">
                  锐练
                </Title>
                <Badge count="Beta" color="#7c3aed" />
              </div>
              <Text className="hidden max-w-full truncate text-slate-500 sm:block">训练 · 饮食 · 数据，一体化本地记录</Text>
            </div>
          </div>


        <div className="hidden md:block">{rightSlot}</div>
      </div>
    </div>
  );
}

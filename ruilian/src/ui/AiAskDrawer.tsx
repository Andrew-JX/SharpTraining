import { Button, Divider, Drawer, Textarea, Typography } from 'tdesign-react';
import { useState } from 'react';
import { useIsMobile } from '../app/useIsMobile';
import { textValue } from '../app/inputValue';


const { Text } = Typography;

export function AiAskDrawer(props: {
  open: boolean;
  endpoint: string;
  apiKey: string;
  onClose: () => void;
}) {
  const { open, endpoint, apiKey, onClose } = props;
  const isMobile = useIsMobile();
  const [q, setQ] = useState('');

  const [a, setA] = useState('');
  const [loading, setLoading] = useState(false);

  function ask() {
    const question = q.trim();
    if (!question) return;
    if (!endpoint) {
      setA('当前未配置接口：请到「我的」设置 AI Endpoint。');
      return;
    }

    setLoading(true);
    setA('');

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

    fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({ question }),
    })
      .then((r) => r.json())
      .then((data) => {
        const ans = (data?.answer ?? data?.text ?? '').toString().trim();
        setA(ans || '已收到响应，但未解析到 answer 字段。');
      })
      .catch((e) => {
        console.error(e);
        setA('请求失败：请检查接口地址、跨域与返回格式。');
      })
      .finally(() => setLoading(false));
  }

  return (
    <Drawer visible={open} placement={isMobile ? 'bottom' : 'right'} size={isMobile ? '90%' : '560px'} header="AI 快问快答" onClose={onClose}>

      <div className="space-y-3">
        <div>
          <div className="mb-2 text-sm font-medium text-slate-700">问题</div>
          <Textarea value={q} onChange={(v, ctx) => setQ(textValue(v, ctx))} />
          <div className="mt-1 text-sm text-slate-500">例如：我今天胸背腿都想练一点，时间 45 分钟，给我一个可执行计划。</div>
        </div>

        <Button theme="primary" onClick={ask} loading={loading} disabled={!q.trim()}>
          发送
        </Button>

        <Divider />

        <div>
          <div className="mb-2 text-sm font-medium text-slate-700">回答</div>
          <div className="whitespace-pre-wrap rounded-2xl bg-white p-4 ring-1 ring-slate-100">{a || '等待你的提问…'}</div>
          {!endpoint && (
            <div className="mt-2 text-sm text-slate-500">
              接口约定：POST JSON <span className="font-mono">{'{"question":"..."}'}</span>，返回 JSON <span className="font-mono">{'{"answer":"..."}'}</span>。
            </div>
          )}
        </div>

        <Text className="text-slate-500">提示：如果你接的是通用模型，可以把问题写得更具体（目标、器械、时间、疲劳程度）。</Text>
      </div>
    </Drawer>
  );
}

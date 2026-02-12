import { Avatar, Button, Card, Divider, Drawer, Input, InputNumber, Select, Switch, Textarea, Typography } from 'tdesign-react';
import { EditIcon, SettingIcon } from 'tdesign-icons-react';
import { useMemo, useState } from 'react';
import { useIsMobile } from '../app/useIsMobile';

import { AppSettings, BodyMetric, PeriodRecord, Profile, WeightUnit } from '../app/types';
import { textValue, toOptionalNumber } from '../app/inputValue';
import { MessagePlugin, Statistic } from 'tdesign-react';
import { HealthPanels } from '../ui/HealthPanels';

const { Title, Text } = Typography;

function goalLabel(goal: Profile['goal']) {
  if (goal === 'fatloss') return '减脂';
  if (goal === 'muscle') return '增肌';
  if (goal === 'performance') return '提升表现';
  return '健康习惯';
}

function epley1rm(weight: number, reps: number) {
  if (reps <= 1) return weight;
  return weight * (1 + reps / 30);
}

export function MePage(props: {
  profile: Profile;
  settings: AppSettings;
  body: BodyMetric[];
  period: PeriodRecord[];
  onChangeProfile: (p: Profile) => void;
  onChangeSettings: (s: AppSettings) => void;
  onAddBody: (m: BodyMetric) => void;
  onAddPeriod: (r: PeriodRecord) => void;
}) {
  const { profile, settings, body, period, onChangeProfile, onChangeSettings, onAddBody, onAddPeriod } = props;
  const isMobile = useIsMobile();

  const [profileOpen, setProfileOpen] = useState(false);

  const [settingsOpen, setSettingsOpen] = useState(false);

  const [w, setW] = useState<number | undefined>(60);
  const [reps, setReps] = useState<number | undefined>(8);

  const rm = useMemo(() => {
    const ww = Number(w || 0);
    const rr = Number(reps || 0);
    if (ww <= 0 || rr <= 0) return 0;
    return epley1rm(ww, rr);
  }, [w, reps]);

  return (
    <div className="grid grid-cols-1 gap-4">
      <Card className="bg-white/70">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <Avatar size="56px">{profile.nickname.slice(0, 1)}</Avatar>
            <div>
              <Title level="h4" className="!m-0">
                {profile.nickname}
              </Title>
              <Text className="text-slate-500">目标：{goalLabel(profile.goal)} · 单位：{profile.weightUnit}</Text>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button theme="default" variant="outline" onClick={() => setSettingsOpen(true)} icon={<SettingIcon />}>
              设置
            </Button>
            <Button theme="primary" onClick={() => setProfileOpen(true)} icon={<EditIcon />}>
              编辑
            </Button>
          </div>
        </div>
      </Card>

      <Card className="bg-white/70">
        <Title level="h4" className="!m-0">
          RM 计算器
        </Title>
        <Text className="text-slate-500">使用 Epley 公式估算 1RM：1RM = weight × (1 + reps/30)</Text>
        <Divider />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <div className="mb-2 text-sm font-medium text-slate-700">重量（{profile.weightUnit}）</div>
            <InputNumber value={w} onChange={(v) => setW(toOptionalNumber(v))} min={0} />
          </div>
          <div>
            <div className="mb-2 text-sm font-medium text-slate-700">次数</div>
            <InputNumber value={reps} onChange={(v) => setReps(toOptionalNumber(v))} min={1} />
          </div>
          <div className="rounded-2xl bg-brand-50 p-3">
            <div className="text-sm text-slate-500">估算 1RM</div>
            <Statistic value={Math.round(rm * 10) / 10} unit={profile.weightUnit} />
          </div>
        </div>
      </Card>

      <HealthPanels body={body} period={period} onAddBody={onAddBody} onAddPeriod={onAddPeriod} />

      <Card className="bg-white/70">
        <Title level="h4" className="!m-0">
          AI 配置说明
        </Title>
        <Text className="text-slate-500">
          训练页的「AI 快问快答」会向你配置的 Endpoint 发送 POST 请求：
          <span className="font-mono">{'{"question":"..."}'}</span>，并期待返回
          <span className="font-mono">{'{"answer":"..."}'}</span>。
        </Text>
      </Card>

      <Drawer
        visible={profileOpen}
        placement={isMobile ? 'bottom' : 'right'}
        size={isMobile ? '92%' : '520px'}
        header="编辑个人信息"
        onClose={() => setProfileOpen(false)}
        footer={
          <div className="flex items-center justify-between">
            <Button theme="default" variant="outline" onClick={() => setProfileOpen(false)}>
              取消
            </Button>
            <Button
              theme="primary"
              onClick={() => {
                if (!profile.nickname.trim()) {
                  MessagePlugin.warning('请填写昵称');
                  return;
                }
                onChangeProfile({ ...profile, nickname: profile.nickname.trim() });
                setProfileOpen(false);
                MessagePlugin.success('已保存');
              }}
            >
              保存
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <div className="mb-2 text-sm font-medium text-slate-700">昵称</div>
            <Textarea value={profile.nickname} onChange={(v, ctx) => onChangeProfile({ ...profile, nickname: textValue(v, ctx) })} />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <div className="mb-2 text-sm font-medium text-slate-700">目标</div>
              <Select
                value={profile.goal}
                onChange={(v) => onChangeProfile({ ...profile, goal: v as any })}
                options={[
                  { label: '减脂', value: 'fatloss' },
                  { label: '增肌', value: 'muscle' },
                  { label: '提升表现', value: 'performance' },
                  { label: '健康习惯', value: 'health' },
                ]}
              />
            </div>
            <div>
              <div className="mb-2 text-sm font-medium text-slate-700">重量单位</div>
              <Select
                value={profile.weightUnit}
                onChange={(v) => onChangeProfile({ ...profile, weightUnit: v as WeightUnit })}
                options={[
                  { label: 'kg', value: 'kg' },
                  { label: 'lb', value: 'lb' },
                ]}
              />
            </div>
          </div>
          <div>
            <div className="mb-2 text-sm font-medium text-slate-700">身高（cm，可选）</div>
            <InputNumber value={profile.heightCm} onChange={(v) => onChangeProfile({ ...profile, heightCm: toOptionalNumber(v) })} min={0} />
          </div>
        </div>
      </Drawer>

      <Drawer
        visible={settingsOpen}
        placement={isMobile ? 'bottom' : 'right'}
        size={isMobile ? '92%' : '560px'}
        header="设置"
        onClose={() => setSettingsOpen(false)}
        footer={
          <div className="flex items-center justify-between">
            <Button theme="default" variant="outline" onClick={() => setSettingsOpen(false)}>
              关闭
            </Button>
            <Button
              theme="primary"
              onClick={() => {
                const nextSpace = settings.sync.spaceId.trim() || 'public';
                onChangeSettings({
                  ...settings,
                  ai: {
                    endpoint: settings.ai.endpoint.trim(),
                    apiKey: settings.ai.apiKey.trim(),
                  },
                  sync: {
                    ...settings.sync,
                    spaceId: nextSpace,
                  },
                });
                setSettingsOpen(false);
                MessagePlugin.success('已保存');
              }}
            >
              保存
            </Button>
          </div>
        }
      >
        <Card className="bg-white/70">
          <Title level="h4" className="!m-0">
            AI 接口
          </Title>
          <Text className="text-slate-500">你可以接入自己的 AI 服务端或网关</Text>
          <Divider />

          <div className="space-y-4">
            <div>
              <div className="mb-2 text-sm font-medium text-slate-700">Endpoint（POST）</div>
              <Textarea
                value={settings.ai.endpoint}
                onChange={(v, ctx) => onChangeSettings({ ...settings, ai: { ...settings.ai, endpoint: textValue(v, ctx) } })}
              />
              <div className="mt-1 text-sm text-slate-500">示例：https://your-domain.com/api/ask</div>
            </div>
            <div>
              <div className="mb-2 text-sm font-medium text-slate-700">API Key（可选）</div>
              <Textarea
                value={settings.ai.apiKey}
                onChange={(v, ctx) => onChangeSettings({ ...settings, ai: { ...settings.ai, apiKey: textValue(v, ctx) } })}
              />
              <div className="mt-1 text-sm text-slate-500">将以 Authorization: Bearer 方式发送</div>
            </div>
          </div>
        </Card>

        <Card className="mt-4 bg-white/70">
          <Title level="h4" className="!m-0">
            云端同步
          </Title>
          <Text className="text-slate-500">开启后，相同「同步空间」的用户会共享同一份数据（你记录的训练/饮食/历史别人也能看到）。</Text>
          <Divider />

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-slate-700">启用同步</div>
                <div className="text-sm text-slate-500">后端不可用时会自动回退到本地保存</div>
              </div>
              <Switch
                value={settings.sync.enabled}
                onChange={(v) => onChangeSettings({ ...settings, sync: { ...settings.sync, enabled: Boolean(v) } })}
              />
            </div>

            <div>
              <div className="mb-2 text-sm font-medium text-slate-700">同步空间（Space ID）</div>
              <Input
                value={settings.sync.spaceId}
                onChange={(v, ctx) => onChangeSettings({ ...settings, sync: { ...settings.sync, spaceId: textValue(v, ctx) } })}
                placeholder="public"
              />
              <div className="mt-1 text-sm text-slate-500">示例：public / family / team-01（相同 Space ID 的用户会互相可见）</div>
            </div>
          </div>
        </Card>
      </Drawer>
    </div>
  );
}

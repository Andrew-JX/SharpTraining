import { Avatar, Button, Card, Divider, Drawer, Input, InputNumber, Select, Switch, Textarea, Typography } from 'tdesign-react';
import { EditIcon, SettingIcon } from 'tdesign-icons-react';
import { useEffect, useMemo, useState } from 'react';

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

  const token = (settings.account?.token || '').trim();
  const loggedIn = Boolean(token);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [registerNickname, setRegisterNickname] = useState('');

  const [spacesLoading, setSpacesLoading] = useState(false);
  const [spaces, setSpaces] = useState<
    Array<{ id: string; name: string; role: string; ownerId: string; createdAt: string; inviteCode?: string }>
  >([]);

  const [newSpaceName, setNewSpaceName] = useState('');
  const [joinInviteCode, setJoinInviteCode] = useState('');
  const [importLegacySpaceId, setImportLegacySpaceId] = useState('');

  async function refreshSpaces() {
    if (!loggedIn) return;
    setSpacesLoading(true);
    try {
      const r = await fetch('/api/spaces', { headers: { Authorization: `Bearer ${token}` } });
      if (!r.ok) return;
      const data = (await r.json()) as any;
      setSpaces(Array.isArray(data?.spaces) ? data.spaces : []);
    } finally {
      setSpacesLoading(false);
    }
  }

  useEffect(() => {
    if (!settingsOpen) return;
    if (!loggedIn) return;
    refreshSpaces();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingsOpen, loggedIn, token]);

  const [w, setW] = useState<number | undefined>(60);

  const [reps, setReps] = useState<number | undefined>(8);

  const rm = useMemo(() => {
    const ww = Number(w || 0);
    const rr = Number(reps || 0);
    if (ww <= 0 || rr <= 0) return 0;
    return epley1rm(ww, rr);
  }, [w, reps]);

  const activeSpaceId = (settings.sync?.spaceId || 'public').trim() || 'public';
  const activeSpace = spaces.find((s) => s.id === activeSpaceId);
  const activeSpaceLabel = activeSpaceId === 'public' ? 'public（演示/作业模式）' : activeSpace?.name ? `${activeSpace.name}（${activeSpace.role}）` : activeSpaceId;

  async function login() {
    const email = loginEmail.trim().toLowerCase();
    const password = loginPassword;
    if (!email || !password) {
      MessagePlugin.warning('请填写邮箱与密码');
      return;
    }

    try {
      const r = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = (await r.json()) as any;
      if (!r.ok) {
        MessagePlugin.error(data?.error || '登录失败');
        return;
      }

      onChangeSettings({
        ...settings,
        account: {
          token: String(data.token || ''),
          user: data.user,
        },
      });
      MessagePlugin.success('已登录');
      setLoginPassword('');
      refreshSpaces();
    } catch (e) {
      console.error(e);
      MessagePlugin.error('登录失败：网络错误');
    }
  }

  async function register() {
    const email = loginEmail.trim().toLowerCase();
    const password = loginPassword;
    const nickname = registerNickname.trim() || '锐练用户';
    if (!email || !password) {
      MessagePlugin.warning('请填写邮箱与密码');
      return;
    }

    try {
      const r = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, nickname }),
      });
      const data = (await r.json()) as any;
      if (!r.ok) {
        MessagePlugin.error(data?.error || '注册失败');
        return;
      }

      onChangeSettings({
        ...settings,
        account: {
          token: String(data.token || ''),
          user: data.user,
        },
      });
      MessagePlugin.success('注册成功并已登录');
      setLoginPassword('');
      refreshSpaces();
    } catch (e) {
      console.error(e);
      MessagePlugin.error('注册失败：网络错误');
    }
  }

  function logout() {
    onChangeSettings({
      ...settings,
      sync: { ...settings.sync, spaceId: 'public' },
      account: { token: '', user: undefined },
    });
    setSpaces([]);
    MessagePlugin.success('已退出登录');
  }

  async function createNewSpace() {
    const name = newSpaceName.trim();
    if (!name) {
      MessagePlugin.warning('请填写空间名称');
      return;
    }

    try {
      const r = await fetch('/api/spaces', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name, importFromLegacySpaceId: importLegacySpaceId.trim() || undefined }),
      });
      const data = (await r.json()) as any;
      if (!r.ok) {
        MessagePlugin.error(data?.error || '创建空间失败');
        return;
      }
      MessagePlugin.success('已创建空间');
      setNewSpaceName('');
      setImportLegacySpaceId('');
      await refreshSpaces();
      const createdId = String(data?.space?.id || '');
      if (createdId) onChangeSettings({ ...settings, sync: { ...settings.sync, spaceId: createdId } });
    } catch (e) {
      console.error(e);
      MessagePlugin.error('创建空间失败：网络错误');
    }
  }

  async function joinSpace() {
    const code = joinInviteCode.trim();
    if (!code) {
      MessagePlugin.warning('请填写邀请码');
      return;
    }

    try {
      const r = await fetch('/api/spaces/join', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ inviteCode: code }),
      });
      const data = (await r.json()) as any;
      if (!r.ok) {
        MessagePlugin.error(data?.error || '加入失败');
        return;
      }
      MessagePlugin.success('已加入空间');
      setJoinInviteCode('');
      await refreshSpaces();
      const joinedId = String(data?.space?.id || '');
      if (joinedId) onChangeSettings({ ...settings, sync: { ...settings.sync, spaceId: joinedId } });
    } catch (e) {
      console.error(e);
      MessagePlugin.error('加入失败：网络错误');
    }
  }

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
            账号与空间
          </Title>
          <Text className="text-slate-500">登录后可创建/加入空间，并基于权限进行同步（owner/admin/member 可写；viewer 只读）。</Text>
          <Divider />

          {!loggedIn ? (
            <div className="space-y-4">
              <div>
                <div className="mb-2 text-sm font-medium text-slate-700">邮箱</div>
                <Input value={loginEmail} onChange={(v, ctx) => setLoginEmail(textValue(v, ctx))} placeholder="name@example.com" />
              </div>
              <div>
                <div className="mb-2 text-sm font-medium text-slate-700">密码</div>
                <Input type="password" value={loginPassword} onChange={(v, ctx) => setLoginPassword(textValue(v, ctx))} />
                <div className="mt-1 text-sm text-slate-500">至少 6 位；仅用于本项目演示（生产场景需要更严格的安全设计）。</div>
              </div>
              <div>
                <div className="mb-2 text-sm font-medium text-slate-700">昵称（注册用，可选）</div>
                <Input value={registerNickname} onChange={(v, ctx) => setRegisterNickname(textValue(v, ctx))} placeholder="锐练用户" />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button theme="primary" onClick={login}>
                  登录
                </Button>
                <Button theme="default" variant="outline" onClick={register}>
                  注册
                </Button>
              </div>
              <div className="rounded-2xl bg-white/70 p-3 text-sm text-slate-600 ring-1 ring-slate-100">
                你也可以不登录：把空间保持为 <span className="font-mono">public</span>，仍然可以体验“公开同步”。
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-100">
                <div className="text-sm text-slate-500">当前登录</div>
                <div className="mt-1 font-semibold text-slate-900">{settings.account.user?.nickname || '用户'} · {settings.account.user?.email}</div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button theme="default" variant="outline" onClick={refreshSpaces} loading={spacesLoading}>
                  刷新空间
                </Button>
                <Button theme="danger" variant="outline" onClick={logout}>
                  退出登录
                </Button>
              </div>

              <div>
                <div className="mb-2 text-sm font-medium text-slate-700">选择空间（当前同步目标）</div>
                <Select
                  value={activeSpaceId}
                  onChange={(v) => onChangeSettings({ ...settings, sync: { ...settings.sync, spaceId: String(v) } })}
                  options={[
                    { label: 'public（演示/作业模式）', value: 'public' },
                    ...spaces.map((s) => ({ label: `${s.name}（${s.role}）`, value: s.id })),
                  ]}
                />
                <div className="mt-1 text-sm text-slate-500">非 public 空间会强制鉴权；未加入空间则无法读取/写入。</div>
              </div>

              {activeSpace && (
                <div className="rounded-2xl bg-brand-50 p-4 text-sm text-slate-700">
                  <div className="font-semibold text-brand-700">当前空间信息</div>
                  <div className="mt-1">名称：{activeSpace.name}</div>
                  <div className="mt-1">权限：{activeSpace.role}</div>
                  {activeSpace.inviteCode && <div className="mt-1">邀请码：<span className="font-mono">{activeSpace.inviteCode}</span></div>}
                </div>
              )}

              <Divider />

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <div className="mb-2 text-sm font-medium text-slate-700">创建新空间</div>
                  <Input value={newSpaceName} onChange={(v, ctx) => setNewSpaceName(textValue(v, ctx))} placeholder="例如：家庭 / 训练队 / 宿舍" />
                  <div className="mt-2">
                    <div className="mb-2 text-sm font-medium text-slate-700">导入旧 spaceId（可选）</div>
                    <Input value={importLegacySpaceId} onChange={(v, ctx) => setImportLegacySpaceId(textValue(v, ctx))} placeholder="例如：family / team-01" />
                    <div className="mt-1 text-sm text-slate-500">用于把旧“无权限模式”的数据快照复制到新空间（一次性）。</div>
                  </div>
                  <Button className="mt-3" theme="primary" onClick={createNewSpace}>
                    创建
                  </Button>
                </div>

                <div>
                  <div className="mb-2 text-sm font-medium text-slate-700">加入空间</div>
                  <Input value={joinInviteCode} onChange={(v, ctx) => setJoinInviteCode(textValue(v, ctx))} placeholder="输入邀请码" />
                  <Button className="mt-3" theme="primary" variant="outline" onClick={joinSpace}>
                    加入
                  </Button>
                </div>
              </div>
            </div>
          )}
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
              <div className="mb-2 text-sm font-medium text-slate-700">同步空间</div>
              {loggedIn ? (
                <div className="rounded-2xl bg-white p-3 text-sm text-slate-700 ring-1 ring-slate-100">
                  当前：{activeSpaceLabel}
                  <div className="mt-1 text-sm text-slate-500">空间切换/创建/加入请在上方「账号与空间」里操作。</div>
                </div>
              ) : (
                <>
                  <Input
                    value={settings.sync.spaceId}
                    onChange={(v, ctx) => onChangeSettings({ ...settings, sync: { ...settings.sync, spaceId: textValue(v, ctx) } })}
                    placeholder="public"
                  />
                  <div className="mt-1 text-sm text-slate-500">未登录时仅建议使用 public（公开同步/演示）。</div>
                </>
              )}
            </div>
          </div>
        </Card>
      </Drawer>
    </div>
  );
}

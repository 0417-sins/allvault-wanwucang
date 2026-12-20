import React, { useEffect, useRef, useState } from 'react';
import {
  Check, ChevronRight, Download, EyeOff, Fingerprint, RefreshCw,
  RotateCcw, Shield, Upload,
} from 'lucide-react';
import { useVault } from '../../context/VaultContext';
import './reports.css';

function Toggle({ label, checked, change }: { label: string; checked: boolean; change: () => void }) {
  return (
    <button type="button" role="switch" className="rp-switch" aria-label={label} aria-checked={checked} onClick={change}>
      <span />
    </button>
  );
}

function Backup() {
  const { exportEncryptedBackupJson, importBackupJson, resetToDemoSeed, showToast, setIsVaultUnlocked } = useVault();
  const file = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<'reset' | File | null>(null);
  const [busy, setBusy] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const confirm = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!pending) return;
    confirm.current?.focus({ preventScroll: true });
    confirm.current?.scrollIntoView({ block: 'nearest' });
  }, [pending]);
  const apply = async () => {
    if (pending === 'reset') resetToDemoSeed();
    else if (pending) {
      setBusy(true);
      try {
        if (importBackupJson(await pending.text())) setIsVaultUnlocked(false);
      } catch {
        showToast('无法读取备份文件，请重新选择。');
      } finally {
        setBusy(false);
      }
    }
    setPending(null);
  };
  return (
    <section className="panel rp-box">
      <h2>本地备份</h2>
      <p className="rp-note">备份含明文账号和密码，请妥善保管。</p>
      <div className="rp-pair">
        <button type="button" className="rp-action" onClick={exportEncryptedBackupJson}>
          <Download size={16} />导出备份
        </button>
        <button type="button" className="rp-action" disabled={busy} onClick={() => file.current?.click()}>
          <Upload size={16} />导入备份
        </button>
        <input hidden type="file" accept="application/json,.json" ref={file} onChange={e => {
          if (e.target.files?.[0]) setPending(e.target.files[0]);
          e.target.value = '';
        }} />
      </div>
      <div className="rp-row">
        <button type="button" className="rp-link" aria-expanded={showPrivacy} onClick={() => setShowPrivacy(!showPrivacy)}>
          <Shield size={15} />隐私说明<ChevronRight size={14} />
        </button>
        <button type="button" className="rp-link rp-danger" disabled={busy} onClick={() => setPending('reset')}>
          <RotateCcw size={14} />重置演示数据
        </button>
      </div>
      {pending && (
        <div ref={confirm} role="alert" className="rp-confirm" tabIndex={-1}
          onKeyDown={e => { if (e.key === 'Escape' && !busy) setPending(null); }}>
          <strong>{pending === 'reset' ? '恢复初始示例？' : '导入「' + pending.name + '」？'}</strong>
          <p>{pending === 'reset' ? '所有本地记录和设置都会被替换。' : '备份将覆盖对应的本地记录。'}建议先导出当前数据。</p>
          <div className="rp-pair">
            <button type="button" disabled={busy} className="rp-action" onClick={() => setPending(null)}>取消</button>
            <button type="button" disabled={busy} className="rp-action rp-action-red" onClick={apply}>
              {busy ? '读取中…' : pending === 'reset' ? '确认重置' : '确认导入'}
            </button>
          </div>
        </div>
      )}
      {showPrivacy && <p className="rp-explain rp-note">
        数据保存在本机的应用存储中，清除应用数据可能导致记录丢失。同步与生物识别仅作演示，密码库和导出的备份均未加密，请勿录入真实密码。
      </p>}
    </section>
  );
}

export const ProfileTab: React.FC = () => {
  const {
    assets, entitlements, bookmarks, setActiveTab, setAssetsSubTab, setDigitalSubTab, setAssetSearchQuery,
    setBookmarkSearchQuery, isProPlan, setIsProPlan, isOfflineMode, toggleOfflineMode, syncQueue,
    flushSyncQueueNow, lastSyncedAt, biometricEnabled, setBiometricEnabled, privacyBlurShieldEnabled,
    setPrivacyBlurShieldEnabled, setIsPrivacyShieldPreview, setIsVaultUnlocked,
  } = useVault();
  const count = assets.filter(a => a.status === 'active' || a.status === 'idle').reduce((sum, a) => sum + a.quantity, 0);
  const queueSize = syncQueue.length;

  return (
    <div className="page rp-page">
      <header className="rp-head">
        <h1 className="page-title">个人中心</h1>
      </header>
      <section className="panel rp-account">
        <div className="rp-bio">
          <img src="/icons/scenes/scene-empty-expiry.svg" alt="" width="92" height="92" />
          <div>
            <h2 className="hand">我的收纳簿</h2>
            <p className="rp-note">本机档案 · {isProPlan ? '专业版体验' : '免费版'}</p>
          </div>
        </div>
        <div className="rp-totals">
          <button type="button" onClick={() => {
            setAssetSearchQuery('');
            setAssetsSubTab('all');
            setActiveTab('assets');
          }}><strong>{count}</strong>物品件数</button>
          <button type="button" onClick={() => {
            setDigitalSubTab('entitlements');
            setActiveTab('digital');
          }}><strong>{entitlements.length}</strong>订阅与卡券</button>
          <button type="button" onClick={() => {
            setBookmarkSearchQuery('');
            setDigitalSubTab('bookmarks');
            setActiveTab('digital');
          }}><strong>{bookmarks.length}</strong>我的收藏</button>
        </div>
      </section>
      <div className="rp-settings">
        <div className="rp-stack">
          <section className="panel rp-box">
            <h2>离线模式</h2>
            <div className="rp-offline">
              <img src="/icons/extra/action-offline-sync.svg" alt="" width="46" height="46" />
              <div>
                <strong>{isOfflineMode ? '离线模拟中' : '在线模拟中'}</strong>
                <p className="rp-note">{queueSize ? queueSize + ' 条变更待同步' : '暂无待同步记录'}</p>
              </div>
              <button type="button" onClick={toggleOfflineMode} className="rp-action">
                {isOfflineMode ? '恢复联网' : '模拟断网'}
              </button>
            </div>
            {queueSize > 0 && (
              <div className="rp-queue">
                <ul>
                  {syncQueue.map(q => (
                    <li key={q.id} className="rp-row">
                      <span>{q.action} · {q.targetName}</span><time>{q.timestamp}</time>
                    </li>
                  ))}
                </ul>
                <button type="button" className="rp-link" onClick={flushSyncQueueNow}>
                  <RefreshCw size={15} />联网同步
                </button>
              </div>
            )}
            <p className="rp-note rp-sync">记录保存在本机
              {!isOfflineMode && /\d\d:\d\d/.test(lastSyncedAt) ? ' · 最近模拟同步 ' + lastSyncedAt.match(/\d\d:\d\d/)?.[0] : '，同步仅作演示。'}
            </p>
          </section>
          <section className="panel rp-box">
            <h2>版本体验</h2>
            <div className="rp-pair rp-plans" role="group" aria-label="切换体验版本">
              {([false, true] as const).map(pro => (
                <button type="button" key={String(pro)} aria-pressed={isProPlan === pro} onClick={() => setIsProPlan(pro)}>
                  <strong>{pro ? '专业版' : '免费版'}{isProPlan === pro && <Check size={17} />}</strong>
                  <span>{pro ? '体验模拟识图和口令解析' : '手动录入、位置管理与到期提醒'}</span>
                </button>
              ))}
            </div>
            <p className="rp-note">切换版本不会产生费用。</p>
          </section>
        </div>
        <div className="rp-stack">
          <section className="panel rp-box">
            <h2>隐私设置</h2>
            <div className="rp-setting">
              <Fingerprint size={21} />
              <div><strong>生物识别锁</strong><p className="rp-note">仅模拟，请勿存入真实密码。</p></div>
              <Toggle label="切换生物锁" checked={biometricEnabled} change={() => {
                setBiometricEnabled(!biometricEnabled);
                if (!biometricEnabled) setIsVaultUnlocked(false);
              }} />
            </div>
            <div className="rp-setting">
              <EyeOff size={20} />
              <div>
                <strong>后台防窥</strong>
                <p className="rp-note">切到后台时遮挡内容。</p>
              </div>
              <div className="rp-switch-pair">
                <button type="button" onClick={() => setIsPrivacyShieldPreview(true)} className="rp-link">预览</button>
                <Toggle label="切换防窥盾" checked={privacyBlurShieldEnabled}
                  change={() => setPrivacyBlurShieldEnabled(!privacyBlurShieldEnabled)} />
              </div>
            </div>
          </section>
          <Backup />
        </div>
      </div>
    </div>
  );
};

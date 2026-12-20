import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight, Bell, BellRing, Check, ChevronDown, ChevronRight, Copy, Eye, EyeOff, Link2,
  Lock, Plus, RotateCcw, ScanFace, Search, Trash2, X,
} from 'lucide-react';
import { computeDaysUntil, useVault } from '../../context/VaultContext';
import { DigitalEntitlement, DigitalSubTab } from '../../types/vault';
import { getMediaIconPath, XiaoCangBookmarkRest, XiaoCangVaultLock } from './XiaoCangDoodle';
import './digital.css';

const tabs: { id: DigitalSubTab; label: string }[] = [
  { id: 'entitlements', label: '会员与卡券' },
  { id: 'bookmarks', label: '收藏夹' },
  { id: 'vault', label: '密码箱' },
];

const money = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });
const daysLabel = (days: number, event: string) => {
  if (days < 0) return '已过期';
  return (days === 0 ? '今天' : days === 1 ? '明天' : days + ' 天后') + event;
};
function subscriptionImage({ title, platform }: DigitalEntitlement) {
  const text = title + platform;
  if (/音乐|music|spotify/i.test(text)) return '/icons/items/item-headphones.svg';
  if (/视频|影音|爱奇艺|优酷|哔哩|bili|netflix/i.test(text)) return getMediaIconPath('视频');
  if (/云|网盘|cloud/i.test(text)) return '/icons/items/item-laptop.svg';
  return getMediaIconPath('文章');
}

function SearchField({ query, onChange, label }: {
  query: string;
  onChange: (value: string) => void;
  label: string;
}) {
  return (
    <div className="dg-search">
      <Search size={17} aria-hidden />
      <input value={query} aria-label={label} placeholder={label} autoComplete="off"
        onChange={e => onChange(e.target.value)} onKeyDown={e => {
          if (e.key === 'Escape') onChange('');
        }} />
      {query && <button className="dg-icon" onClick={() => onChange('')} aria-label="清除搜索"><X size={17} /></button>}
    </div>
  );
}

function Passes() {
  const { entitlements, setSelectedEntitlement, toggleCouponUsed, toggleSubAutoRenew, openCaptureSheet } = useVault();
  const byExpiry = (a: DigitalEntitlement, b: DigitalEntitlement) => a.expiryDate.localeCompare(b.expiryDate);
  const available = (e: DigitalEntitlement) => !e.used && computeDaysUntil(e.expiryDate) >= 0;
  const coupons = entitlements.filter(e => e.kind === 'coupon')
    .sort((a, b) => Number(available(b)) - Number(available(a)) || byExpiry(a, b));
  const subscriptions = entitlements.filter(e => e.kind === 'subscription').sort(byExpiry);
  const active = coupons.filter(available);
  const amount = active.reduce((sum, c) => sum + c.amount, 0);
  const urgent = active.filter(e => computeDaysUntil(e.expiryDate) <= 3).length;
  const monthly = subscriptions.filter(available).reduce((sum, s) => {
    const months = s.billingCycle === '年付' ? 12 : s.billingCycle === '季付' ? 3 : 1;
    return sum + s.amount / months;
  }, 0);

  const empty = (label: string) => (
    <button className="dg-empty-add" onClick={() => openCaptureSheet({type: 'entitlement'})}>
      <Plus size={16} />记录第一{label}
    </button>
  );

  return (
    <>
      <div className="dg-totals">
        <div>可用券面值<strong>¥{money.format(amount)}</strong></div>
        <div>月均订阅<strong>¥{money.format(monthly)}</strong></div>
        <div>3 天内到期<strong className={urgent ? 'dg-alert' : ''}>{urgent}<small> 张券</small></strong></div>
        <img alt="" src="/icons/scenes/scene-empty-expiry.svg" />
      </div>
      <div className="dg-columns">
        <section>
          <header className="dg-section">
            <h2>优惠券 <span>{coupons.length}</span></h2>
            <span>按到期日排序</span>
          </header>
          <div className="dg-tickets">
            {coupons.length === 0 && empty('张优惠券')}
            {coupons.map(cp => {
              const days = computeDaysUntil(cp.expiryDate);
              const disabled = !available(cp);
              return (
                <article className={'dg-ticket panel' + (disabled ? ' dg-spent' : '')} key={cp.id}>
                  <button className="dg-ticket-open" onClick={() => setSelectedEntitlement(cp)}>
                    <span className="dg-amount">
                      <strong><small>¥</small>{money.format(cp.amount)}</strong>
                      <span>{cp.minSpend ? '满' + cp.minSpend + '可用' : cp.platform}</span>
                    </span>
                    <span className="dg-ticket-content">
                      <span className="dg-ticket-title">
                        <strong>{cp.title}</strong><ChevronRight size={16} />
                      </span>
                      <span className="dg-ticket-actions">
                        <span className={!disabled && days <= 3 ? 'dg-alert' : ''}>
                          {cp.used ? '已使用' : daysLabel(days, '到期')}
                        </span>
                        <time dateTime={cp.expiryDate}>{cp.expiryDate.replaceAll('-', '.')}</time>
                      </span>
                    </span>
                  </button>
                  <button className="dg-action" onClick={() => toggleCouponUsed(cp.id)}>
                    {cp.used ? '撤销使用' : '标为已用'}
                  </button>
                </article>
              );
            })}
          </div>
        </section>
        <section>
          <header className="dg-section">
            <h2>会员订阅 <span>{subscriptions.length}</span></h2>
            <span>自动续费标记</span>
          </header>
          {subscriptions.length === 0 ? empty('项订阅') : (
            <div className="panel dg-sub-list">
              {subscriptions.map(sub => {
                const days = computeDaysUntil(sub.expiryDate);
                return (
                  <article key={sub.id} className="dg-sub">
                    <button onClick={() => setSelectedEntitlement(sub)}>
                      <img src={subscriptionImage(sub)} alt="" />
                      <span>
                        <strong>{sub.title}</strong>
                        <span className="dg-sub-info">
                          <span>¥{money.format(sub.amount)}/{sub.billingCycle?.replace('付', '') || '月'}</span>
                          <span className={days >= 0 && days <= 3 ? 'dg-alert' : ''}>
                            {daysLabel(days, sub.autoRenew ? '续费' : '到期')}
                          </span>
                        </span>
                      </span>
                    </button>
                    <button role="switch" className="dg-switch" aria-label={sub.title + ' 自动续费标记'}
                      aria-checked={!!sub.autoRenew} onClick={() => toggleSubAutoRenew(sub.id)} />
                  </article>
                );
              })}
            </div>
          )}
          {subscriptions.length > 0 && <p className="dg-note">开关仅记录续费状态，实际扣款请在订阅平台管理。</p>}
        </section>
      </div>
    </>
  );
}

function Bookmarks() {
  const { bookmarks, bookmarkSearchQuery, setBookmarkSearchQuery, toggleBookmarkStudied,
    toggleBookmarkReminder, deleteBookmark, openCaptureSheet } = useVault();
  const [tag, setTag] = useState('');
  const [filter, setFilter] = useState('全部');
  const [deleting, setDeleting] = useState('');
  const tags = [...new Set(bookmarks.flatMap(b => b.tags))];
  const query = bookmarkSearchQuery.trim().toLowerCase();
  const selected = tags.includes(tag) ? tag : '';
  const results = bookmarks.filter(b => {
    if (filter === '待学习' && b.studied || filter === '已学完' && !b.studied) return false;
    if (selected && !b.tags.includes(selected)) return false;
    return [b.title, b.platform, b.contentType, b.summary, ...b.tags].join(' ').toLowerCase().includes(query);
  });

  function reset() {
    setFilter('全部');
    setTag('');
    setBookmarkSearchQuery('');
  }

  return (
    <>
      <div className="dg-toolbar">
        <SearchField label="搜索标题、平台或标签" query={bookmarkSearchQuery} onChange={setBookmarkSearchQuery} />
        <div className="dg-filters">
          {['全部', '待学习', '已学完'].map(key => (
            <button key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>{key}</button>
          ))}
          <label className={'dg-tag-select' + (selected ? ' dg-selected' : '')}>
            <span>{selected ? '#' + selected : '标签'}</span><ChevronDown size={14} />
            <select aria-label="按标签筛选" value={selected} onChange={e => setTag(e.target.value)}>
              <option value="">全部标签</option>
              {tags.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
        </div>
      </div>
      {!results.length ? (
        <div className="dg-center">
          <XiaoCangBookmarkRest />
          <h2 className="hand">{bookmarks.length ? '没找到这条收藏' : '这里还空着'}</h2>
          {bookmarks.length
            ? <button className="dg-action" onClick={reset}>清空筛选，查看全部</button>
            : <button className="dg-action" onClick={() => openCaptureSheet({type:'bookmark'})}>添加第一条收藏</button>}
        </div>
      ) : (
        <div className="dg-grid">
          {results.map(b => {
            const dusty = !b.studied && b.savedDaysAgo >= 10;
            const source = b.sourceUrl && /^https?:\/\//i.test(b.sourceUrl) ? b.sourceUrl : null;
            return (
              <article key={b.id} className="dg-book panel">
                <div className="dg-book-top">
                  <img src={getMediaIconPath(b.contentType)} alt={b.contentType} />
                  <div><strong>{b.platform}</strong><span>{b.durationOrSize}</span></div>
                  {b.studied
                    ? <span className="dg-done"><Check size={15} />已学完</span>
                    : <span className={dusty ? 'dg-alert' : ''}>
                        {dusty ? '待学 ' + b.savedDaysAgo + ' 天' : b.savedDaysAgo ? b.savedDaysAgo + ' 天前' : '今天'}
                      </span>}
                </div>
                <h2>{source ? <a href={source} target="_blank" rel="noopener noreferrer">
                  {b.title} <ArrowUpRight aria-label="打开来源" size={15} />
                </a> : b.title}</h2>
                <p>{b.summary}</p>
                <div className="dg-tags">
                  {[...new Set(b.tags)].map(t => <button key={t} aria-pressed={t === selected}
                    onClick={() => setTag(t === selected ? '' : t)}>#{t}</button>)}
                </div>
                {deleting === b.id ? (
                  <div className="dg-row" onKeyDown={e => { if(e.key === 'Escape') setDeleting(''); }}>
                    <span>删除这条收藏？</span>
                    <button autoFocus className="dg-action" onClick={() => setDeleting('')}>取消</button>
                    <button className="dg-action dg-remove" onClick={() => {
                      setDeleting(''); deleteBookmark(b.id);
                    }}>确认删除</button>
                  </div>
                ) : (
                  <div className="dg-row">
                    <button className="dg-icon" aria-label="删除收藏" title="删除收藏" onClick={() => setDeleting(b.id)}>
                      <Trash2 size={16} />
                    </button>
                    {!b.studied && <button className="dg-reminder" aria-pressed={b.remindStudy}
                      onClick={() => toggleBookmarkReminder(b.id)}>
                      {b.remindStudy ? <BellRing size={15} /> : <Bell size={15} />}
                      {b.remindStudy ? '已开提醒' : '提醒我'}
                    </button>}
                    <button className="dg-action" onClick={() => toggleBookmarkStudied(b.id)}>
                      {b.studied ? <><RotateCcw size={14} />重学</> : <><Check size={15} />学完了</>}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}

function Passwords() {
  const { credentials, isVaultUnlocked, setIsVaultUnlocked, biometricEnabled, showToast,
    setIsPrivacyShieldPreview, isPrivacyShieldPreview, deleteCredential } = useVault();
  const [query, setQuery] = useState('');
  const [scanning, setScanning] = useState(false);
  const [revealed, setRevealed] = useState('');
  const [copied, setCopied] = useState('');
  const [deleting, setDeleting] = useState('');
  const scanTimer = useRef<number>();
  const copyTimer = useRef<number>();
  const locked = biometricEnabled && !isVaultUnlocked;

  useEffect(() => {
    if (locked || isPrivacyShieldPreview) {
      setRevealed('');
      setDeleting('');
      setCopied('');
      setQuery('');
    }
  }, [locked, isPrivacyShieldPreview]);

  useEffect(() => {
    const hide = () => {
      if (!document.hidden) return;
      window.clearTimeout(scanTimer.current);
      setScanning(false);
      setRevealed('');
      if (biometricEnabled) setIsVaultUnlocked(false);
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      window.clearTimeout(scanTimer.current);
      window.clearTimeout(copyTimer.current);
      if (biometricEnabled) setIsVaultUnlocked(false);
    };
  }, [biometricEnabled, setIsVaultUnlocked]);

  function unlock() {
    setScanning(true);
    scanTimer.current = window.setTimeout(() => {
      setScanning(false);
      setIsVaultUnlocked(true);
      showToast('演示密码箱已打开');
    }, 600);
  }

  async function copy(id: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(id);
      window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(''), 2100);
      showToast('密码已复制');
    } catch {
      showToast('无法访问剪贴板，请展开后手动复制');
    }
  }

  const warning = '仅供演示，数据未加密。请勿输入真实密码。';
  if (locked) {
    return (
      <div className="dg-center dg-lock">
        <XiaoCangVaultLock />
        <h2 className="hand">密码箱已上锁</h2>
        <p>{credentials.length} 组账号 · {warning}</p>
        <button className="dg-new" disabled={scanning} onClick={unlock}>
          <ScanFace size={19} />{scanning ? '正在模拟解锁…' : '模拟面容解锁'}
        </button>
      </div>
    );
  }
  const results = credentials.filter(c => [c.serviceName, c.account, c.category, c.notes]
    .join(' ').toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <>
      <div className="dg-toolbar">
        <SearchField query={query} onChange={setQuery} label="搜索网站、应用或账号" />
        <div className="dg-lock-tools">
          <button className="dg-action" onClick={() => setIsPrivacyShieldPreview(true)}>
            <EyeOff size={15} />防窥演示
          </button>
          {biometricEnabled && <button className="dg-action" onClick={() => setIsVaultUnlocked(false)}>
            <Lock size={15} />立即锁定
          </button>}
        </div>
      </div>
      <p className="dg-warning">{warning}</p>
      {!results.length && <div className="dg-center">
        <h2 className="hand">{credentials.length ? '没找到这个账号' : '还没有账号'}</h2>
        {query && <button className="dg-action" onClick={() => setQuery('')}>清空搜索</button>}
      </div>}
      <div className="dg-grid">
        {results.map(c => (
          <article key={c.id} className="dg-credential panel">
            <div>
              <h2>{c.serviceName}</h2>
              <button aria-label="移除账号" className="dg-icon" onClick={() => setDeleting(c.id)}><Trash2 size={16} /></button>
            </div>
            <p>{c.category}{c.twoFactorEnabled && ' · 双重验证'}</p>
            <span>{c.account}</span>
            {deleting === c.id ? (
              <div className="dg-row">
                <span>移除账号？</span>
                <button autoFocus className="dg-action" onClick={() => setDeleting('')}>取消</button>
                <button className="dg-action dg-remove" onClick={() => {
                  setDeleting(''); deleteCredential(c.id);
                }}>确认移除</button>
              </div>
            ) : (
              <div className="dg-password">
                <code>{revealed === c.id ? c.secretPassword : '••••••••••'}</code>
                <button className="dg-icon" aria-label={revealed === c.id ? '隐藏密码' : '显示密码'}
                  onClick={() => setRevealed(revealed === c.id ? '' : c.id)}>
                  {revealed === c.id ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
                <button className="dg-icon" aria-label="复制密码" onClick={() => copy(c.id, c.secretPassword)}>
                  {copied === c.id ? <Check size={17} /> : <Copy size={17} />}
                </button>
              </div>
            )}
          </article>
        ))}
      </div>
    </>
  );
}

export const DigitalTab: React.FC = () => {
  const { digitalSubTab: active, setDigitalSubTab, openCaptureSheet, entitlements, bookmarks, isProPlan } = useVault();
  const coupons = entitlements.filter(e => e.kind === 'coupon').length;

  return (
    <div className="page dg">
      <div className="dg-top">
        <h1 className="page-title">数字收藏</h1>
        {active === 'entitlements' && <>
          <span className="dg-meta">{coupons} 张券 · {entitlements.length - coupons} 项订阅</span>
          <img alt="" src="/icons/scenes/scene-empty-expiry.svg" />
        </>}
        {active === 'bookmarks' && (isProPlan
          ? <button className="dg-action" onClick={() => openCaptureSheet({type: 'bookmark', mode: 'pro'})}>
              <Link2 size={16} />口令导入
            </button>
          : <span>{bookmarks.length} 条收藏</span>)}
        {active === 'vault' && <span>演示模式</span>}
      </div>
      <div className="tabs dg-tabs" role="tablist" aria-label="数字收藏">
        {tabs.map(({ id, label }, index) => (
          <button key={id} id={'dg-' + id} role="tab" aria-selected={active === id}
            tabIndex={active === id ? 0 : -1} aria-controls="dg-content" onClick={() => setDigitalSubTab(id)}
            onKeyDown={e => {
              const next = { ArrowLeft: (index + 2) % 3, ArrowRight: (index + 1) % 3, Home: 0, End: 2 }[e.key];
              if (next === undefined) return;
              e.preventDefault();
              setDigitalSubTab(tabs[next].id);
              document.getElementById('dg-' + tabs[next].id)?.focus();
            }}>{label}</button>
        ))}
      </div>
      <div id="dg-content" role="tabpanel" aria-labelledby={'dg-' + active}>
        {active === 'entitlements' && <Passes />}
        {active === 'bookmarks' && <Bookmarks />}
        {active === 'vault' && <Passwords />}
      </div>
    </div>
  );
};

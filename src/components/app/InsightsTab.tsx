import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Ticket, RotateCw } from 'lucide-react';
import {
  computeConsumableExpiry, computeDaysUntil, computeHoldingDays, useVault,
} from '../../context/VaultContext';
import { PhysicalAsset } from '../../types/vault';
import { AssetIconBadge } from './AssetIconBadge';
import { getMediaIconPath, XiaoCangInsightsClear } from './XiaoCangDoodle';
import './reports.css';

type Reminder = {
  kind: '物品' | '卡券' | '订阅' | '收藏';
  id: string;
  title: string;
  detail: string;
  icon: React.ReactNode;
  due?: number;
  status: string;
  action: string;
  run: () => void;
  inspect: () => void;
};

const money = (n: number) => '¥' + n.toLocaleString('zh-CN', { maximumFractionDigits: 2 });
const colors = ['#527541', '#9bb77a', '#e0b575', '#789a96', '#af9e8e', '#bcc4c9'];

function Breakdown({ items }: { items: PhysicalAsset[] }) {
  const [byCount, setByCount] = useState(false);
  const groups = new Map<string, number>();
  for (const one of items) {
    const value = (byCount ? 1 : one.price) * one.quantity;
    groups.set(one.category, value + (groups.get(one.category) ?? 0));
  }
  const total = [...groups.values()].reduce((a, b) => a + b, 0);
  const format = (value: number) => byCount ? value.toLocaleString('zh-CN') + ' 件' : money(value);
  let start = 0;
  const slices = [...groups].sort((a, b) => b[1] - a[1]).map(([category, value], i) => {
    const percent = total ? value / total * 100 : 0;
    const slice = { category, value, percent, start, color: colors[i % colors.length] };
    start += percent;
    return slice;
  });

  return (
    <section className="panel rp-box">
      <div className="rp-row">
        <h2>物品分布</h2>
        <div className="rp-segment" role="group" aria-label="物品分布统计方式">
          <button type="button" aria-pressed={!byCount} onClick={() => setByCount(false)}>金额</button>
          <button type="button" aria-pressed={byCount} onClick={() => setByCount(true)}>数量</button>
        </div>
      </div>
      <div className="rp-ring">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="52" fill="none" stroke="#f1f2ee" strokeWidth="13" />
          {slices.filter(s => s.percent > 0).map(s => (
            <circle key={s.category} cx="60" cy="60" r="52" fill="none" stroke={s.color} strokeWidth="13"
              pathLength="100" strokeDasharray={s.percent + ' ' + (100 - s.percent)}
              strokeDashoffset={-s.start} transform="rotate(-90 60 60)" />
          ))}
        </svg>
        <div>
          <span className="rp-note">{byCount ? '在库总件数' : '在库购入总额'}</span>
          <strong style={{ fontSize: format(total).length > 10 ? 16 : undefined }}>{format(total)}</strong>
        </div>
      </div>
      {slices.length > 0 ? <ul>
        {slices.map(s => (
          <li key={s.category} className="rp-share">
            <i style={{ backgroundColor: s.color }} />
            <span>{s.category}</span>
            <b>{format(s.value)}</b>
            <span className="rp-note">
              {s.percent > 0 && s.percent < 0.1 ? '<0.1' : Number(s.percent.toFixed(1))}%
            </span>
          </li>
        ))}
      </ul> : <p className="rp-note rp-center">添加物品后，就能看到分类占比。</p>}
    </section>
  );
}

function DailyCost({ items }: { items: PhysicalAsset[] }) {
  const { setSelectedAsset } = useVault();
  const [expanded, setExpanded] = useState(false);
  const costs = items.filter(item => !item.isConsumable && item.price > 0).map(item => {
    const days = computeHoldingDays(item.purchaseDate);
    return { item, days, daily: item.price / days };
  }).sort((a, b) => b.daily - a.daily);
  return (
    <section className="panel rp-box">
      <div className="rp-row"><h2>日均成本</h2><span className="rp-note">单价 ÷ 持有天数</span></div>
      {costs.length === 0 && <p className="rp-note">暂无记录过价格的耐用品。</p>}
      {costs.slice(0, expanded ? undefined : 4).map(({ item, days, daily }) => (
        <button key={item.id} type="button" className="rp-cost" onClick={() => setSelectedAsset(item)}>
          <AssetIconBadge iconKey={item.iconKey} imageDataUrl={item.imageDataUrl} size="sm" />
          <span className="rp-info">
            <strong>{item.name}</strong>
            <span className="rp-note">
              {item.status === 'idle' && <em className="rp-warning">闲置 · </em>}
              {money(item.price)} · 已持有 {days} 天
            </span>
          </span>
          <b>{daily < .01 ? '< ¥0.01' : '¥' + daily.toFixed(2)}</b>
        </button>
      ))}
      {costs.length > 4 && (
        <button className="rp-more" type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? '收起' : '查看全部 ' + costs.length + ' 项'} <ChevronDown size={15} />
        </button>
      )}
    </section>
  );
}

export const InsightsTab: React.FC = () => {
  const {
    assets, entitlements, bookmarks, setActiveTab, setAssetsSubTab, setDigitalSubTab,
    setAssetSearchQuery, setBookmarkSearchQuery, setSelectedAsset, setSelectedEntitlement,
    attemptTakeOutAsset, toggleCouponUsed, toggleBookmarkStudied,
  } = useVault();
  const [day, setDay] = useState<number | null>(null);
  const [kind, setKind] = useState('');
  const [expanded, setExpanded] = useState(false);
  const today = new Date();
  const active = assets.filter(a => a.status === 'active' || a.status === 'idle');
  const toExpiry = () => {
    setAssetSearchQuery('');
    setAssetsSubTab('expiry');
    setActiveTab('assets');
  };
  const toCards = () => {
    setDigitalSubTab('entitlements');
    setActiveTab('digital');
  };
  const toBookmarks = (title = '') => {
    setBookmarkSearchQuery(title);
    setDigitalSubTab('bookmarks');
    setActiveTab('digital');
  };

  const reminders: Reminder[] = [];
  for (const item of active) {
    const meta = computeConsumableExpiry(item);
    if (!meta || meta.daysRemaining > 7) continue;
    const d = meta.daysRemaining;
    reminders.push({
      kind: '物品', id: item.id, title: item.name, detail: item.location.room + ' · ' + item.location.container,
      icon: <AssetIconBadge iconKey={item.iconKey} imageDataUrl={item.imageDataUrl} size="sm" />,
      due: d,
      status: d < 0 ? '已过期 ' + -d + ' 天' : d ? d + ' 天后到期' : '今天到期',
      action: d < 0 ? '处理' : '查位置',
      run: d < 0 ? () => attemptTakeOutAsset(item) : () => setSelectedAsset(item),
      inspect: () => setSelectedAsset(item),
    });
  }
  for (const card of entitlements) {
    const coupon = card.kind === 'coupon';
    const d = computeDaysUntil(card.expiryDate);
    if (d < 0 || d > card.remindBeforeDays || (coupon ? card.used : !card.autoRenew)) continue;
    reminders.push({
      kind: coupon ? '卡券' : '订阅', id: card.id, title: card.title, due: d,
      icon: coupon ? <Ticket size={25} strokeWidth={1.6} /> : <RotateCw size={22} strokeWidth={1.7} />,
      status: (d ? d + ' 天后' : '今天') + (coupon ? '到期' : '续费'),
      detail: coupon ? money(card.amount) + ' · ' + (card.codeOrNote || card.platform)
        : money(card.amount) + ' · ' + (card.billingCycle || card.platform),
      action: coupon ? '核销' : '管理',
      run: coupon ? () => toggleCouponUsed(card.id) : () => setSelectedEntitlement(card),
      inspect: () => setSelectedEntitlement(card),
    });
  }
  for (const b of bookmarks) {
    if (b.studied || !b.remindStudy || b.savedDaysAgo < 14) continue;
    reminders.push({
      kind: '收藏', id: b.id, title: b.title,
      icon: <img src={getMediaIconPath(b.contentType)} alt="" width="36" height="36" />,
      status: '已收藏 ' + b.savedDaysAgo + ' 天',
      detail: b.platform + ' · ' + b.contentType,
      action: '打卡', run: () => toggleBookmarkStudied(b.id), inspect: () => toBookmarks(b.title),
    });
  }
  reminders.sort((a, b) => (a.due ?? Infinity) - (b.due ?? Infinity));
  const shown = reminders.filter(r => (!kind || kind === r.kind) && (day === null || r.due === day));
  const selectDay = (offset: number | null) => {
    setExpanded(false);
    setKind('');
    setDay(day === offset ? null : offset);
  };

  return (
    <div className="page rp-page">
      <header className="rp-row rp-head">
        <h1 className="page-title">收纳洞察</h1>
        <span className="rp-note">{today.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'short' })}</span>
      </header>
      <div className="rp-insights">
        <div className="rp-stack">
          <section className="panel rp-box rp-reminders">
            <div className="rp-row">
              <h2>近期提醒 <span className="rp-number" aria-live="polite">{shown.length}</span></h2>
              {day !== null ? <button type="button" className="rp-link" onClick={() => selectDay(null)}>
                显示全部 <RotateCw size={14} />
              </button> :
                <label className="rp-filter">
                  <select aria-label="筛选提醒类别" value={kind} onChange={e => {
                    setExpanded(false);
                    setKind(e.target.value);
                  }}>
                    <option value="">全部提醒</option>
                    {['物品', '卡券', '订阅', '收藏'].map(k =>
                      <option key={k} value={k}>{k}提醒</option>)}
                  </select>
                  <ChevronDown size={15} />
                </label>}
            </div>
            <div className="rp-week" role="group" aria-label="按到期或续费日期筛选">
              {Array.from({ length: 7 }, (_, offset) => {
                const d = new Date(today);
                d.setDate(today.getDate() + offset);
                const n = reminders.filter(r => r.due === offset).length;
                return (
                  <button key={offset} type="button" aria-pressed={offset === day} aria-current={offset === 0 ? 'date' : undefined}
                    aria-label={d.getMonth() + 1 + '月' + d.getDate() + '日，到期或续费 ' + n + ' 项'}
                    onClick={() => selectDay(offset)}>
                    <span>{offset === 0 ? '今天' : '周' + '日一二三四五六'[d.getDay()]}</span>
                    <strong>{d.getDate()}</strong>
                    <i className={n ? 'rp-dot' : undefined} />
                  </button>
                );
              })}
            </div>
            {shown.length === 0 && (
              <div className="rp-empty">
                <XiaoCangInsightsClear className="w-32 h-32" />
                <p className="hand">{day !== null ? '这天没有到期或续费提醒' : kind ? '暂无' + kind + '提醒' : '都收拾妥当了！'}</p>
                {(day !== null || kind) && <button type="button" className="rp-link" onClick={() => selectDay(null)}>查看全部提醒</button>}
              </div>
            )}
            {shown.slice(0, expanded ? undefined : 6).map(r => (
              <article key={r.id} className="rp-alert">
                <button type="button" className="rp-inspect" onClick={r.inspect} title={r.title + ' · ' + r.detail}>
                  <span className="rp-symbol">{r.icon}</span>
                  <span className="rp-info">
                    <strong>{r.title}</strong>
                    <span className="rp-note">
                      <em className={r.due === undefined ? '' : r.due < 0 ? 'rp-danger' : r.due < 4 ? 'rp-warning' : 'rp-green'}>{r.status}</em>
                      <span aria-hidden="true"> · </span>{r.detail}
                    </span>
                  </span>
                </button>
                <button type="button" className={'rp-action' + ((r.due ?? 0) < 0 ? ' rp-action-red' : '')}
                  aria-label={r.action + ' ' + r.title} onClick={r.run}>{r.action}</button>
              </article>
            ))}
            {shown.length > 6 && (
              <button type="button" className="rp-more" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
                {expanded ? '收起' : '展开其余 ' + (shown.length - 6) + ' 项'} <ChevronDown size={16} />
              </button>
            )}
          </section>
          <div className="rp-shortcuts">
            <button type="button" onClick={toExpiry}>查效期<ChevronRight size={15} /></button>
            <button type="button" onClick={toCards}>看卡券<ChevronRight size={15} /></button>
            <button type="button" onClick={() => toBookmarks()}>读收藏<ChevronRight size={15} /></button>
          </div>
        </div>
        <div className="rp-stack">
          <Breakdown items={active} />
          <DailyCost items={active} />
        </div>
      </div>
    </div>
  );
};

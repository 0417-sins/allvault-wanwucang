import React, { useId, useLayoutEffect, useRef, useState } from 'react';
import { Check, Copy, MapPin, PencilLine, Trash2, X } from 'lucide-react';
import {
  computeConsumableExpiry,
  computeDaysUntil,
  computeHoldingDays,
  useVault,
} from '../../context/VaultContext';
import type { DigitalEntitlement, PhysicalAsset } from '../../types/vault';
import { AssetIconBadge } from './AssetIconBadge';
import { XiaoCangVaultLock } from './XiaoCangDoodle';
import './sheets.css';

export const ROOMS = ['书房', '客厅', '厨房', '主卧', '玄关'];

interface Notice {
  question: string;
  detail: string;
  action: string;
  onConfirm: () => void;
}

interface SheetProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  notice?: Notice;
  onCancel?: () => void;
  alert?: boolean;
  cover?: boolean;
}

/** One focus boundary for both the app and the embedded phone preview. */
export function Sheet({ title, onClose, children, footer, notice, onCancel, alert, cover }: SheetProps) {
  const ref = useRef<HTMLDivElement>(null);
  const headline = useId();
  const description = useId();
  const dismiss = notice && onCancel ? onCancel : onClose;

  useLayoutEffect(() => {
    const panel = ref.current!;
    const previous = document.activeElement as HTMLElement | null;
    const peers = Array.from(panel.parentElement?.children ?? [])
      .filter((x): x is HTMLElement => x !== panel && x instanceof HTMLElement && !x.inert && !x.matches('[role="status"], [aria-live]'));
    peers.forEach(x => { x.inert = true; });
    panel.focus({ preventScroll: true });
    return () => {
      peers.forEach(x => { x.inert = false; });
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);

  const confirming = Boolean(notice);
  const lastFocused = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (confirming) {
      ref.current?.querySelector<HTMLButtonElement>('[data-cancel]')?.focus();
    } else if (lastFocused.current?.isConnected) {
      lastFocused.current.focus({ preventScroll: true });
    }
  }, [confirming]);

  function handleKey(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      dismiss();
      return;
    }
    if (event.key !== 'Tab') return;
    const controls = Array.from(ref.current!.querySelectorAll<HTMLElement>(
      'button, input, textarea, select, a[href], [tabindex="0"]'
    )).filter(el => !el.matches(':disabled') && el.tabIndex >= 0 && el.getClientRects().length);
    if (!controls.length) return;
    const first = controls[0];
    const last = controls[controls.length - 1];
    const current = document.activeElement;
    if (current === ref.current || current === (event.shiftKey ? first : last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }

  const isAlert = confirming || alert;
  return (
    <div ref={ref} tabIndex={-1} role={isAlert ? 'alertdialog' : 'dialog'} aria-modal="true"
      aria-labelledby={cover ? undefined : headline} aria-label={cover ? title : undefined}
      aria-describedby={confirming ? description : undefined}
      className={`sheet-overlay${isAlert ? ' sheet-alert' : ''}${cover ? ' sheet-cover' : ''}`}
      onFocusCapture={event => { if (!confirming) lastFocused.current = event.target; }}
      onKeyDown={handleKey}
      onClick={e => { if (e.target === e.currentTarget) dismiss(); }}>
      {notice && (
        <section className="sheet-dialog sheet-notice" key="notice">
          <h2 className="hand" id={headline}>{notice.question}</h2>
          <p id={description}>{notice.detail}</p>
          <div className="sheet-actions">
            <button type="button" className="sheet-btn" data-cancel onClick={dismiss}>取消</button>
            <button type="button" className="sheet-btn sheet-danger" onClick={notice.onConfirm}>{notice.action}</button>
          </div>
        </section>
      )}
      {cover ? children : (
        <section className="sheet-dialog" hidden={confirming} key="sheet">
          <div className="sheet-dialog-head">
            <h2 className="hand" id={confirming ? undefined : headline}>{title}</h2>
            <button type="button" onClick={onClose} aria-label="关闭" className="sheet-close"><X size={20} /></button>
          </div>
          <div className="sheet-dialog-body thin-scrollbar">{children}</div>
          {footer && <div className="sheet-dialog-foot">{footer}</div>}
        </section>
      )}
    </div>
  );
}

function ExpiredSheet({ item }: { item: PhysicalAsset }) {
  const { disposeExpiredAsset, setInterceptedExpiredAsset } = useVault();
  const [confirm, setConfirm] = useState(false);
  const expiry = computeConsumableExpiry(item);
  const close = () => setInterceptedExpiredAsset(null);
  return (
    <Sheet title="过期提醒" alert onClose={close}
      notice={confirm ? {
        question: '确认已清理？',
        detail: `将「${item.name}」标记为已处理，停止到期提醒。`,
        action: '确认已清理',
        onConfirm: () => disposeExpiredAsset(item.id),
      } : undefined}
      onCancel={() => setConfirm(false)}
      footer={<div className="sheet-actions">
        <button type="button" className="sheet-btn" onClick={close}>暂不处理</button>
        <button type="button" className="sheet-btn sheet-primary" onClick={() => setConfirm(true)}>标记已清理</button>
      </div>}>
      <div className="sheet-warning">
        <img alt="" src="/icons/extra/action-expiry-guard.svg" />
        <strong className="sheet-red hand">已过期 {Math.abs(expiry?.daysRemaining ?? 0)} 天，请勿取用</strong>
        <p>{item.name}</p>
      </div>
      <dl className="sheet-facts">
        <div><dt>存放位置</dt><dd>{item.location.room} · {item.location.container}</dd></div>
        <div><dt>生产日期</dt><dd>{item.productionDate}（保质期 {item.shelfLifeDays} 天）</dd></div>
        <div><dt>到期日</dt><dd className="sheet-red">{expiry?.expiryDateStr}</dd></div>
      </dl>
    </Sheet>
  );
}

function AssetSheet({ item }: { item: PhysicalAsset }) {
  const { updateAssetStatus, updateAssetLocation, deleteAsset, attemptTakeOutAsset, setSelectedAsset } = useVault();
  const [editing, setEditing] = useState(false);
  const [room, setRoom] = useState(item.location.room);
  const [place, setPlace] = useState(item.location.container);
  const [notice, setNotice] = useState<Notice>();
  const close = () => setSelectedAsset(null);
  const expiry = computeConsumableExpiry(item);
  const dirty = editing && (room !== item.location.room || place !== item.location.container);
  const remove = () => setNotice({
    question: '删除这件物品？',
    detail: `删除后无法恢复「${item.name}」的档案和存放记录。`,
    action: '确认删除',
    onConfirm: () => deleteAsset(item.id),
  });
  const requestClose = () => {
    if (!dirty) return close();
    setNotice({
      question: '放弃修改？', detail: '新的存放位置还没有保存。', action: '放弃修改', onConfirm: close,
    });
  };
  const takeOut = () => {
    if (expiry?.state === 'expired') return attemptTakeOutAsset(item);
    setNotice({
      question: '确认已取用？',
      detail: `「${item.name}」共 ${item.quantity} 件，将全部标记为已用完。`,
      action: '确认取用',
      onConfirm: () => attemptTakeOutAsset(item),
    });
  };
  const used = item.status === 'consumed';
  return (
    <Sheet title="物品详情" onClose={requestClose} notice={notice} onCancel={() => setNotice(undefined)}
      footer={editing ? <div className="sheet-actions">
        <button className="sheet-btn" type="button" onClick={() => {
          setRoom(item.location.room);
          setPlace(item.location.container);
          setEditing(false);
        }}>取消</button>
        <button className="sheet-btn sheet-primary" type="submit" form={`room-${item.id}`} disabled={!place.trim()}>保存位置</button>
      </div> : <div className="sheet-actions">
        <button className="sheet-btn sheet-remove" type="button" onClick={remove}><Trash2 size={16} />删除档案</button>
        {item.isConsumable && !used ?
          <button className="sheet-btn sheet-primary" type="button" onClick={takeOut}>
            {expiry?.state === 'expired' ? '处理过期物品' : '取用并核对日期'}
          </button> :
          <button type="button" className="sheet-btn sheet-primary" onClick={close}>完成</button>}
      </div>}>
      <div className="sheet-intro">
        <AssetIconBadge iconKey={item.iconKey} imageDataUrl={item.imageDataUrl} size="lg" variant="fine" />
        <div>
          <small>{item.category}{item.brand ? ` · ${item.brand}` : ''}</small>
          <h3>{item.name}</h3>
        </div>
      </div>
      <dl className="sheet-values">
        <div><dt>购入单价</dt><dd>¥{item.price.toLocaleString('zh-CN')}</dd></div>
        <div><dt>数量</dt><dd>{item.quantity} 件</dd></div>
        <div><dt>{item.isConsumable ? '有效期' : '持有时间'}</dt>
          <dd className={expiry && expiry.daysRemaining <= 3 && !used ? 'sheet-red' : ''}>
            {!item.isConsumable ? `${computeHoldingDays(item.purchaseDate)} 天` :
              used ? '已处理' : !expiry ? '未填写' : expiry.daysRemaining < 0 ? `过期 ${-expiry.daysRemaining} 天`
                : expiry.daysRemaining === 0 ? '今天到期' : `剩 ${expiry.daysRemaining} 天`}
          </dd>
        </div>
      </dl>
      <div>
        <div className="sheet-place">
          <strong><MapPin size={16} />存放位置</strong>
          {!editing && (
            <button type="button" onClick={() => setEditing(true)} className="sheet-link"><PencilLine size={15} />修改位置</button>
          )}
        </div>
        {editing ?
          <form id={`room-${item.id}`} className="sheet-row sheet-room" onSubmit={e => {
            e.preventDefault();
            if (!place.trim()) return;
            if (dirty) updateAssetLocation(item.id, room, place.trim());
            setEditing(false);
          }}>
            <label>房间<select value={room} onChange={e => setRoom(e.target.value)}>
              {Array.from(new Set([...ROOMS, item.location.room])).map(r => <option key={r}>{r}</option>)}
            </select></label>
            <label>具体位置<input required value={place} onChange={e => setPlace(e.target.value)} /></label>
          </form> :
          <p className="sheet-address">{item.location.space}<span>›</span>{item.location.room}<span>›</span>{item.location.container}</p>}
      </div>
      {!item.isConsumable && <fieldset>
        <legend>使用状态</legend>
        <div className="sheet-switch">
          {([['active', '使用中'], ['idle', '闲置'], ['transferred', '已转手']] as const).map(([value, label]) =>
            <button key={value} type="button" aria-pressed={item.status === value}
              onClick={() => { if (item.status !== value) updateAssetStatus(item.id, value); }}>{label}</button>
          )}
        </div>
      </fieldset>}
      <dl className="sheet-facts">
        <div><dt>购入日期</dt><dd>{item.purchaseDate}</dd></div>
        {item.warrantyMonths != null && <div><dt>保修时长</dt><dd>{item.warrantyMonths} 个月</dd></div>}
        {expiry && <>
          <div><dt>生产日期</dt><dd>{item.productionDate}（保质期 {item.shelfLifeDays} 天）</dd></div>
          <div><dt>到期日</dt><dd>{expiry.expiryDateStr}</dd></div>
        </>}
      </dl>
      {item.notes && <p className="sheet-note">{item.notes}</p>}
    </Sheet>
  );
}

function EntitlementSheet({ item }: { item: DigitalEntitlement }) {
  const { setSelectedEntitlement, showToast, toggleCouponUsed, toggleSubAutoRenew, deleteEntitlement } = useVault();
  const [notice, setNotice] = useState<Notice>();
  const [copied, setCopied] = useState(false);
  const close = () => setSelectedEntitlement(null);
  const coupon = item.kind === 'coupon';
  const days = computeDaysUntil(item.expiryDate);
  const copy = async () => {
    if (!item.codeOrNote) return;
    try {
      await navigator.clipboard.writeText(item.codeOrNote);
      setCopied(true);
      showToast('已复制到剪贴板');
    } catch {
      showToast('无法访问剪贴板，请手动选择并复制');
    }
  };
  const remove = () => setNotice({
    question: coupon ? '删除这张卡券？' : '删除这项订阅？',
    detail: `「${item.title}」的本地记录将无法恢复。${coupon ? '' : '删除记录不会取消平台订阅。'}`,
    action: '确认删除',
    onConfirm: () => deleteEntitlement(item.id),
  });

  return (
    <Sheet title={coupon ? '卡券详情' : '订阅详情'} onClose={close} notice={notice} onCancel={() => setNotice(undefined)}
      footer={<div className="sheet-actions">
        <button type="button" className="sheet-btn sheet-remove" onClick={remove}><Trash2 size={16} />删除</button>
        {coupon ? <button type="button" className="sheet-btn sheet-primary" onClick={() => toggleCouponUsed(item.id)}>
          {item.used ? '撤销核销' : '标记已使用'}
        </button> : <button type="button" className="sheet-btn sheet-primary" onClick={() => toggleSubAutoRenew(item.id)}>
          {item.autoRenew ? '标记到期不续' : '标记自动续费'}
        </button>}
      </div>}>
      <div className="sheet-ticket">
        <small>{item.platform}</small>
        <h3>{item.title}</h3>
        <div className="sheet-ticket-value">
          <div>
            <b>¥{item.amount}</b>
            {item.billingCycle && <span> / {item.billingCycle.replace('付', '')}</span>}
            {item.minSpend != null && <small>满 ¥{item.minSpend} 可用</small>}
          </div>
          <div className={days <= item.remindBeforeDays && !item.used ? 'sheet-red' : ''}>
            <strong>{item.used ? '已核销' : days < 0 ? '已过期' : days === 0 ? '今天到期' : `剩余 ${days} 天`}</strong>
            <small>{item.expiryDate} 到期</small>
          </div>
        </div>
      </div>
      <dl className="sheet-facts">
        <div><dt>到期提醒</dt><dd>提前 {item.remindBeforeDays} 天</dd></div>
        {!coupon && <div><dt>续费标记</dt><dd>{item.autoRenew ? '自动续费' : '到期不续'}</dd></div>}
      </dl>
      {item.codeOrNote && <div className="sheet-copy">
        <div><small>{coupon ? '券码与说明' : '说明'}</small><p>{item.codeOrNote}</p></div>
        <button type="button" className="sheet-link" onClick={copy}>
          {copied ? <><Check size={16} />已复制</> : <><Copy size={16} />复制</>}
        </button>
      </div>}
      {!coupon && <p className="sheet-note">续费标记仅用于记录。实际扣款设置请在订阅平台修改。</p>}
    </Sheet>
  );
}

export const ModalsAndOverlays: React.FC = () => {
  const { selectedAsset, selectedEntitlement, interceptedExpiredAsset, isPrivacyShieldPreview, setIsPrivacyShieldPreview } = useVault();
  if (isPrivacyShieldPreview) {
    const close = () => setIsPrivacyShieldPreview(false);
    return (
      <Sheet title="防窥预览" cover onClose={close}>
        <button type="button" onClick={close} className="sheet-shield">
          <XiaoCangVaultLock className="w-40 h-40" tone="light" />
          <strong className="hand">已遮住私人内容</strong>
          <span>防窥效果预览</span>
          <span>轻触屏幕返回</span>
        </button>
      </Sheet>
    );
  }
  if (interceptedExpiredAsset) return <ExpiredSheet key={interceptedExpiredAsset.id} item={interceptedExpiredAsset} />;
  if (selectedAsset) return <AssetSheet key={selectedAsset.id} item={selectedAsset} />;
  if (selectedEntitlement) return <EntitlementSheet key={selectedEntitlement.id} item={selectedEntitlement} />;
  return null;
};


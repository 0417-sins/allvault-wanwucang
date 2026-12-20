import React, { useEffect, useId, useRef, useState } from 'react';
import { Camera, Check, ChevronRight, Link2, MapPin, ScanLine, Sparkles, Ticket, X } from 'lucide-react';
import { useVault } from '../../context/VaultContext';
import { offsetDateString } from '../../data/seedData';
import type { BookmarkPlatform, PhysicalAsset } from '../../types/vault';
import { AssetIconBadge } from './AssetIconBadge';
import { ROOMS, Sheet } from './ModalsAndOverlays';

type EntityType = 'asset' | 'consumable' | 'entitlement' | 'bookmark' | 'credential';

const AI_VISION_PRESETS = [
  {
    id: 'ai-milk',
    badge: '食品效期识别',
    label: '光明致优鲜牛奶',
    isConsumable: true,
    name: '光明致优巴氏鲜牛奶 780ml',
    category: '食品生鲜' as const,
    brand: '光明',
    room: '厨房',
    container: '冰箱冷藏室上层隔板',
    price: 24.5,
    productionDate: offsetDateString(-10),
    shelfLifeDays: 15,
    iconKey: 'milk',
    accentGradient: '',
    notes: '演示样本 · 牛奶包装',
  },
  {
    id: 'ai-kb',
    badge: '数码器物识图',
    label: '无线机械键盘',
    isConsumable: false,
    name: '无线客制化铝坨坨机械键盘',
    category: '数码硬件' as const,
    brand: '客制化',
    room: '书房',
    container: '升降桌主工位抽拉托盘',
    price: 899,
    warrantyMonths: 12,
    iconKey: 'laptop',
    accentGradient: '',
    notes: '演示样本 · 机械键盘',
  },
  {
    id: 'ai-med',
    badge: '药盒效期识别',
    label: '氯雷他定片',
    isConsumable: true,
    name: '氯雷他定抗过敏片 (12片装)',
    category: '常备医药' as const,
    brand: '常备药',
    room: '客厅',
    container: '电视柜下层医药急救箱',
    price: 36,
    productionDate: offsetDateString(-120),
    shelfLifeDays: 730,
    iconKey: 'pill',
    accentGradient: '',
    notes: '演示样本 · 药盒包装',
  },
];

const AI_SHARE_SAMPLES = [
  {
    label: '抖音瑜伽跟练口令',
    raw: '7.48 复制打开抖音，看看【林老师每日普拉提】的早安唤醒：15分钟改善圆肩驼背流瑜伽跟练 https://v.douyin.com/iY8xDemo/',
  },
  {
    label: '小红书极简收纳笔记',
    raw: '69 【租房党必看！百元搞定厨房冰箱分格保鲜与过期标签法】复制本条信息打开小红书 https://xhslink.com/a/9kDemo',
  },
];


const TYPES = [
  ['asset', '实物', 'items/item-package'],
  ['consumable', '食药', 'items/item-milk'],
  ['entitlement', '卡券', 'nav/nav-digital-active'],
  ['bookmark', '收藏', 'extra/media-note'],
  ['credential', '账号', 'nav/nav-profile-active'],
] as const;

const SAMPLES = [
  { kind: 'coupon', title: '城市餐饮百货满减消费券', platform: '云闪付/微信', amount: 50, days: 4, note: '满 150 减 50' },
  { kind: 'subscription', title: '音乐会员连续包月订阅', platform: '音频平台', amount: 11, days: 6, note: '每月自动续费' },
] as const;

const platforms: BookmarkPlatform[] = ['抖音', '小红书', 'B站', '知乎', '飞书/网盘'];

function parseLink(text: string) {
  const platform: BookmarkPlatform =
    /小红书|xhslink|xiaohongshu/i.test(text) ? '小红书' :
    /bilibili|b23\.tv|B站|哔哩/i.test(text) ? 'B站' :
    /知乎|zhihu/i.test(text) ? '知乎' :
    /飞书|feishu|网盘|pan\.baidu/i.test(text) ? '飞书/网盘' : '抖音';
  const yoga = /普拉提|瑜伽/.test(text);
  const tags = yoga ? ['瑜伽健身', '体态改善', '晨间跟练'] :
    /收纳|冰箱/.test(text) ? ['空间收纳', '厨房保鲜', '生活技巧'] : ['待学清单'];
  const title = text === AI_SHARE_SAMPLES[0].raw ? '早安唤醒：15分钟改善圆肩驼背流瑜伽跟练' :
    text.match(/【([^】]+)】/)?.[1] || text.replace(/https?:\/\/\S+/g, '').trim().slice(0, 68) || '新收藏';
  const sourceUrl = text.match(/https?:\/\/[^\s]+/i)?.[0];
  return { title, platform, tags, sourceUrl };
}

function mediaType(platform: BookmarkPlatform) {
  switch (platform) {
    case '小红书': return '图文笔记';
    case '飞书/网盘': return 'PDF/文档';
    case '知乎': return '深度长文';
    default: return '视频课程';
  }
}

function guessIcon(name: string, category: PhysicalAsset['category']) {
  if (category === '食品生鲜') return 'milk';
  if (category === '常备医药') return 'pill';
  if (category === '重要证件') return 'shield';
  if (/伞/.test(name)) return 'umbrella';
  if (category === '穿搭户外') return 'shirt';
  if (/耳机|headphone/i.test(name)) return 'headphones';
  if (/充电|数据线|快充线|type-c|usb/i.test(name)) return 'cable';
  if (/电脑|笔记本|book|laptop/i.test(name)) return 'laptop';
  if (/咖啡|杯/.test(name)) return 'coffee';
  if (/筋膜枪/.test(name)) return 'sparkles';
  return 'package';
}

// Store a thumbnail, not a full-resolution camera file, in the local record.
async function thumbnail(file: File) {
  const src = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = src;
    await image.decode();
    const ratio = Math.min(1, 600 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.8);
  } finally {
    URL.revokeObjectURL(src);
  }
}

export const QuickCaptureSheet: React.FC = () => {
  const { isCaptureOpen, captureInitialMode, captureInitialType, capturePrefillKeyword } = useVault();
  if (!isCaptureOpen) return null;
  return <Capture key={`${captureInitialMode}-${captureInitialType}-${capturePrefillKeyword}`} />;
};

function Capture() {
  const {
    captureInitialMode, captureInitialType, capturePrefillKeyword, closeCaptureSheet,
    isProPlan, setIsProPlan, findDuplicateAssets, addPhysicalAsset, addEntitlement, addBookmark, addCredential,
  } = useVault();
  const [mode, setMode] = useState(captureInitialMode);
  const [type, setType] = useState<EntityType>(captureInitialType);
  const [discard, setDiscard] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [photo, setPhoto] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const picker = useRef<HTMLInputElement>(null);
  const formId = useId();

  const [name, setName] = useState(capturePrefillKeyword);
  const [itemCategory, setItemCategory] = useState<PhysicalAsset['category']>('数码硬件');
  const [foodCategory, setFoodCategory] = useState<PhysicalAsset['category']>('食品生鲜');
  const [room, setRoom] = useState(captureInitialType === 'consumable' ? '厨房' : '书房');
  const [place, setPlace] = useState('');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [purchase, setPurchase] = useState(offsetDateString(0));
  const [production, setProduction] = useState('');
  const [shelfDays, setShelfDays] = useState('');
  const [notes, setNotes] = useState('');

  const [kind, setKind] = useState<'coupon' | 'subscription'>('coupon');
  const [title, setTitle] = useState('');
  const [platform, setPlatform] = useState('');
  const [amount, setAmount] = useState('');
  const [expires, setExpires] = useState('');
  const [leadTime, setLeadTime] = useState<3 | 7 | 14>(3);
  const [cycle, setCycle] = useState<'月付' | '季付' | '年付'>('月付');
  const [code, setCode] = useState('');
  const [bookmark, setBookmark] = useState('');
  const [site, setSite] = useState<BookmarkPlatform>('抖音');
  const [tags, setTags] = useState('');
  const [url, setUrl] = useState('');
  const [service, setService] = useState('');
  const [account, setAccount] = useState('');
  const [secret, setSecret] = useState('');

  const [ai, setAi] = useState<'vision' | 'coupon' | 'link'>(
    captureInitialType === 'entitlement' ? 'coupon' : captureInitialType === 'bookmark' ? 'link' : 'vision'
  );
  const [preset, setPreset] = useState<(typeof AI_VISION_PRESETS)[number]>();
  const [scanning, setScanning] = useState(false);
  const [sharedText, setSharedText] = useState(AI_SHARE_SAMPLES[0].raw);
  const [parsed, setParsed] = useState<ReturnType<typeof parseLink>>();
  useEffect(() => {
    if (!scanning) return;
    const t = window.setTimeout(() => setScanning(false), 550);
    return () => window.clearTimeout(t);
  }, [scanning]);

  const physical = type === 'asset' || type === 'consumable';
  const food = type === 'consumable';
  const coupon = kind === 'coupon';
  const duplicates = physical && mode === 'free' ? findDuplicateAssets(name) : [];
  const category = food ? foodCategory : itemCategory;
  const close = () => dirty ? setDiscard(true) : closeCaptureSheet();
  const submitLabel = duplicates.length ? '仍然入库' : physical ? '确认入库' :
    type === 'credential' ? '保存演示账号' : type === 'entitlement' ? coupon ? '保存卡券' : '保存订阅' : '保存收藏';

  async function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setLoading(true);
    setPhotoError('');
    try {
      const data = await thumbnail(file);
      setPhoto(data);
      if (mode === 'pro') {
        setMode('free');
        setType('asset');
        setName(prev => prev || file.name.replace(/\.[^.]+$/, ''));
      }
      setDirty(true);
    } catch {
      setPhotoError('这张照片无法读取，请换一张。');
    } finally {
      setLoading(false);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    if (physical) {
      addPhysicalAsset({
        name: name.trim(), category, isConsumable: food,
        location: { space: '我的家', room, container: place.trim() || '未指定位置' },
        price: Number(price), purchaseDate: purchase,
        productionDate: food ? production : undefined, shelfLifeDays: food ? Number(shelfDays) : undefined,
        status: 'active', quantity: Number(quantity), iconKey: guessIcon(name, category),
        accentGradient: '', imageDataUrl: photo, notes: notes.trim() || undefined,
      });
    } else if (type === 'entitlement') {
      addEntitlement({
        kind, title: title.trim(), platform: platform.trim() || '通用平台', amount: Number(amount),
        billingCycle: coupon ? undefined : cycle, expiryDate: expires, remindBeforeDays: leadTime,
        autoRenew: !coupon, used: false, codeOrNote: code.trim() || undefined, accentGradient: '',
      });
    } else if (type === 'bookmark') {
      const list = [...new Set(tags.split(/[,，\s#]+/).filter(Boolean))];
      addBookmark({
        title: bookmark.trim(), platform: site, contentType: mediaType(site),
        tags: list.length ? list : ['待学清单'], summary: '', sourceUrl: url.trim() || undefined,
        savedDaysAgo: 0, durationOrSize: '手动收藏', studied: false, remindStudy: true, accentGradient: '',
      });
    } else {
      addCredential({
        serviceName: service.trim(), category: '核心通行证', account: account.trim(),
        secretPassword: secret || 'DEMO-ONLY', twoFactorEnabled: false, updatedAt: offsetDateString(0), accentGradient: '',
      });
    }
    closeCaptureSheet();
  }

  function savePreset(p: (typeof AI_VISION_PRESETS)[number]) {
    addPhysicalAsset({
      name: p.name, category: p.category, isConsumable: p.isConsumable, brand: p.brand,
      location: { space: '我的家', room: p.room, container: p.container },
      price: p.price, purchaseDate: offsetDateString(0), productionDate: p.productionDate,
      shelfLifeDays: p.shelfLifeDays, warrantyMonths: p.warrantyMonths, iconKey: p.iconKey,
      quantity: 1, status: 'active', accentGradient: '', notes: p.notes,
    });
    closeCaptureSheet();
  }

  function saveSample(s: (typeof SAMPLES)[number]) {
    addEntitlement({
      kind: s.kind, title: s.title, platform: s.platform, amount: s.amount,
      billingCycle: s.kind === 'subscription' ? '月付' : undefined,
      minSpend: s.kind === 'coupon' ? 150 : undefined, expiryDate: offsetDateString(s.days),
      remindBeforeDays: 3, autoRenew: s.kind === 'subscription', used: false,
      codeOrNote: s.note, accentGradient: '',
    });
    closeCaptureSheet();
  }

  function saveLink() {
    if (!parsed) return;
    addBookmark({
      ...parsed, contentType: mediaType(parsed.platform), summary: '', savedDaysAgo: 0,
      durationOrSize: '口令收藏', studied: false, remindStudy: true, accentGradient: '',
    });
    closeCaptureSheet();
  }

  const footer = mode === 'free' ? (
    <button type="submit" disabled={loading} form={formId} className="sheet-btn sheet-primary sheet-wide">
      <Check size={17} />{submitLabel}
    </button>
  ) : !isProPlan ? (
    <button type="button" className="sheet-btn sheet-primary sheet-wide" onClick={() => setIsProPlan(true)}>免费体验专业版</button>
  ) : ai === 'vision' && preset && !scanning ? (
    <button type="button" className="sheet-btn sheet-primary sheet-wide" onClick={() => savePreset(preset)}>确认样本入库</button>
  ) : ai === 'link' ? (
    <button type="button" className="sheet-btn sheet-primary sheet-wide" disabled={!sharedText.trim() || scanning}
      onClick={() => {
        if (parsed) return saveLink();
        setParsed(parseLink(sharedText));
        setScanning(true);
      }}>{scanning ? '解析中…' : parsed ? '保存收藏' : '解析口令'}</button>
  ) : undefined;

  return (
    <Sheet title="新增记录" onClose={close} footer={footer} onCancel={() => setDiscard(false)}
      notice={discard ? {
        question: '放弃本次录入？', detail: '已填写的内容还没有保存。', action: '放弃录入', onConfirm: closeCaptureSheet,
      } : undefined}>
      <div className="sheet-switch" role="group" aria-label="录入方式">
        <button type="button" aria-pressed={mode === 'free'} onClick={() => setMode('free')}>手动录入</button>
        <button type="button" aria-pressed={mode === 'pro'} onClick={() => setMode('pro')}>
          <Sparkles size={16} />智能录入 · 演示
        </button>
      </div>
      <input type="file" accept="image/*" ref={picker} onChange={handlePhoto} hidden />
      {mode === 'free' ? (
        <form id={formId} className="sheet-compose" onSubmit={submit} onChange={() => setDirty(true)} autoComplete="off">
          <div className="sheet-types" role="group" aria-label="记录类型">
            {TYPES.map(([id, label, icon]) => (
              <button type="button" key={id} aria-pressed={type === id} onClick={() => {
                if (id === 'consumable' && type !== id && !dirty) setRoom('厨房');
                if (id === 'asset' && type !== id && !dirty) setRoom('书房');
                setType(id);
              }}><img src={`/icons/${icon}.svg`} alt="" />{label}</button>
            ))}
          </div>
          {physical && <>
            <div className="sheet-photo">
              <label>物品名称<input required pattern=".*\S.*" value={name} onChange={e => setName(e.target.value)}
                placeholder={food ? '例如，鲜牛奶 750 ml' : '例如，降噪耳机'} /></label>
              <button type="button" className="sheet-btn" onClick={() => picker.current?.click()} disabled={loading}>
                {photo ? <img src={photo} alt="" /> : <Camera size={18} />}
                {loading ? '读取中' : photo ? '更换' : '配图'}
              </button>
              {photo && <button type="button" className="sheet-close" aria-label="移除配图" onClick={() => setPhoto(undefined)}><X size={16} /></button>}
            </div>
            {photoError && <p role="alert" className="sheet-red">{photoError}</p>}
            {type === 'asset' && !duplicates.length && <div className="sheet-examples">试试
              {['快充线', '折叠伞', '降噪耳机'].map(sample => (
                <button key={sample} type="button" onClick={() => { setName(sample); setDirty(true); }}>{sample}</button>
              ))}
            </div>}
            {duplicates.length > 0 && (
              <div className="sheet-note sheet-warn" role="status">
                <strong>已有 {duplicates.length} 条相似记录</strong>
                {duplicates.slice(0, 2).map(d => <p key={d.id}><MapPin size={14} />{d.name} ×{d.quantity} · {d.location.room} / {d.location.container}</p>)}
              </div>
            )}
            <div className="sheet-row">
              <label>分类<select value={category} onChange={e => (food ? setFoodCategory : setItemCategory)(e.target.value as PhysicalAsset['category'])}>
                {(food ? ['食品生鲜', '常备医药'] : ['数码硬件', '生活器物', '穿搭户外', '重要证件']).map(c => <option key={c}>{c}</option>)}
              </select></label>
              <label>存放房间<select value={room} onChange={e => setRoom(e.target.value)}>
                {ROOMS.map(r => <option key={r}>{r}</option>)}
              </select></label>
            </div>
            <label>具体位置<input value={place} onChange={e => setPlace(e.target.value)}
              placeholder={food ? '例如，冰箱冷藏室上层' : '例如，书桌右侧第二个抽屉'} /></label>
            {food && <div className="sheet-row sheet-date">
              <label>生产日期<input type="date" required value={production} max={offsetDateString(0)} onChange={e => setProduction(e.target.value)} /></label>
              <label>保质期（天）<input type="number" required min="1" max="36500" inputMode="numeric" value={shelfDays} onChange={e => setShelfDays(e.target.value)} placeholder="15" /></label>
            </div>}
            <div className="sheet-row">
              <label>购入单价（元）<input type="number" min="0" step="0.01" inputMode="decimal" value={price} onChange={e => setPrice(e.target.value)} placeholder="0.00" /></label>
              <label>数量<input type="number" min="1" required inputMode="numeric" value={quantity} onChange={e => setQuantity(e.target.value)} /></label>
            </div>
            <details>
              <summary>购入日期与备注</summary>
              <label>购入日期<input required type="date" value={purchase} max={offsetDateString(0)} onChange={e => setPurchase(e.target.value)} /></label>
              <label>备注<textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} placeholder="补充一点细节…" /></label>
            </details>
          </>}
          {type === 'entitlement' && <>
            <div className="sheet-switch" role="group" aria-label="权益类型">
              <button type="button" aria-pressed={coupon} onClick={() => setKind('coupon')}>优惠券</button>
              <button type="button" aria-pressed={!coupon} onClick={() => setKind('subscription')}>会员订阅</button>
            </div>
            <label>{coupon ? '卡券名称' : '订阅名称'}<input required pattern=".*\S.*" value={title} onChange={e => setTitle(e.target.value)} placeholder={coupon ? '例如，周末满 39 减 15' : '例如，视频会员月卡'} /></label>
            <div className="sheet-row">
              <label>平台<input value={platform} onChange={e => setPlatform(e.target.value)} placeholder="平台名称" /></label>
              <label>{coupon ? '面额' : '费用'}（元）<input type="number" inputMode="decimal" required min="0" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" /></label>
            </div>
            <div className="sheet-row sheet-date">
              <label>{coupon ? '到期日' : '下次续费日'}<input type="date" required value={expires} onChange={e => setExpires(e.target.value)} /></label>
              <label>提前提醒<select value={leadTime} onChange={e => setLeadTime(Number(e.target.value) as 3 | 7 | 14)}>
                {[3, 7, 14].map(d => <option key={d} value={d}>{d} 天</option>)}
              </select></label>
            </div>
            {!coupon && <label>付费周期<select value={cycle} onChange={e => setCycle(e.target.value as typeof cycle)}>
              {['月付', '季付', '年付'].map(c => <option key={c}>{c}</option>)}
            </select></label>}
            <label>{coupon ? '券码与说明' : '备注'}<input value={code} onChange={e => setCode(e.target.value)} placeholder="选填" /></label>
          </>}
          {type === 'bookmark' && <>
            <label>收藏标题<input required pattern=".*\S.*" value={bookmark} onChange={e => setBookmark(e.target.value)} placeholder="例如，晨间瑜伽课" /></label>
            <label>来源平台<select value={site} onChange={e => setSite(e.target.value as BookmarkPlatform)}>
              {platforms.map(p => <option key={p}>{p}</option>)}
            </select></label>
            <label>原文链接<input type="url" pattern="https?://.+" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://…" /></label>
            <label>标签<input value={tags} onChange={e => setTags(e.target.value)} placeholder="用逗号或空格分隔" /></label>
          </>}
          {type === 'credential' && <>
            <p className="sheet-note sheet-warn" role="note">仅供演示。数据以明文保存在当前设备，请勿填写真实账号和密码。</p>
            <label>网站或应用<input required pattern=".*\S.*" value={service} onChange={e => setService(e.target.value)} placeholder="演示应用" /></label>
            <label>演示账号<input required pattern=".*\S.*" value={account} onChange={e => setAccount(e.target.value)} placeholder="demo@example.com" /></label>
            <label>演示密码<input type="password" autoComplete="new-password" value={secret} onChange={e => setSecret(e.target.value)} placeholder="留空使用示例密码" /></label>
          </>}
        </form>
      ) : !isProPlan ? (
        <div className="sheet-warning">
          <img alt="" src="/icons/extra/action-scan-pack.svg" />
          <strong className="hand">试试智能录入</strong>
          <p>使用内置样本体验识物、卡券录入和分享口令解析。</p>
        </div>
      ) : (
        <>
          <div className="sheet-methods" role="group" aria-label="演示场景">
            {([['vision', '识物', ScanLine], ['coupon', '卡券', Ticket], ['link', '口令', Link2]] as const).map(([id, label, Icon]) => (
              <button key={id} type="button" aria-pressed={ai === id} onClick={() => setAi(id)}>
                <Icon size={17} />{label}
              </button>
            ))}
          </div>
          {ai === 'vision' && <>
            <p className="sheet-note">选择样本体验识别流程。自己的照片可作为配图，需手动核对并填写信息。</p>
            <div className="sheet-samples">
              {AI_VISION_PRESETS.map(p => (
                <button type="button" key={p.id} disabled={scanning} aria-pressed={preset?.id === p.id}
                  onClick={() => { setPreset(p); setScanning(true); }}>
                  <AssetIconBadge size="sm" iconKey={p.iconKey} />
                  <span>{p.label}<small>{p.badge}</small></span>
                  {preset?.id === p.id ? <Check size={17} /> : <ChevronRight size={17} />}
                </button>
              ))}
            </div>
            {preset && <div className="sheet-note" role="status">
              {scanning ? '正在读取示例…' : <>
                <strong>{preset.name} · ¥{preset.price}</strong>
                <p>{preset.room} / {preset.container}</p>
                {preset.isConsumable && <p>生产日期 {preset.productionDate} · 保质期 {preset.shelfLifeDays} 天</p>}
              </>}
            </div>}
            <button type="button" className="sheet-btn" disabled={loading} onClick={() => picker.current?.click()}>
              <Camera size={18} />{loading ? '读取中' : '用自己的照片录入'}
            </button>
            {photoError && <p role="alert" className="sheet-red">{photoError}</p>}
          </>}
          {ai === 'coupon' && <>
            <p className="sheet-note">从以下示例账单中选择一条，保存后会提前 3 天在应用内提醒。</p>
            <div className="sheet-samples">
              {SAMPLES.map(s => <button type="button" key={s.kind} onClick={() => saveSample(s)}>
                <span>{s.title}<small>{s.platform} · ¥{s.amount} · {s.days} 天后到期</small></span>
                <strong>录入</strong>
              </button>)}
            </div>
          </>}
          {ai === 'link' && <>
            <div className="sheet-examples">
              {AI_SHARE_SAMPLES.map(s => <button key={s.label} type="button" onClick={() => {
                setSharedText(s.raw);
                setParsed(undefined);
                setScanning(false);
              }}>{s.label}</button>)}
            </div>
            <label>分享文本或链接<textarea rows={4} value={sharedText} onChange={e => {
              setSharedText(e.target.value);
              setParsed(undefined);
              setScanning(false);
              setDirty(true);
            }} placeholder="粘贴抖音、小红书、B站或知乎的分享文本…" /></label>
            {parsed && !scanning && <div className="sheet-note" role="status">
              <strong>{parsed.platform} · {parsed.title}</strong>
              <p>{parsed.tags.map(t => '#' + t).join('　')}</p>
            </div>}
          </>}
        </>
      )}
    </Sheet>
  );
}


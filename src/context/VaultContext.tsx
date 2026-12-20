import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  AppTabId,
  AssetsSubTab,
  CrossPlatformBookmark,
  DigitalEntitlement,
  DigitalSubTab,
  GuidedScenarioId,
  PhysicalAsset,
  SyncQueueItem,
  VaultCredential,
} from '../types/vault';
import {
  createSeedAssets,
  createSeedBookmarks,
  createSeedCredentials,
  createSeedEntitlements,
} from '../data/seedData';

const STORAGE_KEY = 'allvault_wanwucang_v2_state';

export interface ExpiryMeta {
  daysRemaining: number;
  expiryDateStr: string;
  progressPercent: number;
  state: 'expired' | 'urgent' | 'soon' | 'safe';
}

export function computeConsumableExpiry(asset: PhysicalAsset): ExpiryMeta | null {
  if (!asset.isConsumable || !asset.productionDate || !asset.shelfLifeDays) {
    return null;
  }
  const prod = new Date(asset.productionDate + 'T12:00:00');
  const expiry = new Date(prod);
  expiry.setDate(expiry.getDate() + asset.shelfLifeDays);

  const now = new Date();
  now.setHours(12, 0, 0, 0);

  const diffMs = expiry.getTime() - now.getTime();
  const daysRemaining = Math.round(diffMs / (1000 * 60 * 60 * 24));
  const yyyy = expiry.getFullYear();
  const mm = String(expiry.getMonth() + 1).padStart(2, '0');
  const dd = String(expiry.getDate()).padStart(2, '0');
  const expiryDateStr = `${yyyy}-${mm}-${dd}`;

  const ratio = Math.max(0, Math.min(100, Math.round((daysRemaining / asset.shelfLifeDays) * 100)));
  let state: ExpiryMeta['state'] = 'safe';
  if (daysRemaining < 0) state = 'expired';
  else if (daysRemaining <= 3) state = 'urgent';
  else if (daysRemaining <= 7) state = 'soon';

  return {
    daysRemaining,
    expiryDateStr,
    progressPercent: ratio,
    state,
  };
}

export function computeDaysUntil(dateStr: string): number {
  const target = new Date(dateStr + 'T12:00:00');
  const now = new Date();
  now.setHours(12, 0, 0, 0);
  return Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function computeHoldingDays(purchaseDate: string): number {
  const bought = new Date(purchaseDate + 'T12:00:00');
  const now = new Date();
  now.setHours(12, 0, 0, 0);
  return Math.max(1, Math.round((now.getTime() - bought.getTime()) / (1000 * 60 * 60 * 24)));
}

interface PersistedData {
  assets: PhysicalAsset[];
  entitlements: DigitalEntitlement[];
  bookmarks: CrossPlatformBookmark[];
  credentials: VaultCredential[];
  isProPlan: boolean;
  isOfflineMode: boolean;
  syncQueue: SyncQueueItem[];
  lastSyncedAt: string;
  biometricEnabled: boolean;
  privacyBlurShieldEnabled: boolean;
}

interface VaultContextValue extends PersistedData {
  // Navigation & Presentation State
  activeTab: AppTabId;
  setActiveTab: (tab: AppTabId) => void;
  assetsSubTab: AssetsSubTab;
  setAssetsSubTab: (sub: AssetsSubTab) => void;
  digitalSubTab: DigitalSubTab;
  setDigitalSubTab: (sub: DigitalSubTab) => void;
  assetSearchQuery: string;
  setAssetSearchQuery: (q: string) => void;
  bookmarkSearchQuery: string;
  setBookmarkSearchQuery: (q: string) => void;

  // Sheets & Modals
  isCaptureOpen: boolean;
  captureInitialMode: 'free' | 'pro';
  captureInitialType: 'asset' | 'consumable' | 'entitlement' | 'bookmark' | 'credential';
  capturePrefillKeyword: string;
  openCaptureSheet: (opts?: {
    mode?: 'free' | 'pro';
    type?: 'asset' | 'consumable' | 'entitlement' | 'bookmark' | 'credential';
    prefillKeyword?: string;
  }) => void;
  closeCaptureSheet: () => void;

  selectedAsset: PhysicalAsset | null;
  setSelectedAsset: (asset: PhysicalAsset | null) => void;
  selectedEntitlement: DigitalEntitlement | null;
  setSelectedEntitlement: (ent: DigitalEntitlement | null) => void;
  interceptedExpiredAsset: PhysicalAsset | null;
  setInterceptedExpiredAsset: (asset: PhysicalAsset | null) => void;

  // Vault Security State
  isVaultUnlocked: boolean;
  setIsVaultUnlocked: (v: boolean) => void;
  isPrivacyShieldPreview: boolean;
  setIsPrivacyShieldPreview: (v: boolean) => void;

  // Actions
  addPhysicalAsset: (item: Omit<PhysicalAsset, 'id'>) => void;
  updateAssetStatus: (id: string, status: PhysicalAsset['status']) => void;
  updateAssetLocation: (id: string, room: string, container: string) => void;
  deleteAsset: (id: string) => void;
  attemptTakeOutAsset: (asset: PhysicalAsset) => void;
  disposeExpiredAsset: (id: string) => void;
  findDuplicateAssets: (candidateName: string) => PhysicalAsset[];

  addEntitlement: (item: Omit<DigitalEntitlement, 'id'>) => void;
  toggleCouponUsed: (id: string) => void;
  toggleSubAutoRenew: (id: string) => void;
  deleteEntitlement: (id: string) => void;

  addBookmark: (item: Omit<CrossPlatformBookmark, 'id'>) => void;
  toggleBookmarkStudied: (id: string) => void;
  toggleBookmarkReminder: (id: string) => void;
  deleteBookmark: (id: string) => void;

  addCredential: (item: Omit<VaultCredential, 'id'>) => void;
  deleteCredential: (id: string) => void;

  // Settings & Local-First Sync
  setIsProPlan: (v: boolean) => void;
  toggleOfflineMode: () => void;
  flushSyncQueueNow: () => void;
  setBiometricEnabled: (v: boolean) => void;
  setPrivacyBlurShieldEnabled: (v: boolean) => void;
  exportEncryptedBackupJson: () => void;
  importBackupJson: (rawJson: string) => boolean;
  resetToDemoSeed: () => void;

  // Guided Portfolio Scenario Runner
  activeScenario: GuidedScenarioId;
  runGuidedScenario: (scenario: GuidedScenarioId) => void;

  // Toast
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

// Validate the shape before replacing local records, including older JSON exports.
function validBackup(value:unknown) {
  const object=(x:unknown):x is Record<string,unknown>=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const text=(...values:unknown[])=>values.every(x=>typeof x==='string');
  const option=(...values:unknown[])=>values.every(x=>x==null||typeof x==='string');
  const date=(x:unknown)=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x));
  function rows(data:unknown,check:(r:Record<string,unknown>)=>boolean){
    if(!Array.isArray(data))return false;
    const ids=new Set<string>();
    for(const row of data){
      if(!object(row)||typeof row.id!=='string'||!row.id||ids.has(row.id)||!check(row))return false;
      ids.add(row.id);
    }
    return true;
  }
  return object(value)&&
    rows(value.assets,a=>object(a.location)&&text(a.name,a.category,a.iconKey,a.status,a.location.space,a.location.room,a.location.container)&&
      Number.isFinite(a.price)&&Number.isInteger(a.quantity)&&date(a.purchaseDate)&&
      option(a.brand,a.notes,a.imageDataUrl)&&(!a.imageDataUrl||/^data:image\/(jpeg|png|webp|gif);base64,/i.test(String(a.imageDataUrl)))&&
      (!a.isConsumable||(date(a.productionDate)&&Number.isFinite(a.shelfLifeDays))))&&
    rows(value.entitlements,e=>text(e.title,e.platform,e.kind)&&date(e.expiryDate)&&Number.isFinite(e.amount)&&option(e.codeOrNote,e.billingCycle))&&
    (value.bookmarks===undefined||rows(value.bookmarks,b=>text(b.title,b.platform,b.contentType,b.summary,b.durationOrSize)&&
      option(b.sourceUrl)&&Array.isArray(b.tags)&&text(...b.tags)&&Number.isFinite(b.savedDaysAgo)))&&
    (value.credentials===undefined||rows(value.credentials,r=>text(r.serviceName,r.account,r.category,r.secretPassword,r.updatedAt)&&option(r.notes)));
}

const VaultContext = createContext<VaultContextValue | null>(null);

function loadInitialData(demo=false): PersistedData {
  const defaults: PersistedData = {
    assets: createSeedAssets(),
    entitlements: createSeedEntitlements(),
    bookmarks: createSeedBookmarks(),
    credentials: createSeedCredentials(),
    isProPlan: true,
    isOfflineMode: false,
    syncQueue: [],
    lastSyncedAt: '本机存储',
    biometricEnabled: true,
    privacyBlurShieldEnabled: true,
  };
  if (demo) return defaults;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedData>;
      if (Array.isArray(parsed.assets)) {
        return {
          ...defaults,
          ...parsed,
          assets: parsed.assets.map((a) =>
            typeof a?.name === 'string' && a.name.includes('Arc’teryx')
              ? { ...a, name: a.name.replace(/Arc’teryx/g, "Arc'teryx") }
              : a
          ),
          entitlements: Array.isArray(parsed.entitlements)
            ? parsed.entitlements.map((e) =>
                e?.platform === '喜茶 GO' || (typeof e?.title === 'string' && e.title.includes('喜茶'))
                  ? {
                      ...e,
                      platform: '山茶茶室',
                      title: e.title.replace(/喜茶/g, '山茶茶室'),
                    }
                  : e
              )
            : defaults.entitlements,
          bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : defaults.bookmarks,
          credentials: Array.isArray(parsed.credentials) ? parsed.credentials : defaults.credentials,
          syncQueue: Array.isArray(parsed.syncQueue) ? parsed.syncQueue : [],
        };
      }
    }
  } catch {
    // Fallback to fresh seed
  }
  return defaults;
}

export const VaultProvider: React.FC<{ children: React.ReactNode; demo?:boolean }> = ({ children, demo=false }) => {
  const [data, setData] = useState<PersistedData>(()=>loadInitialData(demo));

  const [activeTab, setActiveTab] = useState<AppTabId>('assets');
  const [assetsSubTab, setAssetsSubTab] = useState<AssetsSubTab>('all');
  const [digitalSubTab, setDigitalSubTab] = useState<DigitalSubTab>('entitlements');
  const [assetSearchQuery, setAssetSearchQuery] = useState('');
  const [bookmarkSearchQuery, setBookmarkSearchQuery] = useState('');

  const [isCaptureOpen, setIsCaptureOpen] = useState(false);
  const [captureInitialMode, setCaptureInitialMode] = useState<'free' | 'pro'>('free');
  const [captureInitialType, setCaptureInitialType] = useState<
    'asset' | 'consumable' | 'entitlement' | 'bookmark' | 'credential'
  >('asset');
  const [capturePrefillKeyword, setCapturePrefillKeyword] = useState('');

  const [selectedAsset, setSelectedAsset] = useState<PhysicalAsset | null>(null);
  const [selectedEntitlement, setSelectedEntitlement] = useState<DigitalEntitlement | null>(null);
  const [interceptedExpiredAsset, setInterceptedExpiredAsset] = useState<PhysicalAsset | null>(null);

  const [isVaultUnlocked, setIsVaultUnlocked] = useState(false);
  const [isPrivacyShieldPreview, setIsPrivacyShieldPreview] = useState(false);
  const [activeScenario, setActiveScenario] = useState<GuidedScenarioId>('overview');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if(demo)return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      setToastMessage('本地保存失败，请在关闭前导出备份并检查存储空间');
    }
  }, [data,demo]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 2800);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const recordMutation = (
    updater: (prev: PersistedData) => Partial<PersistedData>,
    actionLabel: string,
    targetName: string
  ) => {
    setData((prev) => {
      const nextSlice = updater(prev);
      if (prev.isOfflineMode) {
        const entry: SyncQueueItem = {
          id: `sq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          action: actionLabel,
          targetName,
        };
        return {
          ...prev,
          ...nextSlice,
          syncQueue: [entry, ...prev.syncQueue],
          lastSyncedAt: `离线缓存中（待同步 ${prev.syncQueue.length + 1} 项）`,
        };
      }
      return {
        ...prev,
        ...nextSlice,
        lastSyncedAt: `刚刚 (${new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}) · 已在本机更新`,
      };
    });
  };

  const openCaptureSheet: VaultContextValue['openCaptureSheet'] = (opts) => {
    setCaptureInitialMode(opts?.mode ?? 'free');
    setCaptureInitialType(opts?.type ?? 'asset');
    setCapturePrefillKeyword(opts?.prefillKeyword ?? '');
    setIsCaptureOpen(true);
  };

  const closeCaptureSheet = () => {
    setIsCaptureOpen(false);
    setCapturePrefillKeyword('');
  };

  const findDuplicateAssets = (candidateName: string): PhysicalAsset[] => {
    const clean = candidateName.trim().toLowerCase();
    if (clean.length < 2) return [];
    const tokens = clean
      .split(/[\s,，/、-]+/)
      .filter((t) => t.length >= 2);
    return data.assets.filter((a) => {
      if (a.status === 'consumed' || a.status === 'transferred') return false;
      const hay = `${a.name} ${a.brand ?? ''} ${a.category}`.toLowerCase();
      if (hay.includes(clean) || clean.includes(a.name.toLowerCase().slice(0, 3))) return true;
      return tokens.some((tk) => hay.includes(tk));
    });
  };

  const addPhysicalAsset = (item: Omit<PhysicalAsset, 'id'>) => {
    const newAsset: PhysicalAsset = {
      ...item,
      id: `ast-${Date.now()}`,
    };
    recordMutation(
      (prev) => ({ assets: [newAsset, ...prev.assets] }),
      item.isConsumable ? '新增食药效期档案' : '新增实物空间档案',
      item.name
    );
    showToast(
      data.isOfflineMode
        ? `已写入本地离线库：${item.name}`
        : `已归入【${item.location.room} · ${item.location.container}】`
    );
  };

  const updateAssetStatus = (id: string, status: PhysicalAsset['status']) => {
    const found = data.assets.find((a) => a.id === id);
    if (!found) return;
    recordMutation(
      (prev) => ({
        assets: prev.assets.map((a) => (a.id === id ? { ...a, status } : a)),
      }),
      '更新资产状态',
      found.name
    );
    if (selectedAsset?.id === id) {
      setSelectedAsset({ ...found, status });
    }
    showToast(`已更新「${found.name}」状态`);
  };

  const updateAssetLocation = (id: string, room: string, container: string) => {
    const found = data.assets.find((a) => a.id === id);
    if (!found) return;
    recordMutation(
      (prev) => ({
        assets: prev.assets.map((a) =>
          a.id === id ? { ...a, location: { ...a.location, room, container } } : a
        ),
      }),
      '变更存放空间位置',
      found.name
    );
    if (selectedAsset?.id === id) {
      setSelectedAsset({ ...found, location: { ...found.location, room, container } });
    }
    showToast(`位置已更新至：${room} › ${container}`);
  };

  const deleteAsset = (id: string) => {
    const found = data.assets.find((a) => a.id === id);
    recordMutation(
      (prev) => ({ assets: prev.assets.filter((a) => a.id !== id) }),
      '移除资产档案',
      found?.name ?? '物品'
    );
    if (selectedAsset?.id === id) setSelectedAsset(null);
    showToast('已从资产库移除');
  };

  const attemptTakeOutAsset = (asset: PhysicalAsset) => {
    const exp = computeConsumableExpiry(asset);
    if (exp && exp.state === 'expired') {
      // 触发核心痛点亮点：过期防呆安全拦截弹窗！
      setSelectedAsset(null);
      setInterceptedExpiredAsset(asset);
      return;
    }
    updateAssetStatus(asset.id, 'consumed');
    setSelectedAsset(null);
    showToast(`已标记取用：${asset.name}`);
  };

  const disposeExpiredAsset = (id: string) => {
    const found = data.assets.find((a) => a.id === id);
    recordMutation(
      (prev) => ({
        assets: prev.assets.map((a) => (a.id === id ? { ...a, status: 'consumed' } : a)),
      }),
      '拦截并清理过期品',
      found?.name ?? '过期物品'
    );
    setInterceptedExpiredAsset(null);
    showToast(`已移除过期记录：${found?.name ?? ''}`);
  };

  const addEntitlement = (item: Omit<DigitalEntitlement, 'id'>) => {
    const created: DigitalEntitlement = { ...item, id: `ent-${Date.now()}` };
    recordMutation(
      (prev) => ({ entitlements: [created, ...prev.entitlements] }),
      item.kind === 'coupon' ? '录入限时优惠券' : '录入会员订阅',
      item.title
    );
    showToast(`已加入到期提醒池：${item.title}`);
  };

  const toggleCouponUsed = (id: string) => {
    const target = data.entitlements.find((e) => e.id === id);
    if (!target) return;
    const nextUsed = !target.used;
    recordMutation(
      (prev) => ({
        entitlements: prev.entitlements.map((e) =>
          e.id === id ? { ...e, used: nextUsed } : e
        ),
      }),
      '核销优惠券权益',
      target.title
    );
    if (selectedEntitlement?.id === id) {
      setSelectedEntitlement({ ...target, used: nextUsed });
    }
    showToast(target.used ? '已恢复为待使用状态' : `已标记使用 · 券面额 ¥${target.amount}`);
  };

  const toggleSubAutoRenew = (id: string) => {
    const target = data.entitlements.find((e) => e.id === id);
    if (!target) return;
    const nextAutoRenew = !target.autoRenew;
    recordMutation(
      (prev) => ({
        entitlements: prev.entitlements.map((e) =>
          e.id === id ? { ...e, autoRenew: nextAutoRenew } : e
        ),
      }),
      '切换自动续费标记',
      target.title
    );
    if (selectedEntitlement?.id === id) {
      setSelectedEntitlement({ ...target, autoRenew: nextAutoRenew });
    }
    showToast(target.autoRenew ? '已标记到期不续' : '已标记自动续费');
  };

  const deleteEntitlement = (id: string) => {
    const target = data.entitlements.find((e) => e.id === id);
    recordMutation(
      (prev) => ({ entitlements: prev.entitlements.filter((e) => e.id !== id) }),
      '删除数字权益',
      target?.title ?? '权益'
    );
    if (selectedEntitlement?.id === id) {
      setSelectedEntitlement(null);
    }
    showToast('已移除该数字权益');
  };

  const addBookmark = (item: Omit<CrossPlatformBookmark, 'id'>) => {
    const created: CrossPlatformBookmark = { ...item, id: `bmk-${Date.now()}` };
    recordMutation(
      (prev) => ({ bookmarks: [created, ...prev.bookmarks] }),
      '跨平台收藏归档',
      item.title
    );
    showToast(`已归集【${item.platform}】收藏并建立检索索引`);
  };

  const toggleBookmarkStudied = (id: string) => {
    const target = data.bookmarks.find((b) => b.id === id);
    if (!target) return;
    recordMutation(
      (prev) => ({
        bookmarks: prev.bookmarks.map((b) =>
          b.id === id ? { ...b, studied: !b.studied, remindStudy: b.studied ? b.remindStudy : false } : b
        ),
      }),
      '打卡学习收藏内容',
      target.title
    );
    showToast(target.studied ? '已重新移入待学列表' : '打卡成功！收藏不再吃灰');
  };

  const toggleBookmarkReminder = (id: string) => {
    const target = data.bookmarks.find((b) => b.id === id);
    if (!target) return;
    recordMutation(
      (prev) => ({
        bookmarks: prev.bookmarks.map((b) =>
          b.id === id ? { ...b, remindStudy: !b.remindStudy } : b
        ),
      }),
      '设置防吃灰学习提醒',
      target.title
    );
    showToast(target.remindStudy ? '已关闭学习提醒' : '已开启防吃灰唤醒提醒');
  };

  const deleteBookmark = (id: string) => {
    const target = data.bookmarks.find((b) => b.id === id);
    recordMutation(
      (prev) => ({ bookmarks: prev.bookmarks.filter((b) => b.id !== id) }),
      '移除收藏内容',
      target?.title ?? '收藏'
    );
    showToast('已移除收藏条目');
  };

  const addCredential = (item: Omit<VaultCredential, 'id'>) => {
    const created: VaultCredential = { ...item, id: `crd-${Date.now()}` };
    recordMutation(
      (prev) => ({ credentials: [created, ...prev.credentials] }),
      '保存演示账号',
      item.serviceName
    );
    showToast(`已在本机保存演示账号：${item.serviceName}`);
  };

  const deleteCredential = (id: string) => {
    const target = data.credentials.find((c) => c.id === id);
    recordMutation(
      (prev) => ({ credentials: prev.credentials.filter((c) => c.id !== id) }),
      '删除演示账号',
      target?.serviceName ?? '凭证'
    );
    showToast('已删除演示账号');
  };

  const setIsProPlan = (v: boolean) => {
    setData((prev) => ({ ...prev, isProPlan: v }));
    showToast(v ? '已切换至专业版演示' : '已切换至免费版');
  };

  const toggleOfflineMode = () => {
    setData((prev) => {
      const nextOffline = !prev.isOfflineMode;
      if (!nextOffline && prev.syncQueue.length > 0) {
        showToast(`离线演示结束，已处理  ${prev.syncQueue.length} 条离线记录`);
        return {
          ...prev,
          isOfflineMode: false,
          syncQueue: [],
          lastSyncedAt: `刚刚 (${new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}) · 已清空模拟队列`,
        };
      }
      showToast(nextOffline ? '已进入离线演示' : '已退出离线演示');
      return {
        ...prev,
        isOfflineMode: nextOffline,
        lastSyncedAt: nextOffline
          ? `断网离线保护中（待同步 ${prev.syncQueue.length} 项）`
          : '本机存储',
      };
    });
  };

  const flushSyncQueueNow = () => {
    setData((prev) => ({
      ...prev,
      isOfflineMode: false,
      syncQueue: [],
      lastSyncedAt: `刚刚 (${new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}) · 模拟同步完成`,
    }));
    showToast('已完成模拟同步，记录仍保存在本机');
  };

  const setBiometricEnabled = (v: boolean) => {
    setData((prev) => ({ ...prev, biometricEnabled: v }));
    setIsVaultUnlocked(!v);
    showToast(v ? '已开启解锁演示' : '已关闭解锁演示');
  };

  const setPrivacyBlurShieldEnabled = (v: boolean) => {
    setData((prev) => ({ ...prev, privacyBlurShieldEnabled: v }));
    showToast(v ? '已开启切后台毛玻璃防窥保护' : '已关闭切后台防窥遮罩');
  };

  const exportEncryptedBackupJson = () => {
    const payload = {
      app: '万物藏 AllVault',
      schemaVersion: '1.0.0',
      encrypted: false,
      exportedAt: new Date().toISOString(),
      data,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `万物藏_AllVault_本地明文备份_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('已导出本地明文备份包 (.json)');
  };

  const importBackupJson = (rawJson: string): boolean => {
    try {
      const parsed = JSON.parse(rawJson);
      const target = parsed.data ?? parsed;
      if (validBackup(target)) {
        setData((prev) => ({
          ...prev,
          assets: target.assets,
          entitlements: target.entitlements,
          bookmarks: Array.isArray(target.bookmarks) ? target.bookmarks : prev.bookmarks,
          credentials: Array.isArray(target.credentials) ? target.credentials : prev.credentials,
          lastSyncedAt: '刚刚 · 已从本地明文备份包完整恢复',
        }));
        setIsVaultUnlocked(false);
        setAssetSearchQuery('');setBookmarkSearchQuery('');
        showToast('已从本地备份恢复记录');
        return true;
      }
      showToast('备份文件格式不匹配');
      return false;
    } catch {
      showToast('备份文件解析失败，请选择有效的 JSON 备份');
      return false;
    }
  };

  const resetToDemoSeed = () => {
    const fresh: PersistedData = {
      assets: createSeedAssets(),
      entitlements: createSeedEntitlements(),
      bookmarks: createSeedBookmarks(),
      credentials: createSeedCredentials(),
      isProPlan: true,
      isOfflineMode: false,
      syncQueue: [],
      lastSyncedAt: '已重置本机示例',
      biometricEnabled: true,
      privacyBlurShieldEnabled: true,
    };
    setData(fresh);
    setIsVaultUnlocked(false);
    setAssetSearchQuery('');
    setBookmarkSearchQuery('');
    showToast('已重置为示例数据');
  };

  // 官网与真机联动：面试官点击官网上的任一场景按钮，真机模拟器立刻自动跳转到对应亮点交互！
  const runGuidedScenario = (scenario: GuidedScenarioId) => {
    setActiveScenario(scenario);
    setIsCaptureOpen(false);
    setSelectedAsset(null);
    setSelectedEntitlement(null);
    setInterceptedExpiredAsset(null);
    setIsPrivacyShieldPreview(false);

    switch (scenario) {
      case 'overview':
        setActiveTab('insights');
        showToast('查看收纳提醒');
        break;
      case 'spatial-search':
        setActiveTab('assets');
        setAssetsSubTab('spatial');
        setAssetSearchQuery('');
        showToast('按房间查看物品');
        break;
      case 'expiry-intercept': {
        setActiveTab('assets');
        setAssetsSubTab('expiry');
        setAssetSearchQuery('');
        const expiredItem = data.assets.find((a) => {
          const m = computeConsumableExpiry(a);
          return a.status === 'active' && m?.state === 'expired';
        });
        if (expiredItem) {
          setInterceptedExpiredAsset(expiredItem);
        }
        if (!expiredItem) showToast('目前没有在用的过期物品');
        break;
      }
      case 'duplicate-guard':
        setActiveTab('assets');
        openCaptureSheet({ mode: 'free', type: 'asset', prefillKeyword: 'Type-C 快充线' });
        showToast('检查是否重复录入');
        break;
      case 'ai-capture':
        setData((prev) => ({ ...prev, isProPlan: true }));
        openCaptureSheet({ mode: 'pro', type: 'consumable' });
        showToast('已打开智能录入演示');
        break;
      case 'coupon-alert':
        setActiveTab('digital');
        setDigitalSubTab('entitlements');
        showToast('查看订阅和卡券');
        break;
      case 'yoga-bookmark':
        setActiveTab('digital');
        setDigitalSubTab('bookmarks');
        setBookmarkSearchQuery('瑜伽');
        showToast('正在搜索「瑜伽」');
        break;
      case 'faceid-vault':
        setActiveTab('digital');
        setDigitalSubTab('vault');
        setIsVaultUnlocked(false);
        showToast('体验模拟解锁');
        break;
      case 'offline-sync':
        setActiveTab('profile');
        if (!data.isOfflineMode) {
          setData((prev) => ({
            ...prev,
            isOfflineMode: true,
            syncQueue:
              prev.syncQueue.length > 0
                ? prev.syncQueue
                : [
                    {
                      id: 'sq-demo-1',
                      timestamp: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
                      action: '离线录入实物位置',
                      targetName: 'Sony SD 存储卡收纳盒',
                    },
                  ],
            lastSyncedAt: '断网离线保护中（待同步 1 项）',
          }));
        }
        showToast('已开启离线演示');
        break;
    }
  };

  const value = useMemo<VaultContextValue>(
    () => ({
      ...data,
      activeTab,
      setActiveTab,
      assetsSubTab,
      setAssetsSubTab,
      digitalSubTab,
      setDigitalSubTab,
      assetSearchQuery,
      setAssetSearchQuery,
      bookmarkSearchQuery,
      setBookmarkSearchQuery,
      isCaptureOpen,
      captureInitialMode,
      captureInitialType,
      capturePrefillKeyword,
      openCaptureSheet,
      closeCaptureSheet,
      selectedAsset,
      setSelectedAsset,
      selectedEntitlement,
      setSelectedEntitlement,
      interceptedExpiredAsset,
      setInterceptedExpiredAsset,
      isVaultUnlocked,
      setIsVaultUnlocked,
      isPrivacyShieldPreview,
      setIsPrivacyShieldPreview,
      addPhysicalAsset,
      updateAssetStatus,
      updateAssetLocation,
      deleteAsset,
      attemptTakeOutAsset,
      disposeExpiredAsset,
      findDuplicateAssets,
      addEntitlement,
      toggleCouponUsed,
      toggleSubAutoRenew,
      deleteEntitlement,
      addBookmark,
      toggleBookmarkStudied,
      toggleBookmarkReminder,
      deleteBookmark,
      addCredential,
      deleteCredential,
      setIsProPlan,
      toggleOfflineMode,
      flushSyncQueueNow,
      setBiometricEnabled,
      setPrivacyBlurShieldEnabled,
      exportEncryptedBackupJson,
      importBackupJson,
      resetToDemoSeed,
      activeScenario,
      runGuidedScenario,
      toastMessage,
      showToast,
    }),
    [
      data,
      activeTab,
      assetsSubTab,
      digitalSubTab,
      assetSearchQuery,
      bookmarkSearchQuery,
      isCaptureOpen,
      captureInitialMode,
      captureInitialType,
      capturePrefillKeyword,
      selectedAsset,
      selectedEntitlement,
      interceptedExpiredAsset,
      isVaultUnlocked,
      isPrivacyShieldPreview,
      activeScenario,
      toastMessage,
    ]
  );

  return <VaultContext.Provider value={value}>{children}</VaultContext.Provider>;
};

export function useVault(): VaultContextValue {
  const ctx = useContext(VaultContext);
  if (!ctx) throw new Error('useVault must be used within VaultProvider');
  return ctx;
}

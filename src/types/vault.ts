export type AssetLifecycleStatus = 'active' | 'idle' | 'consumed' | 'transferred';

export interface SpatialLocation {
  space: string;     // 例如：我的家 / 宿舍工作室
  room: string;      // 例如：书房 / 客厅 / 厨房 / 主卧 / 玄关
  container: string; // 例如：升降桌右侧二层抽屉 / 冰箱冷藏门侧 / 医药急救箱
}

export interface PhysicalAsset {
  id: string;
  name: string;
  category: '数码硬件' | '生活器物' | '穿搭户外' | '食品生鲜' | '常备医药' | '重要证件';
  brand?: string;
  isConsumable: boolean; // true = 食品/药品/日化消耗品（追踪生产日期与保质期）
  location: SpatialLocation;
  price: number;
  purchaseDate: string;      // YYYY-MM-DD
  warrantyMonths?: number;   // 耐用品保修月数
  productionDate?: string;   // YYYY-MM-DD（食药生产日期）
  shelfLifeDays?: number;    // 食药保质期总天数
  status: AssetLifecycleStatus;
  quantity: number;
  iconKey: string;
  accentGradient: string;
  imageDataUrl?: string;
  notes?: string;
  idleDays?: number;
}

export interface DigitalEntitlement {
  id: string;
  kind: 'subscription' | 'coupon';
  title: string;
  platform: string;
  amount: number;            // 订阅价格 或 优惠券面额
  minSpend?: number;         // 优惠券满减门槛
  billingCycle?: '月付' | '年付' | '季付';
  expiryDate: string;        // YYYY-MM-DD（到期日或下次扣费日）
  remindBeforeDays: 3 | 7 | 14;
  autoRenew?: boolean;
  used?: boolean;            // 优惠券是否已核销使用
  codeOrNote?: string;
  accentGradient: string;
}

export type BookmarkPlatform = '抖音' | '小红书' | 'B站' | '知乎' | '飞书/网盘';

export interface CrossPlatformBookmark {
  id: string;
  title: string;
  platform: BookmarkPlatform;
  contentType: '视频课程' | '图文笔记' | '深度长文' | 'PDF/文档';
  tags: string[];
  summary: string;
  sourceUrl?: string;
  savedDaysAgo: number;
  durationOrSize: string;
  studied: boolean;
  remindStudy: boolean;
  accentGradient: string;
}

export interface VaultCredential {
  id: string;
  serviceName: string;
  category: '核心通行证' | '金融支付' | '开发与云' | '校园与办公' | '内容社交';
  account: string;
  secretPassword: string;
  twoFactorEnabled: boolean;
  updatedAt: string;
  notes?: string;
  accentGradient: string;
}

export interface SyncQueueItem {
  id: string;
  timestamp: string;
  action: string;
  targetName: string;
}

export type AppTabId = 'assets' | 'digital' | 'insights' | 'profile';
export type AssetsSubTab = 'all' | 'spatial' | 'expiry';
export type DigitalSubTab = 'entitlements' | 'bookmarks' | 'vault';

export type GuidedScenarioId =
  | 'overview'
  | 'spatial-search'
  | 'expiry-intercept'
  | 'duplicate-guard'
  | 'ai-capture'
  | 'coupon-alert'
  | 'yoga-bookmark'
  | 'faceid-vault'
  | 'offline-sync';

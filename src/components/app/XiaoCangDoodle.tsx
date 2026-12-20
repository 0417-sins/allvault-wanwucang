import React from 'react';

interface ZhuoquHeadingProps {
  text: string;
  className?: string;
  as?: 'h1' | 'h2' | 'h3' | 'p';
}

/**
 * 拙趣手写标题组件：使用 APL 授权的「小歪同学」粗笔（Bold 700），
 * 整串渲染以保留 OpenType `calt` 叠字上下文替换与字体原生高低重心错落节奏；
 * 仅用于页面情感层主标题，绝不用于正文与列表。
 */
export const ZhuoquHeading: React.FC<ZhuoquHeadingProps> = ({
  text,
  className = '',
  as = 'h1',
}) => {
  const Tag = as;

  return (
    <Tag className={`font-hand font-bold leading-[1.16] tracking-[0.03em] text-[#111111] ${className}`}>
      {text}
    </Tag>
  );
};

/**
 * 「万物藏」原创手绘「藏」字印章（自带歪方墨线框与右上角一抹绿芽）：
 * 直接渲染 `/icons/brand/brand-seal.svg`，绝不再套额外 CSS 框。
 */
export const CangSealMark: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <img
    src="/icons/brand/brand-seal.svg"
    alt="万物藏"
    draggable={false}
    className={`inline-block object-contain select-none shrink-0 ${className}`}
  />
);

/**
 * 「小东西的日常」品牌发芽纸箱小人图标（同桌面图标与浏览器标签图标）
 */
export const BrandMascotIcon: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <img
    src="/icons/brand/favicon.svg"
    alt="万物藏标志"
    draggable={false}
    className={`inline-block object-contain select-none shrink-0 ${className}`}
  />
);

/**
 * 房间坐标手绘图标映射（台灯/沙发/冰箱/衣架/钥匙/全部折耳纸箱）
 */
export function getRoomIconPath(roomName: string): string {
  switch (roomName) {
    case '书房':
      return '/icons/extra/room-study.svg';
    case '客厅':
      return '/icons/extra/room-living.svg';
    case '厨房':
      return '/icons/extra/room-kitchen.svg';
    case '主卧':
    case '卧室':
      return '/icons/extra/room-bedroom.svg';
    case '玄关':
      return '/icons/extra/room-entryway.svg';
    default:
      return '/icons/items/item-package.svg';
  }
}

/**
 * 跨平台收藏介质手绘图标映射（视频/笔记/书本/文档）
 */
export function getMediaIconPath(contentType: string): string {
  if (contentType.includes('视频')) return '/icons/extra/media-video.svg';
  if (contentType.includes('笔记') || contentType.includes('图文')) return '/icons/extra/media-note.svg';
  if (contentType.includes('PDF') || contentType.includes('文档')) return '/icons/extra/media-pdf.svg';
  return '/icons/extra/media-article.svg';
}

/**
 * 原创场景 1（开屏动词：爬梯上架）—— 使用 02 细线插画版
 */
export const XiaoCangShelfClimb: React.FC<{ className?: string }> = ({
  className = 'w-48 h-48',
}) => (
  <img
    src="/icons/scenes/scene-splash-climb.svg"
    alt="爬梯收纳"
    draggable={false}
    className={`object-contain select-none ${className}`}
  />
);

/**
 * 原创场景 2（资产空状态动词：靠箱发呆）
 */
export const XiaoCangEmptyBox: React.FC<{ className?: string }> = ({
  className = 'w-36 h-36',
}) => (
  <img
    src="/icons/scenes/scene-empty-assets.svg"
    alt="靠箱发呆"
    draggable={false}
    className={`object-contain select-none ${className}`}
  />
);

/**
 * 原创场景 3（效期安心空状态：坐箱休息）
 */
export const XiaoCangExpiryCalm: React.FC<{ className?: string }> = ({
  className = 'w-36 h-36',
}) => (
  <img
    src="/icons/scenes/scene-empty-expiry.svg"
    alt="坐箱休息"
    draggable={false}
    className={`object-contain select-none ${className}`}
  />
);

/**
 * 原创场景 4（密码库锁定 / 深色防窥遮罩：守着挂锁）
 * tone="light" 时自动切换为深色底专用白线版 `scene-vault-lock-white.svg`
 */
export const XiaoCangVaultLock: React.FC<{
  className?: string;
  tone?: 'dark' | 'light';
}> = ({ className = 'w-40 h-40', tone = 'dark' }) => (
  <img
    src={
      tone === 'light'
        ? '/icons/scenes/scene-vault-lock-white.svg'
        : '/icons/scenes/scene-vault-lock.svg'
    }
    alt="守着挂锁"
    draggable={false}
    className={`object-contain select-none ${className}`}
  />
);

/**
 * 原创场景 5（收藏夹空状态：看大书签）
 */
export const XiaoCangBookmarkRest: React.FC<{ className?: string }> = ({
  className = 'w-36 h-36',
}) => (
  <img
    src="/icons/scenes/scene-empty-bookmarks.svg"
    alt="看大书签"
    draggable={false}
    className={`object-contain select-none ${className}`}
  />
);

/**
 * 原创场景 6（洞察雷达全部清空：打勾伸腰）
 */
export const XiaoCangInsightsClear: React.FC<{ className?: string }> = ({
  className = 'w-36 h-36',
}) => (
  <img
    src="/icons/scenes/scene-empty-insights.svg"
    alt="今日已全部处理"
    draggable={false}
    className={`object-contain select-none ${className}`}
  />
);

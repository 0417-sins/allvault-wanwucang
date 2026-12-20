import React from 'react';

interface AssetIconBadgeProps {
  iconKey: string;
  accentGradient?: string;
  imageDataUrl?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'specimen' | 'fine';
}

const VALID_ITEM_KEYS = new Set([
  'package',
  'laptop',
  'cable',
  'headphones',
  'milk',
  'coffee',
  'pill',
  'shirt',
  'shield',
  'sparkles',
  'umbrella',
]);

export function resolveItemIconPath(iconKey: string, fine = false): string {
  const safeKey = VALID_ITEM_KEYS.has(iconKey) ? iconKey : 'package';
  return `/icons/${fine ? 'items-fine' : 'items'}/item-${safeKey}.svg`;
}

/**
 * 「万物藏」器物手绘图形组件（「小东西的日常」全套自定义 SVG）：
 * 遵循图标包“白纸黑线、零底板、零投影、无贴纸框”原则，直接落于纯白画布呼吸展示；
 * 仅在用户主动上传实物实拍照片时显示 1px 细灰裁切框。
 */
export const AssetIconBadge: React.FC<AssetIconBadgeProps> = ({
  iconKey,
  imageDataUrl,
  size = 'md',
  variant = 'specimen',
}) => {
  const dims =
    size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-14 h-14' : 'w-12 h-12';

  if (imageDataUrl) {
    return (
      <div
        className={`${dims} rounded-[2px] overflow-hidden shrink-0 bg-[#FAFAFA] border border-[#EFEFEF] relative`}
      >
        <img src={imageDataUrl} alt="" className="w-full h-full object-cover" />
      </div>
    );
  }

  return (
    <div className={`${dims} shrink-0 flex items-center justify-center`}>
      <img
        src={resolveItemIconPath(iconKey, variant === 'fine')}
        alt=""
        draggable={false}
        className="w-full h-full object-contain select-none"
      />
    </div>
  );
};

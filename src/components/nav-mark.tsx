import Image from 'next/image';

/**
 * 试界 TryWorld 的标志（2026-11-30 换为用户提供的蓝色 T 标）。
 *
 * 母版是 `public/assets/site/logo.png`（512×512 位图）；页眉/页脚用
 * `logo-64.png`，在 22px 的显示尺寸下仍有 3x 余量。
 *
 * 为什么用位图而不是内联 SVG：原标是深蓝到亮蓝的渐变位图，重绘成单色
 * SVG 会丢掉渐变与笔画细节。旧罗盘 SVG（`NavMark` 的上一版）已退役。
 *
 * `alt` 默认留空：页眉/页脚的文字已经读出「试界 TryWorld」，图标不重复朗读；
 * 传入 `title` 时才作为可访问名称。
 */
export function NavMark({ className, title }: { className?: string; title?: string }) {
  return (
    <Image
      src="/assets/site/logo-64.png"
      alt={title ?? ''}
      width={64}
      height={64}
      className={className}
      loading="eager"
    />
  );
}

/** 兼容旧调用；与 NavMark 使用同一张位图。 */
export function NavMarkBold({ className, title }: { className?: string; title?: string }) {
  return <NavMark className={className} title={title} />;
}

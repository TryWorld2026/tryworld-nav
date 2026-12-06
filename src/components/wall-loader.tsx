'use client';

import { useEffect } from 'react';

/**
 * 把首页跑马灯的 28 张截图从 lazy 翻成 eager —— 在 `load` 之后。
 *
 * 为什么不是直接 `loading="eager"`：Next 15 会给每个 eager 的 `<img>` 生成一条
 * `<link rel="preload" as="image" imageSrcSet=…>`。首页 28 张图 + logo 一共 30 条，
 * 实测约 600 KB，全部排在字体和 CSS 前面，把线上 LCP 顶到 3.2 s。图片是装饰性的，
 * 不该抢首屏关键资源的带宽。
 *
 * 为什么不是直接 `loading="lazy"`：跑马灯用 `transform: translateX` 平移，浏览器
 * 不会为 transform 进场中的图片触发懒加载（实测第 5/6 张完整可见时仍 blank）。
 * 所以 `load` 一结束就把它们全部翻回 eager：关键资源已经走完，图片按正常优先级
 * 补齐，跑马灯不留白。
 *
 * 导航到别的页面再回来时 `readyState` 已经是 `complete`，立刻翻，不等事件。
 */
export function WallLoader() {
  useEffect(() => {
    const flip = () => {
      document.querySelectorAll<HTMLImageElement>('img[data-wall-img]').forEach((img) => {
        if (img.loading !== 'eager') img.loading = 'eager';
      });
    };

    if (document.readyState === 'complete') {
      flip();
      return;
    }

    window.addEventListener('load', flip, { once: true });
    return () => window.removeEventListener('load', flip);
  }, []);

  return null;
}

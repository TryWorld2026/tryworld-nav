import type { DetailedHTMLProps, HTMLAttributes, ReactNode } from 'react';

/**
 * `<font-ignore>` 是字体子集生成器的边界标记：动态/实时内容不参与
 * `scripts/generate-font-groups.mjs` 的字符收集，因此不会因为 AIHOT
 * 每日刷新把新字带进字体覆盖检查。它没有视觉盒子（`display: contents`），
 * 只影响构建期的取字范围。
 */
declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'font-ignore': DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
        children?: ReactNode;
      };
    }
  }
}

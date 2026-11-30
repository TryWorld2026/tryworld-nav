import type { Metadata } from 'next';
import { DecideFlow } from '@/components/decide-flow';
import { canonical } from '@/lib/canonical';
import { withOg } from '@/lib/og';
import { VERDICT_COUNT } from '@/lib/verdict-index';

/**
 * `/decide`（帮我选）—— 全站唯一的决策页。
 *
 * 只从有人工判断的工具里推荐：目录本身没有壁垒，判断才有。
 */
export const metadata: Metadata = withOg(
  {
    ...canonical('/decide'),
    title: '帮我选 - 三个问题，从 363 条人工判断里缩到 3 个',
    description:
      '告诉试界 TryWorld 你想做什么、预算和平台，我们从人工写过判断的 AI 工具里筛出 3 个，并写清楚为什么是它们、为什么不推荐另外几个。不卖排名，每条判断都标着核对日期。',
    keywords: ['AI 工具怎么选', 'AI 工具推荐', 'AI 工具对比', 'AI 选型', 'AI 工具导航'],
  },
  '/decide',
);

export default function DecidePage() {
  return (
    <main className="content-container">
      <header className="pt-14 md:pt-24">
        <span className="block text-[12px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
          <span className="mr-2.5 tabular-nums text-[#c2c2c4]">03</span>
          Decide · 帮我选
        </span>
        <h1 className="mt-3 text-[clamp(48px,6.2vw,84px)] font-semibold leading-[1.04] tracking-[-0.04em]">
          帮我选
        </h1>
        <p className="mt-4 max-w-[40em] text-[17px] leading-[1.7] text-foreground/70">
          三个问题：想做什么、预算、在什么设备上用。我们从人工写过判断的 {VERDICT_COUNT} 个工具里筛出 3 个 ——
          连同「不适合谁」一起给你。
        </p>
      </header>

      <div className="mt-11 pb-10">
        <DecideFlow />
      </div>
    </main>
  );
}

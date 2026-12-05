import type { Metadata } from 'next';

import { FREE_TOKENS } from '@/lib/free-tokens';
import { FreeTokensView } from '@/components/free-tokens-view';
import { canonical } from '@/lib/canonical';
import { withOg } from '@/lib/og';

export const metadata: Metadata = withOg(
  {
    ...canonical('/free-tokens'),
    title: 'Token 羊毛 - 大模型免费额度与免费 API',
    description:
      '现在能免费领的大模型额度：每天、每周、每月可领，以及新人、限时与长期免费。每条都写了门槛、截止和核实日期，按官方价折算人民币。',
  },
  '/free-tokens',
);

export default function FreeTokensPage() {
  return (
    <div data-font="free-tokens">
      <font-ignore>
        <FreeTokensView initial={FREE_TOKENS} />
      </font-ignore>
    </div>
  );
}

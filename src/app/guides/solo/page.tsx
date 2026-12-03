import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, AlertTriangle, Check } from 'lucide-react';
import { canonical } from '@/lib/canonical';
import { withOg } from '@/lib/og';

export const metadata: Metadata = withOg(
  {
    ...canonical('/guides/solo'),
    title: '一个人公司的最小工具栈 | 试界 TryWorld',
    description:
      '一个人做产品的最小配置：验证方向、做 MVP、内容获客、收款与交付、自动化与客服。哪些环节可以先用工具顶住，哪些不能省。',
  },
  '/guides/solo',
);

type Stage = {
  no: string;
  title: string;
  body: readonly string[];
  picks: readonly (readonly [string, string, string])[];
  compare: readonly [string, string] | null;
};

const STAGES: readonly Stage[] = [
  {
    no: '01',
    title: '验证方向：先卖，再做',
    body: [
      '一个人最贵的成本是时间。先找 10 个真实用户聊，问他们现在怎么解决、为此花了多少钱，而不是问“你会不会用”。',
      '能先收定金或预约，就不要先写代码。一个能收钱的落地页，比一个功能完整的 Demo 更能证明需求。',
    ],
    picks: [
      ['DeepSeek', 'deepseek', '免费网页版，适合拆解需求、写访谈提纲与竞品对比。'],
      ['ChatGPT', 'chatgpt', '适合多轮追问与英文市场调研。'],
      ['Perplexity', 'perplexity-ai', '带来源的检索，适合快速摸清一个行业的现状。'],
      ['Kimi', 'kimi-moonshot', '中文长文档与资料整理，适合读报告和用户反馈。'],
    ],
    compare: null,
  },
  {
    no: '02',
    title: '做最小产品：先上线，再补全',
    body: [
      'MVP 只需要跑通一条主路径：用户进来、完成一件事、拿到结果。登录、权限、后台都可以后补，唯独主路径不能断。',
      '会写代码就用 AI 编程工具加速；不会写代码就用生成式建站/应用工具，先做落地页与预约，等有人付钱再补产品。',
    ],
    picks: [
      ['v0.dev', 'v0-dev', '从描述生成前端界面，适合先做落地页与交互原型。'],
      ['Lovable', 'lovable-dev', '从一句话生成全栈应用，适合不会写后端的独立开发者。'],
      ['Bolt.new', 'bolt', '浏览器里直接生成并运行应用，适合快速验证想法。'],
      ['Claude Code', 'claude-code', '终端里的编程 Agent，适合把内部脚本和自动化补起来。'],
      ['袋马', 'daimax', '国内可用的 AI 应用生成平台，描述需求即可生成应用。'],
    ],
    compare: ['/compare/lovable-dev-vs-v0-dev', 'Lovable vs v0.dev'],
  },
  {
    no: '03',
    title: '内容获客：一个渠道，持续输出',
    body: [
      '一个人同时做五个平台等于没做。先选一个目标用户所在的渠道，连续输出 8–12 周，再决定要不要扩。',
      '内容只回答一个问题：用户的具体问题怎么解决。产品介绍放在最后，不要反过来。',
    ],
    picks: [
      ['DeepSeek', 'deepseek', '中文长文与脚本初稿，适合公众号、知乎与 newsletter。'],
      ['Claude', 'claude-ai', '长文结构与语气稳定，适合把草稿改成可读的文章。'],
      ['即梦AI', 'jimeng-ai', '图生视频与短视频镜头，适合做产品演示与口播素材。'],
      ['可灵AI', 'klingai', '镜头运动稳定，适合需要质感的产品短片。'],
      ['Canva可画', 'canva', '封面、社媒图与多尺寸适配，适合一个人做视觉。'],
    ],
    compare: ['/compare/klingai-vs-jimeng-ai', '可灵 vs 即梦'],
  },
  {
    no: '04',
    title: '收款与交付：先把钱收对',
    body: [
      '收款不是“挂个二维码”。至少要解决三件事：谁付了钱、付了多久、退款怎么处理。订阅制还要处理续费失败与取消。',
      '按目标市场选收款服务：面向海外优先用支持订阅与税务的商户服务，面向国内用合规的支付渠道。条款、隐私政策与退款说明要在付款前可见。',
    ],
    picks: [],
    compare: null,
  },
  {
    no: '05',
    title: '自动化与客服：把重复动作交出去',
    body: [
      '一个人公司的瓶颈不是“做不出来”，而是“每天被同样的问题打断”。先把重复三次以上的动作自动化：表单→表格、付款→开通、咨询→知识库。',
      '客服先做“能查到答案”的自助，再考虑人工。自动化工具只连接已有系统，不要为了自动化再引入一套新系统。',
    ],
    picks: [
      ['n8n', 'n8n', '开源工作流自动化，适合把表单、邮件、表格和支付串起来。'],
      ['Dify', 'dify', '搭建基于自己资料的应用与客服问答，适合有文档要接。'],
      ['扣子空间', 'coze-space', '字节的 Agent 平台，适合快速做轻量客服与任务助手。'],
      ['SealReply', 'sealreply', '网站上的在线客服入口，适合早期接咨询与留资。'],
    ],
    compare: ['/compare/dify-vs-n8n', 'Dify vs n8n'],
  },
];

const PITFALLS = [
  ['先做产品再找用户', '做完才发现没人要。先验证付费意愿，再决定做多少功能。'],
  ['工具栈过重', '一个人维护不了五套系统。能用一个工具解决，就不要接第二个。'],
  ['把免费额度当商业模式', '早期靠免费额度可以，但要有明确的收费点与成本上限。'],
  ['忽略合规与条款', '隐私政策、退款、自动续费与发票，缺一项都可能在收款后出问题。'],
  ['单点依赖平台', '账号、流量与收款都押在一个平台上，规则一变就归零。至少留一个备份渠道。'],
  ['内容三天打鱼', '获客是复利，8 周是一个最低观察窗口。频繁换方向等于每次从零开始。'],
] as const;

export default function SoloGuidePage() {
  return (
    <div className="pb-16">
      <article>
        <header className="border-b border-border">
          <div className="content-container py-14 md:py-20">
            <nav className="text-[13px] text-muted-foreground" aria-label="面包屑">
              <Link prefetch={false} href="/guides" className="hover:text-foreground">
                场景指南
              </Link>
              <span className="mx-2">/</span>
              <span>一个人公司</span>
            </nav>
            <h1 className="mt-6 max-w-[20em] text-[clamp(28px,5.6vw,68px)] font-semibold leading-[1.08] tracking-[-0.04em] text-foreground">
              <span className="block">一个人公司：</span>
              <span className="block">最小工具栈</span>
            </h1>
            <p className="mt-6 max-w-[38em] text-[17px] leading-[1.75] text-foreground/70">
              写给准备独立做产品的人：不追求“全套”，只保留每个环节最少需要的那一件。
              能省的是工具，不能省的是验证与交付。
            </p>
            <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted-foreground">
              <span>约 10 分钟读完</span>
              <span>5 个环节</span>
              <span>工具价格以官网为准</span>
            </p>
          </div>
        </header>

        <div className="content-container py-12 lg:py-16">
          <div className="max-w-[46rem]">
            <section aria-labelledby="before-start">
              <h2 id="before-start" className="text-2xl font-semibold tracking-[-0.02em] text-foreground">
                先明确它不解决什么
              </h2>
              <p className="mt-3 text-[15px] leading-[1.85] text-foreground/75">
                工具栈不能替你找到需求，也不能替你承担合规与售后。它能做的是把“做出来”和“运转起来”的成本压到一个人能承受的范围。
                如果你的产品依赖线下服务、资质或供应链，这份清单只覆盖其中一部分。
              </p>
            </section>

            <section className="mt-12" aria-labelledby="stages-heading">
              <h2 id="stages-heading" className="text-2xl font-semibold tracking-[-0.02em] text-foreground">
                五个环节，按顺序做
              </h2>
              <div className="mt-6 space-y-12">
                {STAGES.map((s) => (
                  <section key={s.no} aria-labelledby={`stage-${s.no}`}>
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono text-2xs text-muted-foreground">{s.no}</span>
                      <h3 id={`stage-${s.no}`} className="text-xl font-semibold tracking-[-0.02em] text-foreground">
                        {s.title}
                      </h3>
                    </div>
                    {s.body.map((p) => (
                      <p key={p} className="mt-3 text-[15px] leading-[1.85] text-foreground/75">
                        {p}
                      </p>
                    ))}
                    {s.picks.length > 0 && (
                      <ul className="mt-5 space-y-2.5">
                        {s.picks.map(([name, slug, why]) => (
                          <li key={slug} className="flex gap-3 text-[15px] leading-relaxed text-foreground/75">
                            <Check className="mt-1 h-4 w-4 shrink-0 text-gongke-accent" aria-hidden="true" />
                            <span>
                              <Link
                                prefetch={false}
                                href={`/tools/${slug}`}
                                className="font-medium text-foreground underline decoration-foreground/20 underline-offset-2 hover:decoration-gongke-accent"
                              >
                                {name}
                              </Link>
                              <span className="text-foreground/70"> —— {why}</span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {s.compare && (
                      <p className="mt-3 text-sm text-muted-foreground">
                        还在二选一？
                        <Link
                          prefetch={false}
                          href={s.compare[0]}
                          className="ml-1 text-gongke-accent underline decoration-gongke-accent/30 underline-offset-2 hover:decoration-gongke-accent"
                        >
                          {s.compare[1]}
                        </Link>
                      </p>
                    )}
                  </section>
                ))}
              </div>
            </section>

            <section className="mt-14" aria-labelledby="timeline">
              <h2 id="timeline" className="text-2xl font-semibold tracking-[-0.02em] text-foreground">
                前六个月，时间怎么分
              </h2>
              <div className="mt-4 overflow-hidden rounded-lg border border-border">
                <table className="w-full text-left text-sm">
                  <thead className="bg-foreground/[0.03] text-foreground/70">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">阶段</th>
                      <th className="px-4 py-2.5 font-medium">重点</th>
                      <th className="px-4 py-2.5 font-medium">别做</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-foreground/75">
                    <tr>
                      <td className="px-4 py-2.5">第 1 个月</td>
                      <td className="px-4 py-2.5">访谈、落地页、预售</td>
                      <td className="px-4 py-2.5">写完整产品</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5">第 2–3 个月</td>
                      <td className="px-4 py-2.5">跑通一条主路径</td>
                      <td className="px-4 py-2.5">补登录、权限、后台</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5">第 4–6 个月</td>
                      <td className="px-4 py-2.5">一个渠道持续获客</td>
                      <td className="px-4 py-2.5">同时开五个平台</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                时间分配比工具选择更重要。大多数失败不是工具不够好，而是验证太晚、渠道太散。
              </p>
            </section>

            <section className="mt-14" aria-labelledby="pitfalls">
              <h2 id="pitfalls" className="flex items-center gap-2 text-2xl font-semibold tracking-[-0.02em] text-foreground">
                <AlertTriangle className="h-5 w-5 text-gongke-orange" aria-hidden="true" />
                六个最常见的坑
              </h2>
              <dl className="mt-5 space-y-4">
                {PITFALLS.map(([title, body]) => (
                  <div key={title}>
                    <dt className="text-[15px] font-medium text-foreground">{title}</dt>
                    <dd className="mt-1 text-[15px] leading-[1.8] text-foreground/70">{body}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className="mt-14" aria-labelledby="next-steps">
              <h2 id="next-steps" className="text-2xl font-semibold tracking-[-0.02em] text-foreground">
                下一步
              </h2>
              <ul className="mt-4 space-y-2 text-[15px] leading-relaxed">
                <li>
                  <Link prefetch={false} href="/collections/developed-by-indie-hacker" className="text-gongke-accent underline decoration-gongke-accent/30 underline-offset-2 hover:decoration-gongke-accent">
                    独立开发者产品集合
                  </Link>
                  <span className="text-foreground/70"> —— 看别人一个人做出来的产品。</span>
                </li>
                <li>
                  <Link prefetch={false} href="/tools?cat=ai-coding" className="text-gongke-accent underline decoration-gongke-accent/30 underline-offset-2 hover:decoration-gongke-accent">
                    浏览全部 AI 编程工具
                  </Link>
                  <span className="text-foreground/70"> —— 需要更细的选型时用。</span>
                </li>
                <li>
                  <Link prefetch={false} href="/decide" className="text-gongke-accent underline decoration-gongke-accent/30 underline-offset-2 hover:decoration-gongke-accent">
                    用「帮我选」按任务与预算缩小范围
                  </Link>
                  <span className="text-foreground/70"> —— 不确定先试哪个时用。</span>
                </li>
              </ul>
              <Link
                prefetch={false}
                href="/guides"
                className="mt-8 inline-flex items-center gap-2 text-sm text-foreground/70 hover:text-foreground"
              >
                返回全部指南
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </section>
          </div>
        </div>
      </article>
    </div>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, AlertTriangle, Check } from 'lucide-react';
import { canonical } from '@/lib/canonical';
import { withOg } from '@/lib/og';

export const metadata: Metadata = withOg(
  {
    ...canonical('/guides/ecommerce'),
    title: '电商主图与详情页：从一张实拍到能上架 | 试界 TryWorld',
    description:
      '淘宝、京东、独立站都能用的商品视觉流程：抠图、场景图、模特图、详情页排版、主图视频与多平台尺寸。每一步用什么、哪里最容易失真。',
  },
  '/guides/ecommerce',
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
    title: '拍摄：先拍对，再谈 AI',
    body: [
      'AI 能把白底图做成场景图，但救不回一张糊的、偏色的、比例失真的原片。开拍前定四张底图：正面白底、45° 侧面、关键细节、真实使用场景。',
      '手机足够，条件是：自然光或两盏柔光灯、纯色背景、镜头与商品保持水平。颜色校准比像素更重要——后面所有生成图都会继承原片的色偏。',
    ],
    picks: [],
    compare: null,
  },
  {
    no: '02',
    title: '抠图与基础修图：先统一，再做效果',
    body: [
      '抠图的目标不是“抠得干净”，而是“边缘能放大看”。商品图会被平台压缩、被用户放大，发丝、毛绒、透明材质的边缘最考验工具。',
      '抠完先统一尺寸与留白比例，再修瑕疵。顺序反过来，后面每换一次尺寸都要重新对位。',
    ],
    picks: [
      ['抠抠图', 'koukoutu', '免费在线抠图，适合白底商品与人像的批量初筛。'],
      ['美图抠图', 'cutout-designkit', '边缘质量与 API 更完整，适合对发丝和细节要求高的商品。'],
      ['Clipdrop', 'clipdrop', '抠图、去物体、放大等单点工具齐全，适合快速清理素材。'],
      ['Pixlr', 'pixlr', '浏览器里的图层编辑，适合抠图后的阴影、反光与合成。'],
      ['Fotor', 'fotor', '模板与一键美化更多，适合不熟悉图层操作的运营。'],
    ],
    compare: ['/compare/koukoutu-vs-cutout-designkit', '抠抠图 vs 美图抠图'],
  },
  {
    no: '03',
    title: '场景图与模特图：商品不能变样',
    body: [
      '场景图的第一原则是“商品不变”：颜色、材质、比例、logo 位置都要和原片一致。生成时把原图作为参考图锁定商品，只改背景、光线和道具。',
      '模特图要额外检查手、领口、接缝和纹理。AI 最容易在这些地方崩；一张手部畸形的模特图，比没有模特图更伤转化。',
    ],
    picks: [
      ['X-Design', 'x-design', '品牌社交素材与商品图，多尺寸适配，适合店铺日常上新。'],
      ['Mujo AI', 'mujo-ai', '批量生成广告与电商场景图，适合投流素材测试。'],
      ['易可图', 'yiketu', '电商主图、详情页与海报模板，适合不会设计的运营。'],
      ['泡泡AI', 'paopaoai', '服装与电商图片，支持模特换装与场景替换。'],
      ['几何AI', 'jihegeo', '全品类电商视觉，适合需要成套主图与场景图的店铺。'],
      ['莱诺鸟', 'lainuoniao', '商品主图与详情页生成，适合批量出图的店铺。'],
    ],
    compare: ['/compare/x-design-vs-mujo-ai', 'X-Design vs Mujo AI'],
  },
  {
    no: '04',
    title: '详情页：三屏之内讲清卖点',
    body: [
      '详情页不是图片堆叠。第一屏回答“这是什么、凭什么贵”，第二屏给参数与对比，第三屏解决信任（材质、售后、真实评价）。',
      '先写卖点顺序，再找模板。顺序错了，模板越漂亮越像套壳。文案可以让 AI 出初稿，但参数、认证、功效必须自己核对。',
    ],
    picks: [
      ['易可图', 'yiketu', '主图、详情页、促销 banner 的模板与 AI 商品图，适合一站式排版。'],
      ['创客贴AI', 'chuangkit', '中文模板与品牌素材，适合活动页与详情页长图。'],
      ['Canva可画', 'canva', '模板与协作成熟，适合多平台尺寸快速改版。'],
      ['DeepSeek', 'deepseek', '免费网页版，适合卖点拆解、详情页文案与 FAQ 初稿。'],
    ],
    compare: ['/compare/x-design-vs-yiketu', 'X-Design vs 易可图'],
  },
  {
    no: '05',
    title: '主图视频与多平台适配',
    body: [
      '主图视频只做一件事：在 3 秒内让人看懂商品怎么用。用商品图生成 3–5 秒镜头，配字幕与节奏，不要做成长广告。',
      '同一套素材要出 1:1、3:4、16:9 三种比例。先做最严的 3:4，再裁其他比例；反过来会把主体裁掉。',
    ],
    picks: [
      ['即梦AI', 'jimeng-ai', '图生视频与首尾帧，适合把商品图做成短镜头。'],
      ['可灵AI', 'klingai', '镜头运动稳定，适合需要推拉与环绕的商品展示。'],
      ['Motiofy', 'motiofy', '图片转视频，适合电商商品展示与信息流素材。'],
    ],
    compare: ['/compare/klingai-vs-jimeng-ai', '可灵 vs 即梦'],
  },
];

const PITFALLS = [
  ['商品颜色被“美化”', '生成模型会顺手调色。以原片为准，生成后逐张比对色差，尤其是服饰、美妆与食品。'],
  ['AI 模特手部畸变', '手、领口、接缝、鞋带最容易崩。放大检查，宁可裁掉也不要带着瑕疵上架。'],
  ['详情页全是场景图', '没有细节图与参数表，用户不敢下单。场景图负责吸引，细节图负责成交。'],
  ['尺寸不符被平台压缩', '先按目标平台的上传规范做，再导出；不要指望平台自动裁切。'],
  ['盗用品牌元素', '生成时避免出现他人 logo、卡通形象与专利外观。商用前确认素材授权。'],
  ['忽略平台 AI 标识规则', '部分平台要求 AI 生成图/视频做标识。发布前读规则，别等限流再改。'],
] as const;

export default function EcommerceGuidePage() {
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
              <span>电商视觉</span>
            </nav>
            <h1 className="mt-6 max-w-[20em] text-[clamp(28px,5.6vw,68px)] font-semibold leading-[1.08] tracking-[-0.04em] text-foreground">
              <span className="block">电商主图与详情页：</span>
              <span className="block">从一张实拍到能上架</span>
            </h1>
            <p className="mt-6 max-w-[38em] text-[17px] leading-[1.75] text-foreground/70">
              写给一个人管店的运营，也写给要批量上新的小团队。
              重点不是“生成得多漂亮”，而是商品不变形、尺寸合规、详情页能成交。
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
                AI 能补场景、换背景、出模特图，但替代不了实拍细节：材质纹理、做工、真实颜色。
                珠宝、面料、食品这类靠质感成交的品类，实拍仍是主体，AI 只做补充。
                另外，平台对 AI 生成素材的标识与类目规则不同，发布前按规则处理。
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

            <section className="mt-14" aria-labelledby="time-budget">
              <h2 id="time-budget" className="text-2xl font-semibold tracking-[-0.02em] text-foreground">
                10 个 SKU 上新，时间花在哪
              </h2>
              <div className="mt-4 overflow-hidden rounded-lg border border-border">
                <table className="w-full text-left text-sm">
                  <thead className="bg-foreground/[0.03] text-foreground/70">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">环节</th>
                      <th className="px-4 py-2.5 font-medium">实际耗时</th>
                      <th className="px-4 py-2.5 font-medium">主要成本</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-foreground/75">
                    <tr>
                      <td className="px-4 py-2.5">拍摄 10 个 SKU</td>
                      <td className="px-4 py-2.5">3–4 小时</td>
                      <td className="px-4 py-2.5">场地、灯光、人</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5">抠图与修图</td>
                      <td className="px-4 py-2.5">2–3 小时</td>
                      <td className="px-4 py-2.5">修图工具额度</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5">场景图/模特图</td>
                      <td className="px-4 py-2.5">3–5 小时</td>
                      <td className="px-4 py-2.5">图像生成积分</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5">详情页排版</td>
                      <td className="px-4 py-2.5">4–6 小时</td>
                      <td className="px-4 py-2.5">模板与设计时间</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5">主图视频与尺寸适配</td>
                      <td className="px-4 py-2.5">2–3 小时</td>
                      <td className="px-4 py-2.5">视频生成时长</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                合计约 2–3 个工作日。返工主要来自商品变形与尺寸不合规，前置检查比事后修图省时间。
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
                  <Link prefetch={false} href="/collections/ai-product-photo-tools" className="text-gongke-accent underline decoration-gongke-accent/30 underline-offset-2 hover:decoration-gongke-accent">
                    AI 商拍工具集合
                  </Link>
                  <span className="text-foreground/70"> —— 看这一类的全部备选。</span>
                </li>
                <li>
                  <Link prefetch={false} href="/tools?cat=ai-image-design" className="text-gongke-accent underline decoration-gongke-accent/30 underline-offset-2 hover:decoration-gongke-accent">
                    浏览全部图像设计工具
                  </Link>
                  <span className="text-foreground/70"> —— 需要跨界工具时用。</span>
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

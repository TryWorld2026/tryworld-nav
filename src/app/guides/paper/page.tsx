import type { Metadata } from 'next';
import { canonical } from '@/lib/canonical';
import { withOg } from '@/lib/og';
import { GuideArticle, type GuideData } from '@/components/guide-article';

export const metadata: Metadata = withOg(
  {
    ...canonical('/guides/paper'),
    title: '论文从选题到投稿：一条能跑通的 AI 工具链',
    description:
      '把 AI 用在论文的正确环节：选题检索、精读管理、写作润色、图表、查重与投稿。每一步的边界、工具与常见坑。',
  },
  '/guides/paper',
);

const GUIDE = {
  crumb: '论文',
  titleLines: ['论文从选题到投稿：', '一条能跑通的 AI 工具链'],
  intro:
    '写给第一次独立写论文的研究生，也写给要带学生写论文的老师。重点不是“哪个 AI 最强”，而是每个环节该用 AI 做什么、不该做什么。',
  meta: ['约 12 分钟读完', '5 个环节', '工具价格以官网为准'],
  boundary: {
    title: '先划清边界',
    body:
      'AI 能加速检索、整理、润色和排版，但不能替你读文献、不能保证引用真实、也不能替你承担学术不端。所有事实性内容——数据、引用、结论——必须回到原文核对。目标期刊对 AI 使用的规定优先于任何工具建议。',
  },
  stages: [
    {
      no: '01',
      title: '选题与检索：先找争论，再找空白',
      body: [
        '选题不是“找个没人写过的词”，而是找到一个「有人关心、但结论不一致」的问题。先读 3–5 篇近三年的综述，把争议点列出来，再决定切入角度。',
        '检索时用两类工具：一类回答“这个领域有哪些论文”（Semantic Scholar、Connected Papers），一类回答“这些论文到底说了什么”（Elicit、Consensus）。前者帮你画地图，后者帮你填内容。',
      ],
      picks: [
        ['Semantic Scholar', 'semantic-scholar', '免费文献搜索与 TLDR 摘要，适合先摸清领域。'],
        ['Connected Papers', 'connected-papers', '按引用关系画图谱，适合从一篇种子论文扩散到相邻工作。'],
        ['Elicit', 'elicit', '把多篇论文抽成结构化表格（样本、方法、结论），适合做综述底稿。'],
        ['Consensus', 'consensus', '直接汇总“某个说法有没有证据”，适合快速判断争议。'],
        ['Undermind', 'undermind-ai', '面向复杂问题的深度检索，适合开题前查漏。'],
      ],
      compare: ['/compare/elicit-vs-consensus', 'Elicit vs Consensus'],
    },
    {
      no: '02',
      title: '精读与管理：三遍读法 + 一张矩阵',
      body: [
        '第一遍读摘要、图表和结论，判断要不要读；第二遍读方法和结果，记录样本、变量、效应量；第三遍才逐段读讨论，找作者自己承认的局限。',
        '把每篇论文压成一行：问题、方法、样本、结论、局限。十篇之后，这张矩阵就是你的综述骨架，也是写作时防止“罗列”的唯一办法。',
      ],
      picks: [
        ['小绿鲸', 'xljsci', '英文文献翻译、精读与笔记，适合非母语阅读。'],
        ['ReadPaper', 'readpaper', '中文界面与文献管理，适合中文阅读习惯。'],
        ['SciSpace', 'scispace-agent', '论文问答与文献综述工具，适合带着问题读。'],
        ['Scholarcy', 'scholarcy', '自动生成摘要卡片与关键点，适合快速筛选。'],
      ],
      compare: ['/compare/readpaper-vs-xljsci', 'ReadPaper vs 小绿鲸'],
    },
    {
      no: '03',
      title: '写作：先写结构，再写句子',
      body: [
        '先写“每一节要证明什么”，再让 AI 帮你把要点扩成段落。顺序反过来，你会得到一篇语法正确、但没有论点的文章。',
        '中文写作优先看语感与术语准确，英文写作优先看搭配与句法。润色工具只改表达，不替你补论证；涉及引用与数据的地方，逐条核对原文。',
      ],
      picks: [
        ['DeepSeek', 'deepseek', '免费网页版，适合中文提纲、段落扩写与逻辑检查。'],
        ['Claude', 'claude-ai', '长文结构与语气稳定，适合整节改写与审稿回复。'],
        ['Effidit', 'effidit', '中文句子润色与词语搭配，适合学术表达。'],
        ['Wordtune', 'wordtune', '英文改写与语气调整，适合非母语写作。'],
        ['QuillBot', 'quillbot', '英文改写与语法检查，适合降重前先理顺句子。'],
      ],
      compare: ['/compare/wordtune-vs-effidit', 'Wordtune vs Effidit'],
    },
    {
      no: '04',
      title: '图表：机制图与数据图分开做',
      body: [
        '机制图/流程图用生成或模板工具起步，但「必须自己重画关键结构」：箭头方向、层级和标签错了，审稿人一眼能看出来。',
        '数据图不要用生成式工具“画一个差不多的”，直接用自己的数据做。图表的价值是可复现，不是好看。',
      ],
      picks: [
        ['SciDraw AI', 'sci-draw', '文字描述生成论文配图与机制示意图，适合起稿。'],
        ['Graphy', 'graphy', '把数据快速做成可发表的图表，适合结果页。'],
        ['VisDoc', 'visdoc', '自然语言生成图表，适合探索性可视化。'],
      ],
      compare: ['/compare/graphy-vs-graphmaker', 'Graphy vs GraphMaker'],
    },
    {
      no: '05',
      title: '查重与 AIGC 检测：当参考，不当判决',
      body: [
        '查重报告告诉你“哪些句子与已有文献高度重合”，不告诉你“是否抄袭”。引用格式不规范、方法描述雷同，都会造成高重复率。',
        'AIGC 检测的误报率不低，尤其是非母语写作和高度模板化的方法部分。被标红时，先看具体段落，再决定改还是留；保留写作过程稿与版本记录，比争论检测结果有用。',
      ],
      picks: [
        ['Turnitin', 'turnitin', '高校常用的相似度检测，适合提交前自查。'],
        ['GPTZero', 'gptzero', 'AIGC 文本检测，适合了解风险段落。'],
        ['Originality.ai', 'originality-ai-checker', '面向内容团队的 AI 检测与抄袭检查。'],
      ],
      compare: ['/compare/gptzero-vs-turnitin', 'GPTZero vs Turnitin'],
    },
  ],
  table: {
    id: 'time-budget',
    title: '一篇 8,000 字论文，时间花在哪',
    columns: ['环节', '实际耗时', 'AI 能帮的部分'],
    rows: [
      ['选题与检索', '1–2 天', '画地图、查漏'],
      ['精读与矩阵', '3–5 天', '摘要、翻译、抽取'],
      ['写作与改写', '5–10 天', '结构、扩写、润色'],
      ['图表', '1–2 天', '起稿、样式'],
      ['查重与投稿', '1–2 天', '自查、cover letter'],
    ],
    footnote:
      '合计约 2–3 周，不含实验与返修。AI 省的是检索与表达的时间，不省读和想的时间。',
  },
  pitfallsTitle: '六个最常见的坑',
  pitfalls: [
    ['让 AI 编参考文献', '生成式模型会给出看似完整、实际不存在的引用。每条引用都要能在数据库里查到 DOI。'],
    ['只搜英文或只搜中文', '中文社科与英文期刊的结论经常互补。两边各搜一轮，再决定范围。'],
    ['综述写成罗列', '“A 发现…B 发现…”不是综述。按争议点或方法分组，最后给出自己的判断。'],
    ['图表直接截图', '分辨率、字体、色盲友好度都不达标。用原始数据重画，导出矢量图。'],
    ['把检测报告当判决', '查重与 AIGC 检测都有误报。看段落、看证据，不要为了降数字把句子改坏。'],
    ['不看期刊 AI 政策', '不同期刊对 AI 辅助写作、AI 生成图像的要求不同。投稿前读作者指南，必要时声明。'],
  ],
  nextSteps: [
    {
      href: '/tools?cat=ai-academic-tools',
      label: '浏览全部学术研究工具',
      note: '想找本文没提到的备选。',
    },
    {
      href: '/decide',
      label: '用「帮我选」按任务与预算缩小范围',
      note: '不确定先试哪个时用。',
    },
    {
      href: '/guides/short-drama',
      label: '另一条链：短剧从剧本到成片',
      note: '看工具链怎么按工序组织。',
    },
  ],
} as const satisfies GuideData;

export default function PaperGuidePage() {
  return (
    <div data-font="guides-paper">
      <GuideArticle data={GUIDE} />
    </div>
  );
}
import content from './content.json';
import curation from './curation.json';

export const site = {
  name: '花皮 HuaPi2d',
  url: 'https://huapi2d.github.io',
  blogUrl: 'https://blog.huapi2d.xyz/',
  videoUrl: 'https://video.huapi2d.xyz/',
  githubUrl: 'https://github.com/HuaPi2d',
  giteeUrl: 'https://gitee.com/HUAPI2D',
};

export const withUtm = (url: string, campaign: string) => {
  const target = new URL(url);
  target.searchParams.set('utm_source', 'github_home');
  target.searchParams.set('utm_medium', 'referral');
  target.searchParams.set('utm_campaign', campaign);
  return target.href;
};

export const postLink = (url: string) => withUtm(url, 'article');

export const blogLink = withUtm(site.blogUrl, 'blog_home');
export const videoLink = withUtm(site.videoUrl, 'video_library');

const categoryLabels: Record<string, string> = {
  course: '课程',
};

export const displayCategory = (category: string) =>
  categoryLabels[category] ?? category;

export const posts = content;

export type Post = (typeof content.recent)[number];
export type FeaturedPost = typeof content.featured;

export const projects = [
  {
    index: '01',
    title: 'LearnToLearn',
    subtitle: 'AI 学习助手',
    description:
      '基于 Vue 与 Django 的开源学习助手，支持 AI 对话、知识点抽取、知识树与 PDF 工作台。',
    tags: ['Vue', 'Django', 'AI'],
    links: [
      { label: 'Gitee 仓库', href: 'https://gitee.com/HUAPI2D/learn-to-learn' },
      {
        label: '部署教程',
        href: postLink(
          content.featured.url,
        ),
      },
    ],
  },
  {
    index: '02',
    title: '花皮的百草园',
    subtitle: '技术博客',
    description:
      '记录编程开发、网络安全、控制理论与日常学习，持续更新成体系的学习笔记。',
    tags: ['Hexo', '技术笔记'],
    links: [{ label: '访问博客', href: blogLink }],
  },
  {
    index: '03',
    title: 'QT-Liguist-Promax',
    subtitle: 'Qt 翻译工具',
    description:
      '批量处理 Qt lupdate 生成的 .ts 翻译文件，调用翻译接口完成初步翻译，供后续校对使用。',
    tags: ['Python', 'Qt'],
    links: [
      { label: 'GitHub 仓库', href: 'https://github.com/HuaPi2d/QT-Liguist-Promax' },
    ],
  },
];

export const focusAreas = [
  '编程开发',
  '网络安全',
  '控制理论',
  'MATLAB 仿真',
  'Qt / C++',
];

export const year = new Date().getFullYear();

export const featuredMark = content.featured.mark || curation.featuredMark || '01';

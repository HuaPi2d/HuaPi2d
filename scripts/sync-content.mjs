#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BLOG = (process.env.BLOG_URL || 'https://blog.huapi2d.xyz').replace(/\/$/, '');
const OUT = path.join(root, 'src', 'data', 'content.json');
const CURATION = JSON.parse(
  await readFile(path.join(root, 'src', 'data', 'curation.json'), 'utf8'),
);
const USER_AGENT = 'HuaPi2dHomepageSync/1.0 (+https://huapi2d.github.io/)';

const decodeEntities = (value) =>
  value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, digits) => String.fromCodePoint(Number(digits)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

const plainText = (value) =>
  decodeEntities(value.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();

async function fetchText(url) {
  const response = await fetch(url, {
    headers: {
      'user-agent': USER_AGENT,
      accept: 'text/html,application/xml;q=0.9,*/*;q=0.8',
    },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.text();
}

function parsePosts(html) {
  const posts = [];
  const cardRe = /<article class="post-card">([\s\S]*?)<\/article>/g;
  let match;
  while ((match = cardRe.exec(html))) {
    const body = match[1];
    const titleMatch = body.match(
      /<h2 class="post-card-title">\s*<a href="([^"]+)">([\s\S]*?)<\/a>/,
    );
    const dateMatch = body.match(/<time datetime="([^"]+)">([^<]+)<\/time>/);
    if (!titleMatch || !dateMatch) continue;

    const categories = [...body.matchAll(/class="meta-link"[^>]*>([\s\S]*?)<\/a>/g)]
      .map((item) => plainText(item[1]))
      .filter(Boolean);
    const summaryMatch = body.match(/<p class="post-summary">([\s\S]*?)<\/p>/);

    posts.push({
      title: plainText(titleMatch[2]),
      url: new URL(decodeEntities(titleMatch[1]).trim(), `${BLOG}/`).href,
      date: plainText(dateMatch[2]) || dateMatch[1].slice(0, 10),
      isoDate: dateMatch[1],
      category: categories[0] ?? '',
      summary: summaryMatch ? plainText(summaryMatch[1]) : '',
    });
  }
  return posts;
}

async function main() {
  const [sitemapXml, homeHtml] = await Promise.all([
    fetchText(`${BLOG}/sitemap.xml`),
    fetchText(`${BLOG}/`),
  ]);

  const pageNumbers = [...homeHtml.matchAll(/href="\/page\/(\d+)\/"/g)].map((m) =>
    Number(m[1]),
  );
  const lastPage = Math.min(Math.max(1, ...pageNumbers), 20);
  const extraPages = await Promise.all(
    Array.from({ length: lastPage - 1 }, (_, index) =>
      fetchText(`${BLOG}/page/${index + 2}/`),
    ),
  );

  const allPosts = [];
  const seen = new Set();
  for (const html of [homeHtml, ...extraPages]) {
    for (const post of parsePosts(html)) {
      if (seen.has(post.url)) continue;
      seen.add(post.url);
      allPosts.push(post);
    }
  }
  if (allPosts.length === 0) throw new Error('no posts parsed from blog');

  const locs = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const postCount =
    locs.filter((url) => /\/\d{4}\/\d{2}\/\d{2}\//.test(url)).length || allPosts.length;
  const categoryCount =
    locs.filter((url) => /\/categories\/[^<]+\/$/.test(url)).length ||
    new Set(allPosts.map((post) => post.category).filter(Boolean)).size;

  const latestPostDate = allPosts.reduce(
    (latest, post) => (post.date > latest ? post.date : latest),
    allPosts[0].date,
  );

  const byTitle = new Map(allPosts.map((post) => [post.title, post]));
  let featured = byTitle.get(CURATION.featuredTitle);
  if (!featured) {
    featured = allPosts[0];
    console.warn(`[sync] featured title not found, fallback to: ${featured.title}`);
  }

  const startHere = [];
  for (const title of CURATION.startHereTitles ?? []) {
    const post = byTitle.get(title);
    if (post && post.url !== featured.url && !startHere.includes(post)) {
      startHere.push(post);
    } else if (!post) {
      console.warn(`[sync] start-here title not found: ${title}`);
    }
  }
  for (const post of allPosts) {
    if (startHere.length >= 3) break;
    if (post.url === featured.url || startHere.includes(post)) continue;
    startHere.push(post);
  }

  const recent = allPosts
    .filter(
      (post) =>
        post.url !== featured.url && !startHere.some((picked) => picked.url === post.url),
    )
    .slice(0, 4);

  const payload = {
    syncedAt: new Date().toISOString(),
    source: `${BLOG}/`,
    stats: {
      posts: postCount,
      categories: categoryCount,
      latestPostDate,
      updatedTo: latestPostDate.slice(0, 7),
    },
    featured: { ...featured, mark: CURATION.featuredMark || '' },
    recent,
    startHere,
  };

  await writeFile(OUT, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  console.log(
    `[sync] ${payload.stats.posts} posts / ${payload.stats.categories} categories, latest ${latestPostDate}; featured: ${featured.title}`,
  );
}

main().catch((error) => {
  console.error(`[sync] failed: ${error.message}`);
  if (existsSync(OUT)) {
    console.warn('[sync] keeping existing src/data/content.json');
    process.exit(0);
  }
  process.exit(1);
});

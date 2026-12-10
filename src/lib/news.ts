// 한인 뉴스 제목 모음 (Google 뉴스 한국어 RSS) — 웹사이트 web/lib/news.ts와 같은 규칙.
// 기사 본문은 가져오지 않고 제목, 언론사, 시간, 원문 링크만 보여 줌.
export type NewsItem = {
  title: string;
  link: string;
  source: string;
  publishedAt: string; // ISO
};

// 전국과 지역별 검색어. 지역 이름은 한인 언론이 실제로 쓰는 표기
export const NEWS_QUERIES: Record<string, string> = {
  CANADA: "캐나다 한인 OR 캐나다 교민",
  AB: "캘거리 한인 OR 에드먼턴 한인 OR 앨버타 한인",
  BC: "밴쿠버 한인 OR BC주 한인",
  ON: "토론토 한인 OR 온타리오 한인",
  QC: "몬트리올 한인 OR 퀘벡 한인",
  MB: "위니펙 한인",
  SK: "새스커툰 한인 OR 리자이나 한인",
  NS: "핼리팩스 한인",
  NB: "뉴브런즈윅 한인",
  NL: "뉴펀들랜드 한인",
  PE: "PEI 한인 OR 프린스에드워드아일랜드 한인",
  TERR: "유콘 한인 OR 화이트호스 한인",
};

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&apos;": "'" };
const decode = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&(amp|lt|gt|quot|apos|#39);/g, (m) => ENTITIES[m] ?? m)
    .trim();

// RSS(XML)에서 <item>마다 제목·링크·언론사·시간을 꺼냄
export function parseNewsRss(xml: string): NewsItem[] {
  const items: NewsItem[] = [];
  const seen = new Set<string>();
  for (const [, block] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const pick = (tag: string) => decode(block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`))?.[1] ?? "");
    const source = pick("source");
    // Google 뉴스 제목 끝의 " - 언론사"는 따로 보여 주므로 뗌
    let title = pick("title");
    if (source && title.endsWith(` - ${source}`)) title = title.slice(0, -(source.length + 3));
    const link = pick("link");
    const date = new Date(pick("pubDate"));
    if (!title || !link.startsWith("https://") || Number.isNaN(date.getTime())) continue;
    if (/지면보기|오늘의 운세|부고/.test(title)) continue; // 기사가 아닌 항목
    if (seen.has(title)) continue; // 같은 기사가 여러 검색어에 걸리면 한 번만
    seen.add(title);
    items.push({ title, link, source: source || "뉴스", publishedAt: date.toISOString() });
  }
  return items.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

const memory = new Map<string, { at: number; items: NewsItem[] }>();

// 같은 검색어는 1시간 동안 다시 받지 않음. 실패하면 빈 목록
export async function getNews(key: string, limit = 20): Promise<NewsItem[]> {
  const hit = memory.get(key);
  if (hit && Date.now() - hit.at < 60 * 60 * 1000) return hit.items.slice(0, limit);
  const query = NEWS_QUERIES[key] ?? NEWS_QUERIES.CANADA;
  try {
    const res = await fetch(`https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=ko&gl=KR&ceid=KR:ko`);
    const items = res.ok ? parseNewsRss(await res.text()) : [];
    if (items.length) memory.set(key, { at: Date.now(), items });
    return items.slice(0, limit);
  } catch {
    return [];
  }
}

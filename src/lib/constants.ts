// 웹 저장소(canada-korean-community)의 web/lib/constants.ts와 똑같이 유지합니다. 지역·게시판을 바꾸면 양쪽 다 고칩니다.
// 지역(주) 목록 — slug는 URL에 쓰는 소문자 코드, code는 DB에 저장되는 값
export type Province = {
  code: string;
  slug: string;
  name: string;
  en: string;
  cities: string;
  main: string;
  short: string; // 휴대폰처럼 좁은 화면에서 쓰는 짧은 이름
  abbr: string; // 글 목록에서 쓰는 주 약자 (캐나다 주소에 쓰는 2글자, 준주는 TER). 길이가 같아서 목록이 가지런함
  bg: string;
  acc: string;
  wide?: boolean;
};

// 앨버타는 주 꽃인 들장미(wild rose) 분홍. 빨강은 단풍잎·글쓰기 버튼 전용이라 지역 색으로 쓰지 않음
export const PROVINCES: Province[] = [
  { code: "AB", abbr: "AB", short: "앨버타", slug: "ab", name: "앨버타", en: "Alberta", cities: "캘거리, 에드먼턴, 레드디어", main: "캘거리", bg: "#FCE4EF", acc: "#B8175A" },
  { code: "BC", abbr: "BC", short: "BC", slug: "bc", name: "브리티시컬럼비아", en: "British Columbia", cities: "밴쿠버, 버나비, 리치먼드", main: "밴쿠버", bg: "#D9F0E6", acc: "#0B6B4F" },
  { code: "ON", abbr: "ON", short: "온타리오", slug: "on", name: "온타리오", en: "Ontario", cities: "토론토, 미시사가, 마컴", main: "토론토", bg: "#DCE8FF", acc: "#1D4ED8" },
  { code: "QC", abbr: "QC", short: "퀘벡", slug: "qc", name: "퀘벡", en: "Quebec", cities: "몬트리올, 라발", main: "몬트리올", bg: "#E9E2FF", acc: "#5B3ED6" },
  { code: "MB", abbr: "MB", short: "매니토바", slug: "mb", name: "매니토바", en: "Manitoba", cities: "위니펙", main: "위니펙", bg: "#FFEDBE", acc: "#8A5B00" },
  { code: "SK", abbr: "SK", short: "서스캐처원", slug: "sk", name: "서스캐처원", en: "Saskatchewan", cities: "새스커툰, 리자이나", main: "새스커툰", bg: "#E2F2C9", acc: "#3F6B12" },
  { code: "NS", abbr: "NS", short: "노바스코샤", slug: "ns", name: "노바스코샤", en: "Nova Scotia", cities: "핼리팩스", main: "핼리팩스", bg: "#D6EEFA", acc: "#075E85" },
  { code: "NB", abbr: "NB", short: "뉴브런즈윅", slug: "nb", name: "뉴브런즈윅", en: "New Brunswick", cities: "멍턴, 프레더릭턴", main: "멍턴", bg: "#D5F3EE", acc: "#0F6E66" },
  { code: "NL", abbr: "NL", short: "뉴펀들랜드", slug: "nl", name: "뉴펀들랜드 래브라도", en: "Newfoundland", cities: "세인트존스", main: "세인트존스", bg: "#E4E7EC", acc: "#334155" },
  { code: "PE", abbr: "PE", short: "PEI", slug: "pe", name: "프린스에드워드아일랜드", en: "Prince Edward Island", cities: "샬럿타운", main: "샬럿타운", bg: "#FFF0C2", acc: "#7A4A00" },
  { code: "TERR", abbr: "TER", short: "준주", slug: "terr", name: "준주", en: "Territories", cities: "유콘, 노스웨스트, 누나부트", main: "화이트호스", bg: "#EDEDEA", acc: "#3F3F46", wide: true },
];

export const BOARDS = [
  // color: 태그 글자색, tint: 태그 배경색 (처음 프로토타입의 게시판 색)
  { id: "jobs", name: "구인구직", desc: "일자리, 알바, 직원 구하기", color: "#B4530F", tint: "#FFEBDA" },
  { id: "market", name: "팔고사기", desc: "중고 거래, 무료 나눔", color: "#0B6B4F", tint: "#DDF2E8" },
  { id: "rent", name: "렌트", desc: "집, 콘도, 룸렌트 찾기", color: "#1D4ED8", tint: "#E1EBFF" },
  { id: "homestay", name: "홈스테이", desc: "단기 숙소, 하숙, 민박", color: "#0B6B7A", tint: "#DBF2F5" },
  { id: "free", name: "자유게시판", desc: "동네 이야기, 일상 수다", color: "#5B3ED6", tint: "#ECE6FF" },
  { id: "qna", name: "묻고 답하기", desc: "궁금한 건 물어보고 답하기", color: "#9D1C4E", tint: "#FFE1EB" },
  { id: "life", name: "생활정보", desc: "정착, 면허, 생활 꿀팁", color: "#8A5B00", tint: "#FFF0C8" },
] as const;

export type BoardId = (typeof BOARDS)[number]["id"];

export function findProvince(slug: string): Province | undefined {
  return PROVINCES.find((p) => p.slug === slug.toLowerCase());
}

// "캐나다 전체" 목록 (/all, /all/jobs). 홈의 각 상자 "더보기"가 여기로 옴. DB에는 이런 지역 코드가 없고, 목록에서 지역을 거르지 않는다는 뜻
export const CANADA: Province = {
  code: "ALL", slug: "all", name: "캐나다 전체", en: "Canada", cities: "모든 지역의 글을 한곳에서", main: "전체",
  short: "전체", abbr: "ALL", bg: "#eceef1", acc: "#24262b",
};

// 지역 페이지 주소용: 11개 지역 + all
export function findArea(slug: string): Province | undefined {
  return slug.toLowerCase() === CANADA.slug ? CANADA : findProvince(slug);
}

export function isBoardId(value: string): value is BoardId {
  return BOARDS.some((b) => b.id === value);
}

export function boardName(id: string): string {
  return BOARDS.find((b) => b.id === id)?.name ?? "";
}

export function boardOf(id: string) {
  return BOARDS.find((b) => b.id === id);
}

export function provinceByCode(code: string) {
  return PROVINCES.find((p) => p.code === code);
}

// 여러 화면에서 쓰는 작은 조각들
import { useState } from "react";
import { Link, type Href } from "expo-router";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type PressableProps } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { boardOf, provinceByCode } from "@/lib/constants";
import type { PostListItem } from "@/lib/supabase";
import type { NewsItem } from "@/lib/news";
import { openURL } from "expo-linking";
import { timeAgo } from "@/lib/time";
import { C } from "@/lib/theme";

// 게시판 이름 태그. 지역 안에서는 지역 색 하나(color/tint)로 덮어씀
export function BoardTag({ board, color, tint }: { board: string; color?: string; tint?: string }) {
  const b = boardOf(board);
  if (!b) return null;
  return (
    <View style={[s.tag, { backgroundColor: tint ?? b.tint }]}>
      <Text style={[s.tagText, { color: color ?? b.color }]}>{b.name}</Text>
    </View>
  );
}

// 가격이 의미 있는 게시판 (웹 PRICE_BOARDS와 같음)
export const PRICE_BOARDS = ["market", "rent", "homestay"];

// 지역 약자 (AB·BC·ON… 같은 길이). 한글·영어가 섞이지 않게 목록에서는 이것만 씀
export function ProvCode({ code }: { code: string }) {
  const prov = provinceByCode(code);
  if (!prov) return null;
  return (
    <Text accessibilityLabel={prov.name} style={[s.prov, { color: prov.acc }]}>
      {prov.abbr}
    </Text>
  );
}

// 글 목록 한 줄: [지역 약자] 태그 + 제목 + 댓글 수 / [가격] 글쓴이 · 시간 · 좋아요 · 조회
// 가격은 가격 게시판 목록(showPrice)에서만 둘째 줄 맨 앞에
export function PostRow({
  post,
  showBoard,
  showProv,
  showPrice,
  tagColor,
}: {
  post: PostListItem;
  showBoard: boolean;
  showProv?: boolean;
  showPrice?: boolean;
  tagColor?: { color: string; tint: string };
}) {
  const comments = post.comments[0]?.count ?? 0;
  return (
    <Link href={`/post/${post.id}`} asChild>
      <Pressable style={s.row} android_ripple={{ color: C.frost }}>
        <View style={s.titleLine}>
          {showProv && <ProvCode code={post.prov} />}
          {showBoard && <BoardTag board={post.board} color={tagColor?.color} tint={tagColor?.tint} />}
          <Text style={s.title} numberOfLines={1}>
            {post.title}
          </Text>
          {comments > 0 && <Text style={s.comments}>{comments}</Text>}
          <NewBadge iso={post.created_at} />
        </View>
        <View style={s.meta}>
          {showPrice && post.price ? <Text style={s.price}>{post.price}</Text> : null}
          {/* 글쓴이는 진한 회색으로 따로 보이게, 좋아요·조회는 글자 대신 작은 그림 + 숫자 (웹과 같음) */}
          <Text style={s.author} numberOfLines={1}>
            {post.author?.nickname ?? "알 수 없음"}
          </Text>
          <Text style={s.metaText}>{timeAgo(post.created_at)}</Text>
          {(post.likes?.[0]?.count ?? 0) > 0 && (
            <View style={s.stat} accessibilityLabel={`좋아요 ${post.likes![0].count}`}>
              <HeartIcon />
              <Text style={s.metaText}>{post.likes![0].count}</Text>
            </View>
          )}
          <View style={s.stat} accessibilityLabel={`조회 ${post.views}`}>
            <EyeIcon />
            <Text style={s.metaText}>{post.views.toLocaleString()}</Text>
          </View>
        </View>
      </Pressable>
    </Link>
  );
}

function HeartIcon() {
  return (
    <Svg viewBox="0 0 24 24" width={13} height={13} fill="none">
      <Path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" stroke={C.mist} strokeWidth={2} strokeLinejoin="round" />
    </Svg>
  );
}

function EyeIcon() {
  return (
    <Svg viewBox="0 0 24 24" width={14} height={14} fill="none">
      <Path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" stroke={C.mist} strokeWidth={2} strokeLinejoin="round" />
      <Circle cx={12} cy={12} r={2.8} stroke={C.mist} strokeWidth={2} />
    </Svg>
  );
}

// 24시간 안에 올라온 글 표시 "N"
export function NewBadge({ iso }: { iso: string }) {
  const [now] = useState(() => Date.now()); // 화면에 처음 그릴 때의 시각으로 고정 (다시 그릴 때마다 바뀌지 않게)
  if (now - new Date(iso).getTime() > 24 * 60 * 60 * 1000) return null;
  return (
    <View accessibilityLabel="새 글" style={s.newBadge}>
      <Text style={s.newBadgeText}>N</Text>
    </View>
  );
}

export function NewsRow({ item }: { item: NewsItem }) {
  return (
    <Pressable onPress={() => openURL(item.link)} style={({ pressed }) => [s.row, pressed && { backgroundColor: C.snow }]}>
      <Text style={s.newsTitle} numberOfLines={2}>
        {item.title}
      </Text>
      <View style={s.meta}>
        <Text style={[s.metaText, { color: C.fog, fontWeight: "500" }]}>{item.source}</Text>
        <Text style={s.metaText}>{timeAgo(item.publishedAt)}</Text>
      </View>
    </Pressable>
  );
}

// 상자 제목 줄. icon을 주면 게시판 상자처럼 제목 앞에 작은 아이콘 칸 (웹 PanelHead와 같은 모양)
export function SectionTitle({ children, right, icon }: { children: string; right?: React.ReactNode; icon?: keyof typeof SECTION_ICONS }) {
  return (
    <View style={[s.sectionHead, icon && s.sectionHeadIcon]}>
      {icon && <View style={s.sectionIcon}>{SECTION_ICONS[icon]}</View>}
      <Text style={[s.sectionTitle, icon && { flex: 1, fontSize: 15 }]}>{children}</Text>
      {right}
    </View>
  );
}

const ICON = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none" } as const;
const STROKE = { stroke: C.slate, strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const SECTION_ICONS = {
  latest: (
    <Svg {...ICON}>
      <Circle cx={12} cy={12} r={8} {...STROKE} />
      <Path d="M12 8v4l2.5 2" {...STROKE} />
    </Svg>
  ),
  popular: (
    <Svg {...ICON}>
      <Path d="M4 17l5-5 3.5 3.5L20 8" {...STROKE} />
      <Path d="M15 8h5v5" {...STROKE} />
    </Svg>
  ),
  news: (
    <Svg {...ICON}>
      <Path d="M5 5h11v14H7a2 2 0 0 1-2-2V5Z" {...STROKE} />
      <Path d="M16 9h3v8a2 2 0 0 1-2 2" {...STROKE} />
      <Path d="M8 9h5M8 12.5h5M8 16h3" {...STROKE} />
    </Svg>
  ),
  region: (
    <Svg {...ICON}>
      <Path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" {...STROKE} />
      <Circle cx={12} cy={10} r={2.3} {...STROKE} />
    </Svg>
  ),
};

// 상자 오른쪽 "더보기 >" (웹 MoreLink와 같음)
export function MoreLink({ href, label }: { href: Href; label?: string }) {
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="link" accessibilityLabel={label ?? "더보기"} hitSlop={8} style={s.more}>
        <Text style={s.moreText}>더보기</Text>
        <Svg width={13} height={13} viewBox="0 0 24 24" fill="none">
          <Path d="M9 5l7 7-7 7" stroke={C.fog} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </Pressable>
    </Link>
  );
}

// 빨간(글쓰기) 버튼과 테두리 버튼
export function Button({
  title,
  variant = "primary",
  loading,
  ...rest
}: PressableProps & { title: string; variant?: "primary" | "outline"; loading?: boolean }) {
  const primary = variant === "primary";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      {...rest}
      disabled={loading || rest.disabled}
      style={({ pressed }) => [
        s.button,
        primary ? { backgroundColor: pressed ? C.mapleDark : C.maple } : { borderWidth: 1, borderColor: C.line, backgroundColor: pressed ? C.snow : C.paper },
        (loading || rest.disabled) && { opacity: 0.6 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={primary ? "#fff" : C.slate} />
      ) : (
        <Text style={[s.buttonText, { color: primary ? "#fff" : C.slate }]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function TextLink({ href, children }: { href: Href; children: string }) {
  return (
    <Link href={href} style={s.textLink}>
      {children}
    </Link>
  );
}

export const Empty = ({ children }: { children: string }) => <Text style={s.empty}>{children}</Text>;

const s = StyleSheet.create({
  newBadge: { flexShrink: 0, backgroundColor: C.maple, borderRadius: 3, paddingHorizontal: 4 },
  newBadgeText: { color: "#fff", fontSize: 10.5, fontWeight: "600", lineHeight: 15 },
  tag: { flexShrink: 0, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 1 },
  tagText: { fontSize: 12.5, fontWeight: "500", lineHeight: 19 },
  row: { paddingHorizontal: 16, paddingVertical: 11, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.frost, backgroundColor: C.paper },
  titleLine: { flexDirection: "row", alignItems: "center", gap: 6 },
  prov: { flexShrink: 0, width: 26, fontSize: 12.5, fontWeight: "600" },
  title: { flexShrink: 1, fontSize: 15, color: C.slate },
  comments: { flexShrink: 0, fontSize: 13, fontWeight: "600", color: C.maple, marginLeft: 2 },
  price: { fontSize: 13.5, fontWeight: "600", color: C.slate },
  meta: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 4 },
  author: { flexShrink: 1, maxWidth: 140, fontSize: 13, fontWeight: "500", color: C.fog },
  stat: { flexDirection: "row", alignItems: "center", gap: 3 },
  metaText: { fontSize: 13, color: C.mist },
  newsTitle: { fontSize: 14.5, lineHeight: 20, color: C.slate },
  sectionHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginTop: 8, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10, backgroundColor: C.paper, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.frost },
  sectionTitle: { fontSize: 16, fontWeight: "600", color: C.slate },
  sectionHeadIcon: { alignItems: "center", gap: 8, paddingTop: 10, paddingBottom: 10 },
  sectionIcon: { width: 28, height: 28, borderRadius: 6, backgroundColor: C.snow, alignItems: "center", justifyContent: "center" },
  more: { flexDirection: "row", alignItems: "center", gap: 2 },
  moreText: { fontSize: 13, color: C.fog },
  button: { height: 48, borderRadius: 8, alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  buttonText: { fontSize: 16, fontWeight: "500" },
  textLink: { fontSize: 13.5, color: C.fog },
  empty: { paddingVertical: 48, textAlign: "center", fontSize: 15, color: C.fog, backgroundColor: C.paper },
});

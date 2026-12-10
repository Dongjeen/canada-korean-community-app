// 여러 화면에서 쓰는 작은 조각들
import { useState } from "react";
import { Link, type Href } from "expo-router";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type PressableProps } from "react-native";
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

// 글 목록 한 줄: 태그 + 제목 + 댓글 수 + 가격 / 글쓴이 · 시간 · 조회
export function PostRow({
  post,
  showBoard,
  showProv,
  tagColor,
}: {
  post: PostListItem;
  showBoard: boolean;
  showProv?: boolean;
  tagColor?: { color: string; tint: string };
}) {
  const prov = showProv ? provinceByCode(post.prov) : undefined;
  const comments = post.comments[0]?.count ?? 0;
  return (
    <Link href={`/post/${post.id}`} asChild>
      <Pressable style={s.row} android_ripple={{ color: C.frost }}>
        <View style={s.titleLine}>
          {prov && <Text style={[s.prov, { color: prov.acc }]} numberOfLines={1}>{prov.short}</Text>}
          {showBoard && <BoardTag board={post.board} color={tagColor?.color} tint={tagColor?.tint} />}
          <Text style={s.title} numberOfLines={1}>
            {post.title}
          </Text>
          {comments > 0 && <Text style={s.comments}>{comments}</Text>}
          <NewBadge iso={post.created_at} />
          {post.price ? <Text style={s.price} numberOfLines={1}>{post.price}</Text> : null}
        </View>
        <View style={s.meta}>
          <Text style={s.metaText}>{post.author?.nickname ?? "알 수 없음"}</Text>
          <Text style={s.metaText}>{timeAgo(post.created_at)}</Text>
          {(post.likes?.[0]?.count ?? 0) > 0 && <Text style={s.metaText}>좋아요 {post.likes![0].count}</Text>}
          <Text style={s.metaText}>조회 {post.views.toLocaleString()}</Text>
        </View>
      </Pressable>
    </Link>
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

export function SectionTitle({ children, right }: { children: string; right?: React.ReactNode }) {
  return (
    <View style={s.sectionHead}>
      <Text style={s.sectionTitle}>{children}</Text>
      {right}
    </View>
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
        primary ? { backgroundColor: pressed ? C.mapleDark : C.maple } : { borderWidth: 1, borderColor: C.frost, backgroundColor: pressed ? C.snow : C.paper },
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
  prov: { flexShrink: 0, fontSize: 13, fontWeight: "500" },
  title: { flexShrink: 1, fontSize: 15, color: C.slate },
  comments: { flexShrink: 0, fontSize: 13, fontWeight: "600", color: C.maple },
  price: { flexShrink: 0, marginLeft: "auto", paddingLeft: 10, fontSize: 14, fontWeight: "600", color: C.slate },
  meta: { flexDirection: "row", gap: 10, marginTop: 3 },
  metaText: { fontSize: 13, color: C.mist },
  newsTitle: { fontSize: 14.5, lineHeight: 20, color: C.slate },
  sectionHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginTop: 8, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10, backgroundColor: C.paper, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.frost },
  sectionTitle: { fontSize: 16, fontWeight: "600", color: C.slate },
  button: { height: 48, borderRadius: 8, alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  buttonText: { fontSize: 16, fontWeight: "500" },
  textLink: { fontSize: 13.5, color: C.fog },
  empty: { paddingVertical: 48, textAlign: "center", fontSize: 15, color: C.fog, backgroundColor: C.paper },
});

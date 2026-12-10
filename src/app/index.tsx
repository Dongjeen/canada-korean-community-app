// 홈 (포털형, 웹과 같은 구성): 지역 바로가기(+ 내 지역) → 최신 글 → 인기 글 → 게시판별 최신 글 → 한인 뉴스
import { useCallback, useState } from "react";
import { Link, Stack, useFocusEffect } from "expo-router";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { BOARDS, PROVINCES, provinceByCode } from "@/lib/constants";
import { useAuth } from "@/lib/auth";
import { BoardIcon } from "@/components/BoardIcon";
import { getNews, type NewsItem } from "@/lib/news";
import { POST_LIST_SELECT, supabase, type PostListItem } from "@/lib/supabase";
import { Empty, MoreLink, NewsRow, PostRow, PRICE_BOARDS, ProvCode, SectionTitle } from "@/components/ui";
import { HeaderUser } from "@/components/HeaderUser";
import { Logo } from "@/components/Logo";
import { C } from "@/lib/theme";

export default function Home() {
  const [posts, setPosts] = useState<PostListItem[] | null>(null);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [popular, setPopular] = useState<PostListItem[]>([]);
  const [byBoard, setByBoard] = useState<Record<string, PostListItem[]>>({});
  const [homeProv, setHomeProv] = useState<string | null>(null);
  const { userId } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const latestQ = supabase.from("posts").select(POST_LIST_SELECT).order("created_at", { ascending: false }).limit(15);
    const popularQ = supabase.from("posts").select(POST_LIST_SELECT).order("views", { ascending: false }).limit(7);
    const boardQs = BOARDS.map((b) =>
      supabase.from("posts").select(POST_LIST_SELECT).eq("board", b.id).order("created_at", { ascending: false }).limit(4)
    );
    const profileQ = userId ? supabase.from("profiles").select("home_prov").eq("id", userId).maybeSingle() : null;
    const [latest, pop, n, profile, ...boards] = await Promise.all([latestQ, popularQ, getNews("CANADA", 5), profileQ, ...boardQs]);
    setPosts((latest.data ?? []) as unknown as PostListItem[]);
    setPopular((pop.data ?? []) as unknown as PostListItem[]);
    setNews(n);
    setHomeProv((profile?.data?.home_prov as string | undefined) ?? null);
    setByBoard(Object.fromEntries(BOARDS.map((b, i) => [b.id, (boards[i].data ?? []) as unknown as PostListItem[]])));
  }, [userId]);
  const mine = homeProv ? provinceByCode(homeProv) : undefined;

  // 다른 화면에서 돌아올 때마다 새로 읽음 (글을 올리거나 지운 뒤 바로 반영)
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return (
    <>
      <Stack.Screen
        options={{
          headerTitle: () => <Logo />,
          headerRight: () => <HeaderUser />,
        }}
      />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic" 
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }
      >
        <View style={s.box}>
        <SectionTitle
          icon="region"
          right={
            mine ? (
              <Link href={`/${mine.slug}`} style={StyleSheet.flatten([s.mine, { backgroundColor: mine.bg, color: mine.acc }])}>
                {`내 지역 ${mine.abbr}`}
              </Link>
            ) : undefined
          }
        >
          지역 게시판
        </SectionTitle>
        <View style={s.grid}>
          {PROVINCES.map((p) => (
            <Link key={p.code} href={`/${p.slug}`} asChild>
              <Pressable accessibilityLabel={`${p.name} ${p.main}`} style={StyleSheet.flatten([s.tile, { backgroundColor: p.bg }])}>
                <Text style={[s.tileName, { color: p.acc }]} numberOfLines={1}>
                  {p.abbr}
                </Text>
                <Text style={s.tileCity} numberOfLines={1}>
                  {p.main}
                </Text>
              </Pressable>
            </Link>
          ))}
        </View>
        </View>

        <SectionTitle icon="latest" right={<MoreLink href="/all" label="캐나다 전체 글 더보기" />}>
          캐나다 전체 최신 글
        </SectionTitle>
        {posts === null ? null : posts.length === 0 ? (
          <Empty>아직 올라온 글이 없어요.</Empty>
        ) : (
          posts.map((p) => <PostRow key={p.id} post={p} showBoard showProv />)
        )}

        {popular.length > 0 && (
          <SectionTitle icon="popular" right={<MoreLink href={{ pathname: "/[prov]", params: { prov: "all", sort: "views", period: "week" } }} label="인기 글 더보기" />}>
            인기 글
          </SectionTitle>
        )}
        {popular.map((p, i) => {
          return (
            <Link key={p.id} href={`/post/${p.id}`} asChild>
              <Pressable style={s.popRow}>
                <Text style={[s.popNum, { color: i < 3 ? C.slate : C.mist }]}>{i + 1}</Text>
                <Text style={s.popTitle} numberOfLines={1}>
                  {p.title}
                </Text>
                <ProvCode code={p.prov} />
              </Pressable>
            </Link>
          );
        })}

        {BOARDS.map((b) => {
          const list = byBoard[b.id] ?? [];
          return (
            <View key={b.id} style={s.boardBox}>
              <View style={s.boardHead}>
                <View style={[s.boardIcon, { backgroundColor: b.tint }]}>
                  <BoardIcon id={b.id} color={b.color} size={17} />
                </View>
                <Text style={[s.boardName, { flex: 1 }]}>{b.name}</Text>
                <MoreLink href={{ pathname: "/[prov]", params: { prov: "all", board: b.id } }} label={`${b.name} 더보기`} />
              </View>
              {list.length === 0 ? (
                <Text style={s.boardEmpty}>아직 글이 없어요.</Text>
              ) : (
                list.map((p) => {
                  return (
                    <Link key={p.id} href={`/post/${p.id}`} asChild>
                      <Pressable style={s.boardRow}>
                        <ProvCode code={p.prov} />
                        <Text style={s.popTitle} numberOfLines={1}>
                          {p.title}
                        </Text>
                        {PRICE_BOARDS.includes(b.id) && p.price ? <Text style={s.boardPrice}>{p.price}</Text> : null}
                      </Pressable>
                    </Link>
                  );
                })
              )}
            </View>
          );
        })}

        <SectionTitle icon="news" right={<MoreLink href="/news" label="한인 뉴스 더보기" />}>
          한인 뉴스
        </SectionTitle>
        {news.map((n) => (
          <NewsRow key={n.link} item={n} />
        ))}
        <View style={{ height: 32 }} />
      </ScrollView>
    </>
  );
}

const s = StyleSheet.create({
  box: { paddingBottom: 16, backgroundColor: C.paper },
  hRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingRight: 16 },
  mine: { borderRadius: 6, paddingHorizontal: 10, paddingVertical: 5, fontSize: 13, fontWeight: "500", overflow: "hidden" },
  popRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingVertical: 9, backgroundColor: C.paper },
  popNum: { width: 16, textAlign: "center", fontSize: 13, fontWeight: "600" },
  popTitle: { flexShrink: 1, fontSize: 14.5, color: C.slate },
  popProv: { flexShrink: 0, fontSize: 12.5, fontWeight: "500" },
  boardBox: { marginTop: 8, backgroundColor: C.paper, paddingBottom: 6 },
  boardHead: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.frost },
  boardIcon: { width: 28, height: 28, borderRadius: 6, alignItems: "center", justifyContent: "center" },
  boardName: { fontSize: 15, fontWeight: "600", color: C.slate },
  boardEmpty: { paddingHorizontal: 16, paddingVertical: 14, fontSize: 13.5, color: C.mist },
  boardRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingVertical: 7, backgroundColor: C.paper },
  boardPrice: { flexShrink: 0, marginLeft: "auto", paddingLeft: 8, fontSize: 13, fontWeight: "500", color: C.slate },
  h: { fontSize: 16, fontWeight: "600", color: C.slate, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 16, paddingTop: 14 },
  tile: { width: "31.6%", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10 },
  tileName: { fontSize: 15, fontWeight: "600" },
  tileCity: { marginTop: 1, fontSize: 12.5, color: "rgba(36,38,43,0.6)" },
});

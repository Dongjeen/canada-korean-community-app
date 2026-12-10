// 지역 게시판: 지역 이름 + 아이콘 카테고리(4칸×2줄) + 글 목록.
// 색: 카테고리 아이콘·태그는 게시판마다 고유 색, 지역 색은 지역 이름과 왼쪽 띠에만 (한 색으로 도배하지 않음)
// 카테고리는 주소 ?board=rent 로 바꿈 (화면을 새로 쌓지 않고 setParams)
import { useCallback, useRef, useState } from "react";
import { Link, Stack, router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from "react-native";
import { BOARDS, findArea, isBoardId } from "@/lib/constants";
import { POST_LIST_SELECT, supabase, type PostListItem } from "@/lib/supabase";
import { BoardIcon } from "@/components/BoardIcon";
import { Empty, PostRow, PRICE_BOARDS } from "@/components/ui";
import { HeaderUser } from "@/components/HeaderUser";
import { C } from "@/lib/theme";

// "전체"는 게시판 색이 없으니 글자색과 옅은 회색으로
const ALL = { id: "all", name: "전체", color: C.slate, tint: "#eceef1" };

// 정렬·기간 (웹 BoardList와 같은 이름). 앱은 DB에서 20개씩 이어서 받음 (아래로 내리면 더 불러옴)
const PAGE = 20;
const SORTS = [
  { id: "latest", name: "최신순", column: "created_at" },
  { id: "views", name: "조회순", column: "views" },
] as const;
const PERIODS = [
  { id: "all", name: "전체 기간", days: 0 },
  { id: "day", name: "오늘", days: 1 },
  { id: "week", name: "1주일", days: 7 },
  { id: "month", name: "1개월", days: 30 },
] as const;

export default function RegionBoard() {
  const params = useLocalSearchParams<{ prov: string; board?: string; sort?: string; period?: string }>();
  const prov = findArea(params.prov ?? ""); // 11개 지역 또는 all(캐나다 전체, 홈의 "더보기")
  const isAll = prov?.slug === "all";
  const board = params.board && isBoardId(params.board) ? params.board : "all";

  const [posts, setPosts] = useState<PostListItem[] | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [refreshing, setRefreshing] = useState(false);
  // 홈의 "인기 글 더보기"는 ?sort=views&period=week 로 들어옴
  const [sort, setSort] = useState<(typeof SORTS)[number]["id"]>(SORTS.find((x) => x.id === params.sort)?.id ?? "latest");
  const [period, setPeriod] = useState<(typeof PERIODS)[number]["id"]>(PERIODS.find((x) => x.id === params.period)?.id ?? "all");
  const [hasMore, setHasMore] = useState(false);
  const loadingMore = useRef(false);

  // from번째부터 20개. 정렬·기간은 DB에서 처리
  const fetchPage = useCallback(
    async (from: number) => {
      if (!prov) return [];
      const s = SORTS.find((x) => x.id === sort)!;
      const days = PERIODS.find((x) => x.id === period)!.days;
      let q = supabase
        .from("posts")
        .select(POST_LIST_SELECT)
        .order(s.column, { ascending: false })
        .order("id", { ascending: false })
        .range(from, from + PAGE - 1);
      if (!isAll) q = q.eq("prov", prov.code);
      if (board !== "all") q = q.eq("board", board);
      if (days) q = q.gte("created_at", new Date(Date.now() - days * 86_400_000).toISOString());
      const { data } = await q;
      return (data ?? []) as unknown as PostListItem[];
    },
    [prov, isAll, board, sort, period]
  );

  const load = useCallback(async () => {
    if (!prov) return;
    let countsQ = supabase.from("posts").select("board");
    if (!isAll) countsQ = countsQ.eq("prov", prov.code);
    const [first, all] = await Promise.all([fetchPage(0), countsQ]);
    setPosts(first);
    setHasMore(first.length === PAGE);
    const c: Record<string, number> = { all: all.data?.length ?? 0 };
    for (const r of all.data ?? []) c[r.board] = (c[r.board] ?? 0) + 1;
    setCounts(c);
  }, [prov, isAll, fetchPage]);

  async function loadMore() {
    if (!hasMore || loadingMore.current || !posts) return;
    loadingMore.current = true;
    const next = await fetchPage(posts.length);
    setPosts([...posts, ...next]);
    setHasMore(next.length === PAGE);
    loadingMore.current = false;
  }

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (!prov) return <Empty>없는 지역이에요.</Empty>;
  const current = BOARDS.find((b) => b.id === board);

  const header = (
    <View>
      <View style={s.top}>
      <View style={[s.band, { borderLeftColor: prov.acc }]}>
        <View style={{ flex: 1 }}>
          <Text style={[s.provName, { color: prov.acc }]}>{prov.name}</Text>
          <Text style={s.cities} numberOfLines={1}>
            {prov.cities}
          </Text>
        </View>
        <Link href={{ pathname: "/[prov]/write", params: { prov: prov.slug, ...(board !== "all" ? { board } : {}) } }} asChild>
          <Pressable style={s.write}>
            <Text style={s.writeText}>글쓰기</Text>
          </Pressable>
        </Link>
      </View>

      <View style={s.cats}>
        {[ALL, ...BOARDS].map((b) => {
          const active = b.id === board;
          return (
            <Pressable
              key={b.id}
              accessibilityRole="button"
              aria-selected={active}
              onPress={() => router.setParams({ board: b.id === "all" ? undefined : b.id })}
              style={({ pressed }) => [
                s.cat,
                active ? { backgroundColor: b.tint, borderColor: b.color } : pressed && { backgroundColor: C.snow },
              ]}
            >
              <BoardIcon id={b.id} color={b.color} size={20} />
              <Text style={[s.catText, active && { color: b.color, fontWeight: "600" }]} numberOfLines={1}>
                {b.name}
                <Text style={{ fontSize: 11.5, fontWeight: "400", color: C.mist }}> {counts[b.id] ?? 0}</Text>
              </Text>
            </Pressable>
          );
        })}
      </View>
      </View>
      <View style={s.listHead}>
        <Text style={s.listTitle}>
          {current ? current.name : "전체 글"} <Text style={s.listCount}>{counts[board] ?? 0}</Text>
        </Text>
        {current && (
          <Text style={s.desc} numberOfLines={1}>
            {current.desc}
          </Text>
        )}
      </View>
      {/* 정렬·기간 */}
      <View style={s.filters}>
        <View style={s.segment}>
          {SORTS.map((x) => (
            <Pressable key={x.id} role="radio" aria-checked={sort === x.id} onPress={() => setSort(x.id)} style={[s.segBtn, sort === x.id && s.segOn]}>
              <Text style={[s.segText, sort === x.id && s.segTextOn]}>{x.name}</Text>
            </Pressable>
          ))}
        </View>
        <View style={s.segment}>
          {PERIODS.map((x) => (
            <Pressable key={x.id} role="radio" aria-checked={period === x.id} onPress={() => setPeriod(x.id)} style={[s.segBtn, period === x.id && s.segOn]}>
              <Text style={[s.segText, period === x.id && s.segTextOn]}>{x.id === "all" ? "전체" : x.name}</Text>
            </Pressable>
          ))}
        </View>
        {/* 이 게시판에서 검색 (웹과 같음) → 검색 화면으로 지역·게시판을 넘김 */}
        <TextInput
          placeholder="이 게시판에서 검색"
          placeholderTextColor={C.mist}
          accessibilityLabel="이 게시판에서 검색"
          returnKeyType="search"
          maxLength={40}
          onSubmitEditing={(e) => {
            const q = e.nativeEvent.text.trim();
            if (q) router.push({ pathname: "/search", params: { q, ...(isAll ? {} : { prov: prov.slug }), ...(board !== "all" ? { board } : {}) } });
          }}
          style={s.boardSearch}
        />
      </View>
    </View>
  );

  return (
    <>
      <Stack.Screen options={{ title: isAll ? "캐나다 전체" : prov.short, headerRight: () => <HeaderUser /> }} />
      <FlatList
        contentInsetAdjustmentBehavior="automatic" 
        data={posts ?? []}
        keyExtractor={(p) => String(p.id)}
        ListHeaderComponent={header}
        renderItem={({ item }) => <PostRow post={item} showBoard={board === "all"} showProv={isAll} showPrice={PRICE_BOARDS.includes(board)} />}
        ListEmptyComponent={posts ? <Empty>조건에 맞는 글이 없어요.</Empty> : undefined}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        ListFooterComponent={hasMore ? <ActivityIndicator style={{ paddingVertical: 18 }} color={C.fog} /> : undefined}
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
      />
    </>
  );
}

const s = StyleSheet.create({
  top: { backgroundColor: C.paper, paddingBottom: 12 },
  band: { flexDirection: "row", alignItems: "center", gap: 12, borderLeftWidth: 4, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.frost },
  provName: { fontSize: 21, fontWeight: "600" },
  cities: { marginTop: 1, fontSize: 13, color: C.fog },
  write: { backgroundColor: C.maple, borderRadius: 6, paddingHorizontal: 16, paddingVertical: 9 },
  writeText: { color: "#fff", fontSize: 15, fontWeight: "500" },
  cats: { flexDirection: "row", flexWrap: "wrap", gap: 6, paddingHorizontal: 12, marginTop: 12 },
  cat: { width: "23.5%", alignItems: "center", gap: 3, borderWidth: 1, borderColor: C.line, borderRadius: 8, paddingVertical: 8 },
  catText: { fontSize: 13, color: C.slate },
  listHead: { flexDirection: "row", alignItems: "baseline", gap: 10, marginTop: 8, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: C.paper, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.frost },
  listTitle: { fontSize: 16, fontWeight: "600", color: C.slate },
  listCount: { fontSize: 14, fontWeight: "400", color: C.fog },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: C.paper, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.frost },
  boardSearch: { width: "100%", height: 40, borderWidth: 1, borderColor: C.line, borderRadius: 8, paddingHorizontal: 12, fontSize: 14.5, color: C.slate },
  segment: { flexDirection: "row", backgroundColor: C.canvas, borderRadius: 8, padding: 2 },
  segBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6 },
  segOn: { backgroundColor: C.paper, borderWidth: 1, borderColor: C.line },
  segText: { fontSize: 13, color: C.fog },
  segTextOn: { color: C.slate, fontWeight: "500" },
  desc: { flexShrink: 1, fontSize: 13, color: C.fog },
});

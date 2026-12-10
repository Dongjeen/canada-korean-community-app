// 지역 게시판: 지역 이름 + 아이콘 카테고리(4칸×2줄) + 글 목록.
// 색: 카테고리 아이콘·태그는 게시판마다 고유 색, 지역 색은 지역 이름과 왼쪽 띠에만 (한 색으로 도배하지 않음)
// 카테고리는 주소 ?board=rent 로 바꿈 (화면을 새로 쌓지 않고 setParams)
import { useCallback, useState } from "react";
import { Link, Stack, router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { BOARDS, findProvince, isBoardId } from "@/lib/constants";
import { POST_LIST_SELECT, supabase, type PostListItem } from "@/lib/supabase";
import { BoardIcon } from "@/components/BoardIcon";
import { Empty, PostRow } from "@/components/ui";
import { HeaderUser } from "@/components/HeaderUser";
import { C } from "@/lib/theme";

// "전체"는 게시판 색이 없으니 글자색과 옅은 회색으로
const ALL = { id: "all", name: "전체", color: C.slate, tint: "#eceef1" };

export default function RegionBoard() {
  const params = useLocalSearchParams<{ prov: string; board?: string }>();
  const prov = findProvince(params.prov ?? "");
  const board = params.board && isBoardId(params.board) ? params.board : "all";

  const [posts, setPosts] = useState<PostListItem[] | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!prov) return;
    let q = supabase.from("posts").select(POST_LIST_SELECT).eq("prov", prov.code).order("created_at", { ascending: false }).limit(50);
    if (board !== "all") q = q.eq("board", board);
    const [list, all] = await Promise.all([q, supabase.from("posts").select("board").eq("prov", prov.code)]);
    setPosts((list.data ?? []) as unknown as PostListItem[]);
    const c: Record<string, number> = { all: all.data?.length ?? 0 };
    for (const r of all.data ?? []) c[r.board] = (c[r.board] ?? 0) + 1;
    setCounts(c);
  }, [prov, board]);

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
        <Text style={s.listTitle}>{current ? current.name : "전체 글"}</Text>
        {current && (
          <Text style={s.desc} numberOfLines={1}>
            {current.desc}
          </Text>
        )}
      </View>
    </View>
  );

  return (
    <>
      <Stack.Screen options={{ title: prov.short, headerRight: () => <HeaderUser /> }} />
      <FlatList
        contentInsetAdjustmentBehavior="automatic" 
        data={posts ?? []}
        keyExtractor={(p) => String(p.id)}
        ListHeaderComponent={header}
        renderItem={({ item }) => <PostRow post={item} showBoard={board === "all"} />}
        ListEmptyComponent={posts ? <Empty>이 게시판에는 아직 글이 없어요.</Empty> : undefined}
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
  cat: { width: "23.5%", alignItems: "center", gap: 3, borderWidth: 1, borderColor: C.frost, borderRadius: 8, paddingVertical: 8 },
  catText: { fontSize: 13, color: C.slate },
  listHead: { flexDirection: "row", alignItems: "baseline", gap: 10, marginTop: 8, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: C.paper, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.frost },
  listTitle: { fontSize: 16, fontWeight: "600", color: C.slate },
  desc: { flexShrink: 1, fontSize: 13, color: C.fog },
});

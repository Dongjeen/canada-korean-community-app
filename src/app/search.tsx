// 검색: 제목이나 본문에 검색어가 들어간 글 (웹 /search와 같은 규칙). 지역으로 좁히기
import { useEffect, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { PROVINCES, boardOf, findProvince } from "@/lib/constants";
import { POST_LIST_SELECT, supabase, type PostListItem } from "@/lib/supabase";
import { Empty, PostRow } from "@/components/ui";
import { C } from "@/lib/theme";

// PostgREST의 or 필터를 깨뜨리는 문자는 지움 (웹 cleanQuery와 같음)
const clean = (q: string) => q.replace(/[,()*%\\:"]/g, " ").replace(/\s+/g, " ").trim().slice(0, 40);

export default function Search() {
  // 게시판 안 검색에서 넘어오면 ?q=렌트&prov=ab&board=rent
  const params = useLocalSearchParams<{ q?: string; prov?: string; board?: string }>();
  const [text, setText] = useState(params.q ?? "");
  const [prov, setProv] = useState<string | null>(params.prov ? (findProvince(params.prov)?.code ?? null) : null);
  const [board, setBoard] = useState<string | null>(params.board && boardOf(params.board) ? params.board : null);
  const [results, setResults] = useState<PostListItem[] | null>(null);
  const [searched, setSearched] = useState("");

  // 검색어를 가지고 들어왔으면 바로 검색
  useEffect(() => {
    if (params.q) run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function run(nextProv = prov, nextBoard = board) {
    const term = clean(text);
    if (!term) return;
    let q = supabase
      .from("posts")
      .select(POST_LIST_SELECT)
      .or(`title.ilike.*${term}*,body.ilike.*${term}*`)
      .order("created_at", { ascending: false })
      .limit(50);
    if (nextProv) q = q.eq("prov", nextProv);
    if (nextBoard) q = q.eq("board", nextBoard);
    const { data } = await q;
    setSearched(term);
    setResults((data ?? []) as unknown as PostListItem[]);
  }

  return (
    <FlatList
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      data={results ?? []}
      keyExtractor={(p) => String(p.id)}
      renderItem={({ item }) => <PostRow post={item} showBoard showProv />}
      ListHeaderComponent={
        <View style={s.top}>
          <TextInput
            value={text}
            onChangeText={setText}
            onSubmitEditing={() => run()}
            placeholder="글 검색"
            placeholderTextColor={C.mist}
            returnKeyType="search"
            autoFocus={!params.q}
            maxLength={40}
            accessibilityLabel="글 검색"
            style={s.input}
          />
          {board && (
            <Text style={s.boardNote}>
              <Text style={{ color: boardOf(board)?.color, fontWeight: "500" }}>{boardOf(board)?.name}</Text> 게시판에서 찾는 중{"  "}
              <Text
                style={{ textDecorationLine: "underline", color: C.fog }}
                onPress={() => {
                  setBoard(null);
                  run(prov, null);
                }}
              >
                모든 게시판에서 찾기
              </Text>
            </Text>
          )}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
            {[{ code: null, short: "전체", acc: C.slate, bg: "#eceef1" }, ...PROVINCES].map((p) => {
              const active = p.code === prov;
              return (
                <Pressable
                  key={p.code ?? "all"}
                  role="radio"
                  aria-checked={active}
                  onPress={() => {
                    setProv(p.code);
                    if (searched) run(p.code);
                  }}
                  style={[s.chip, active && { backgroundColor: p.bg, borderColor: p.acc }]}
                >
                  <Text style={[s.chipText, active && { color: p.acc, fontWeight: "600" }]}>{p.short}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
          {results && (
            <Text style={s.count}>
              &lsquo;{searched}&rsquo; 검색 결과 <Text style={{ color: C.fog, fontWeight: "400" }}>{results.length}</Text>
            </Text>
          )}
        </View>
      }
      ListEmptyComponent={results ? <Empty>찾는 글이 없어요. 다른 단어로 검색해 보세요.</Empty> : undefined}
    />
  );
}

const s = StyleSheet.create({
  top: { backgroundColor: C.paper, paddingTop: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.frost },
  input: { marginHorizontal: 16, height: 44, borderRadius: 8, backgroundColor: C.snow, paddingHorizontal: 12, fontSize: 16, color: C.slate },
  chips: { gap: 6, paddingHorizontal: 16, paddingVertical: 10 },
  chip: { borderWidth: 1, borderColor: C.frost, borderRadius: 6, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { fontSize: 13.5, color: C.slate },
  boardNote: { paddingHorizontal: 16, paddingTop: 8, fontSize: 13.5, color: C.fog },
  count: { paddingHorizontal: 16, paddingBottom: 10, fontSize: 15, fontWeight: "600", color: C.slate },
});

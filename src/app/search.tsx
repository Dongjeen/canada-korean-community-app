// 검색: 제목이나 본문에 검색어가 들어간 글 (웹 /search와 같은 규칙). 지역으로 좁히기
import { useState } from "react";
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { PROVINCES } from "@/lib/constants";
import { POST_LIST_SELECT, supabase, type PostListItem } from "@/lib/supabase";
import { Empty, PostRow } from "@/components/ui";
import { C } from "@/lib/theme";

// PostgREST의 or 필터를 깨뜨리는 문자는 지움 (웹 cleanQuery와 같음)
const clean = (q: string) => q.replace(/[,()*%\\:"]/g, " ").replace(/\s+/g, " ").trim().slice(0, 40);

export default function Search() {
  const [text, setText] = useState("");
  const [prov, setProv] = useState<string | null>(null);
  const [results, setResults] = useState<PostListItem[] | null>(null);
  const [searched, setSearched] = useState("");

  async function run(nextProv = prov) {
    const term = clean(text);
    if (!term) return;
    let q = supabase
      .from("posts")
      .select(POST_LIST_SELECT)
      .or(`title.ilike.*${term}*,body.ilike.*${term}*`)
      .order("created_at", { ascending: false })
      .limit(50);
    if (nextProv) q = q.eq("prov", nextProv);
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
            autoFocus
            maxLength={40}
            accessibilityLabel="글 검색"
            style={s.input}
          />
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
  count: { paddingHorizontal: 16, paddingBottom: 10, fontSize: 15, fontWeight: "600", color: C.slate },
});

// 한인 뉴스: 전국 / 지역 고르기. 제목을 누르면 언론사 원문(브라우저)
import { useEffect, useState } from "react";
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text } from "react-native";
import { PROVINCES } from "@/lib/constants";
import { getNews, type NewsItem } from "@/lib/news";
import { Empty, NewsRow } from "@/components/ui";
import { C } from "@/lib/theme";

const AREAS = [{ code: "CANADA", abbr: "전체", name: "캐나다 전체", acc: C.slate }, ...PROVINCES];

export default function News() {
  const [area, setArea] = useState("CANADA");
  const [items, setItems] = useState<NewsItem[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    getNews(area, 50).then(setItems);
  }, [area]);

  // 지역을 바꾸면 목록을 비우고 새로 받음
  function choose(code: string) {
    if (code === area) return;
    setItems(null);
    setArea(code);
  }

  return (
    <FlatList
      contentInsetAdjustmentBehavior="automatic" 
      data={items ?? []}
      keyExtractor={(n) => n.link}
      renderItem={({ item }) => <NewsRow item={item} />}
      ListHeaderComponent={
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ backgroundColor: C.paper }} contentContainerStyle={s.areas}>
            {AREAS.map((a) => {
              const active = a.code === area;
              return (
                <Pressable key={a.code} onPress={() => choose(a.code)} accessibilityLabel={a.name} style={[s.area, active && { backgroundColor: a.acc, borderColor: a.acc }]}>
                  <Text style={[s.areaText, active && { color: "#fff", fontWeight: "600" }]}>{a.abbr}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <Text style={s.note}>캐나다 한인 관련 한국어 기사 제목을 모았어요. 누르면 언론사 원문으로 이동해요.</Text>
        </>
      }
      ListEmptyComponent={items ? <Empty>뉴스를 불러오지 못했어요.</Empty> : undefined}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            setItems(await getNews(area, 50));
            setRefreshing(false);
          }}
        />
      }
    />
  );
}

const s = StyleSheet.create({
  areas: { gap: 6, paddingHorizontal: 16, paddingTop: 10, backgroundColor: C.paper },
  area: { borderWidth: 1, borderColor: C.line, borderRadius: 6, paddingHorizontal: 12, paddingVertical: 7 },
  areaText: { fontSize: 14, color: C.slate },
  note: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10, fontSize: 13, color: C.fog, backgroundColor: C.paper, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.frost },
});

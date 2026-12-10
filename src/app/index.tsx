// 홈: 지역 바로가기(지역마다 다른 색) + 캐나다 전체 최신 글 + 한인 뉴스 몇 개
import { useCallback, useState } from "react";
import { Link, Stack, useFocusEffect } from "expo-router";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { PROVINCES } from "@/lib/constants";
import { getNews, type NewsItem } from "@/lib/news";
import { POST_LIST_SELECT, supabase, type PostListItem } from "@/lib/supabase";
import { Empty, NewsRow, PostRow, SectionTitle, TextLink } from "@/components/ui";
import { HeaderUser } from "@/components/HeaderUser";
import { MapleLeaf } from "@/components/MapleLeaf";
import { C } from "@/lib/theme";

export default function Home() {
  const [posts, setPosts] = useState<PostListItem[] | null>(null);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [{ data }, n] = await Promise.all([
      supabase.from("posts").select(POST_LIST_SELECT).order("created_at", { ascending: false }).limit(20),
      getNews("CANADA", 5),
    ]);
    setPosts((data ?? []) as unknown as PostListItem[]);
    setNews(n);
  }, []);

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
          headerTitle: () => (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <MapleLeaf size={20} color={C.maple} />
              <Text style={{ fontSize: 17, fontWeight: "600", color: C.slate }}>캐나다 한인</Text>
            </View>
          ),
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
        <Text style={s.h}>지역 게시판</Text>
        <View style={s.grid}>
          {PROVINCES.map((p) => (
            <Link key={p.code} href={`/${p.slug}`} asChild>
              <Pressable style={StyleSheet.flatten([s.tile, { backgroundColor: p.bg }])}>
                <Text style={[s.tileName, { color: p.acc }]} numberOfLines={1}>
                  {p.short}
                </Text>
                <Text style={s.tileCity} numberOfLines={1}>
                  {p.main}
                </Text>
              </Pressable>
            </Link>
          ))}
        </View>
        </View>

        <SectionTitle>캐나다 전체 최신 글</SectionTitle>
        {posts === null ? null : posts.length === 0 ? (
          <Empty>아직 올라온 글이 없어요.</Empty>
        ) : (
          posts.map((p) => <PostRow key={p.id} post={p} showBoard showProv />)
        )}

        <SectionTitle right={<TextLink href="/news">더보기</TextLink>}>한인 뉴스</SectionTitle>
        {news.map((n) => (
          <NewsRow key={n.link} item={n} />
        ))}
        <View style={{ height: 32 }} />
      </ScrollView>
    </>
  );
}

const s = StyleSheet.create({
  box: { backgroundColor: C.paper, paddingBottom: 16 },
  h: { fontSize: 16, fontWeight: "600", color: C.slate, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 16 },
  tile: { width: "31.6%", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10 },
  tileName: { fontSize: 15, fontWeight: "600" },
  tileCity: { marginTop: 1, fontSize: 12.5, color: "rgba(36,38,43,0.6)" },
});

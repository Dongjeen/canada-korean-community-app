// 내 정보: 닉네임, 내가 쓴 글, 차단한 사용자(해제), 로그아웃
import { useCallback, useRef, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { POST_LIST_SELECT, supabase, type PostListItem } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { Button, Empty, PostRow, SectionTitle } from "@/components/ui";
import { C } from "@/lib/theme";

type Block = { blocked_id: string; profile: { nickname: string } | null };

export default function Me() {
  const { userId, nickname, ready } = useAuth();
  const [posts, setPosts] = useState<PostListItem[]>([]);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const loggingOut = useRef(false); // 로그아웃 중에는 "로그인 안 됨 → 로그인 화면"으로 보내지 않음

  const load = useCallback(async () => {
    if (!userId) return;
    const [p, b] = await Promise.all([
      supabase.from("posts").select(POST_LIST_SELECT).eq("author_id", userId).order("created_at", { ascending: false }).limit(30),
      supabase.from("blocks").select("blocked_id, profile:profiles!blocks_blocked_id_fkey(nickname)"),
    ]);
    setPosts((p.data ?? []) as unknown as PostListItem[]);
    setBlocks((b.data ?? []) as unknown as Block[]);
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      if (ready && !userId && !loggingOut.current) router.replace({ pathname: "/login", params: { next: "/me" } });
      else load();
    }, [ready, userId, load])
  );

  if (!userId) return null;

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={s.head}>
        <Text style={s.name}>{nickname}</Text>
      </View>

      <SectionTitle>내가 쓴 글</SectionTitle>
      {posts.length === 0 ? <Empty>아직 쓴 글이 없어요.</Empty> : posts.map((p) => <PostRow key={p.id} post={p} showBoard showProv />)}

      <SectionTitle>차단한 사용자</SectionTitle>
      {blocks.length === 0 && <Text style={s.none}>차단한 사용자가 없어요.</Text>}
      {blocks.map((b) => (
        <View key={b.blocked_id} style={s.blockRow}>
          <Text style={{ flex: 1, fontSize: 15, color: C.slate }}>{b.profile?.nickname ?? "알 수 없음"}</Text>
          <Pressable
            onPress={async () => {
              await supabase.from("blocks").delete().eq("blocker_id", userId).eq("blocked_id", b.blocked_id);
              load();
            }}
            accessibilityRole="button"
            style={s.unblock}
          >
            <Text style={{ fontSize: 13.5, color: C.slate }}>차단 해제</Text>
          </Pressable>
        </View>
      ))}

      <View style={{ paddingHorizontal: 16, marginTop: 28 }}>
        <Button
          variant="outline"
          title="로그아웃"
          onPress={async () => {
            loggingOut.current = true;
            router.replace("/");
            await supabase.auth.signOut();
          }}
        />
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  head: { paddingHorizontal: 16, paddingVertical: 14, backgroundColor: C.paper },
  name: { fontSize: 22, fontWeight: "600", color: C.slate },
  none: { paddingHorizontal: 16, paddingVertical: 18, fontSize: 14, color: C.mist, backgroundColor: C.paper },
  blockRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, backgroundColor: C.paper, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.frost },
  unblock: { borderWidth: 1, borderColor: C.frost, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 6 },
});

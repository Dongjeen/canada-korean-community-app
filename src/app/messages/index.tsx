// 쪽지함: 내가 주고받은 대화 목록 (RLS가 내 대화만 돌려줌). 로그인 안 했으면 로그인으로 바꿔치기
import { useCallback, useEffect, useState } from "react";
import { Link, router, useFocusEffect } from "expo-router";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { CONVERSATION_SELECT, isUnread, visibleFor, type ConversationRow } from "@/lib/messages";
import { timeAgo } from "@/lib/time";
import { Empty } from "@/components/ui";
import { C } from "@/lib/theme";

export default function Inbox() {
  const { userId, ready } = useAuth();
  const [rows, setRows] = useState<ConversationRow[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (ready && !userId) router.replace({ pathname: "/login", params: { next: "/messages" } });
  }, [ready, userId]);

  const load = useCallback(async () => {
    if (!userId) return;
    const { data } = await supabase.from("conversations").select(CONVERSATION_SELECT).order("last_message_at", { ascending: false }).limit(100);
    setRows(((data ?? []) as unknown as ConversationRow[]).filter((c) => visibleFor(userId, c)));
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (!userId) return null;

  return (
    <FlatList
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: C.paper }}
      data={rows ?? []}
      keyExtractor={(c) => String(c.id)}
      ListEmptyComponent={
        rows ? (
          <View style={{ paddingVertical: 48 }}>
            <Empty>아직 주고받은 쪽지가 없어요.</Empty>
            <Text style={s.hint}>글 아래의 &quot;쪽지 보내기&quot;로 글쓴이에게 쪽지를 보낼 수 있어요.</Text>
          </View>
        ) : undefined
      }
      renderItem={({ item: c }) => {
        const other = (c.starter_id === userId ? c.owner : c.starter)?.nickname ?? "알 수 없음";
        const unread = isUnread(userId, c);
        return (
          <Link href={`/messages/${c.id}`} asChild>
            <Pressable style={s.row} accessibilityLabel={`${other}님과의 쪽지${unread ? ", 안 읽음" : ""}`}>
              <View style={s.avatar}>
                <Text style={s.avatarText}>{other.slice(0, 1).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={s.top}>
                  <Text style={s.name} numberOfLines={1}>
                    {other}
                  </Text>
                  <Text style={s.time}>{timeAgo(c.last_message_at)}</Text>
                </View>
                <Text style={s.last} numberOfLines={1}>
                  {c.last_body}
                </Text>
                <Text style={s.post} numberOfLines={1}>
                  {c.post_title}
                </Text>
              </View>
              {unread && (
                <View style={s.badge}>
                  <Text style={s.badgeText}>N</Text>
                </View>
              )}
            </Pressable>
          </Link>
        );
      }}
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
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.frost, backgroundColor: C.paper },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.snow, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 15, fontWeight: "600", color: C.fog },
  top: { flexDirection: "row", alignItems: "baseline", gap: 10 },
  name: { flexShrink: 1, fontSize: 15, fontWeight: "500", color: C.slate },
  time: { fontSize: 12.5, color: C.mist },
  last: { marginTop: 2, fontSize: 14, color: C.fog },
  post: { marginTop: 2, fontSize: 12.5, color: C.mist },
  badge: { minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 6, backgroundColor: C.maple, alignItems: "center", justifyContent: "center" },
  badgeText: { fontSize: 11.5, fontWeight: "600", color: "#fff" },
  hint: { marginTop: 4, textAlign: "center", fontSize: 13.5, color: C.mist, paddingHorizontal: 24 },
});

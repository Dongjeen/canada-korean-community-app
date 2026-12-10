// 대화방: 두 사람만 볼 수 있음 (RLS). 열려 있는 동안 5초마다 새 쪽지를 확인하고, 열면 읽음 표시.
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, Stack, router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { confirm, notify } from "@/lib/confirm";
import { CONVERSATION_SELECT, SAFETY_NOTICE, emitMessagesRead, isReadByOther, isUnread, messageErrorText, type ConversationRow, type MessageRow } from "@/lib/messages";
import { timeAgo } from "@/lib/time";
import { Empty } from "@/components/ui";
import { C } from "@/lib/theme";

export default function ConversationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const convId = Number(id);
  const { userId, ready } = useAuth();
  const [conv, setConv] = useState<ConversationRow | null | undefined>(undefined); // undefined = 읽는 중, null = 없음
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [blocked, setBlocked] = useState(false);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const listRef = useRef<FlatList<MessageRow>>(null);
  const insets = useSafeAreaInsets(); // 아이폰 아래 홈 막대에 입력칸이 가리지 않게

  useEffect(() => {
    if (ready && !userId) router.replace({ pathname: "/login", params: { next: `/messages/${convId}` } });
  }, [ready, userId, convId]);

  const load = useCallback(async () => {
    if (!userId || !Number.isInteger(convId)) return;
    const [c, m] = await Promise.all([
      supabase.from("conversations").select(CONVERSATION_SELECT).eq("id", convId).maybeSingle(),
      supabase.from("messages").select("id, sender_id, body, is_hidden, created_at").eq("conversation_id", convId).order("id").limit(500),
    ]);
    const row = (c.data ?? null) as unknown as ConversationRow | null;
    setConv(row);
    setMessages((m.data ?? []) as MessageRow[]);
    if (row) {
      const otherId = row.starter_id === userId ? row.owner_id : row.starter_id;
      const { data: b } = await supabase.from("blocks").select("blocked_id").eq("blocked_id", otherId).maybeSingle();
      setBlocked(!!b);
      // 안 읽은 게 있을 때만 읽음 기록 → 저장이 끝난 "다음에" 헤더 숫자를 다시 세게 알림
      // (예전에는 저장을 기다리지 않아서 답장을 보내야만 숫자가 사라졌음)
      if (isUnread(userId, row)) {
        await supabase.rpc("mark_conversation_read", { p_conversation_id: convId });
        emitMessagesRead();
      }
    }
  }, [userId, convId]);

  // 화면이 보이는 동안만 5초마다 새로 읽음
  useFocusEffect(
    useCallback(() => {
      load();
      const timer = setInterval(load, 5000);
      return () => clearInterval(timer);
    }, [load])
  );

  if (!userId) return null;
  if (conv === undefined) return null;
  if (conv === null) return <Empty>대화를 찾을 수 없어요.</Empty>;

  const iAmStarter = conv.starter_id === userId;
  const other = (iAmStarter ? conv.owner : conv.starter)?.nickname ?? "알 수 없음";
  const otherLeft = !!(iAmStarter ? conv.owner_left_at : conv.starter_left_at);
  const lastMineId = [...messages].reverse().find((m) => m.sender_id === userId)?.id;

  async function send() {
    const body = draft.trim();
    if (!body || busy) return;
    setBusy(true);
    setError("");
    const { error: e } = await supabase.rpc("send_message", { p_conversation_id: convId, p_body: body });
    setBusy(false);
    if (e) return setError(messageErrorText(e.code, e.message));
    setDraft("");
    load();
  }

  async function leave() {
    if (!(await confirm("대화방을 나갈까요? 쪽지함에서 사라지고, 상대도 더 이상 보낼 수 없어요.", "나가기"))) return;
    await supabase.rpc("leave_conversation", { p_conversation_id: convId });
    if (router.canGoBack()) router.back();
    else router.replace("/messages");
  }

  async function report(messageId: number) {
    if (!(await confirm("이 쪽지를 신고할까요? 관리자가 확인해요.", "신고하기"))) return;
    const { error: e } = await supabase.from("reports").insert({ target_type: "message", target_id: messageId, reason: "앱에서 신고" });
    notify(e ? (e.code === "23505" ? "이미 신고했어요." : `신고 실패: ${e.message}`) : "신고가 접수됐어요.");
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: other,
          headerRight: () => (
            <Pressable onPress={leave} accessibilityRole="button" style={s.leave}>
              <Text style={s.leaveText}>나가기</Text>
            </Pressable>
          ),
        }}
      />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={100}>
        <FlatList
          ref={listRef}
          contentInsetAdjustmentBehavior="automatic"
          style={{ backgroundColor: C.paper }}
          data={messages}
          keyExtractor={(m) => String(m.id)}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          ListHeaderComponent={
            <View>
              {conv.post_id ? (
                <Link href={`/post/${conv.post_id}`} style={s.post} numberOfLines={1}>
                  {conv.post_title}
                </Link>
              ) : (
                <Text style={s.post} numberOfLines={1}>{`삭제된 글: ${conv.post_title}`}</Text>
              )}
              <Text style={s.notice}>{SAFETY_NOTICE}</Text>
              {messages.length === 0 && <Text style={s.first}>첫 쪽지를 보내 보세요.</Text>}
            </View>
          }
          contentContainerStyle={{ paddingBottom: 12 }}
          renderItem={({ item: m }) => {
            const mine = m.sender_id === userId;
            return (
              <View style={[s.item, mine ? s.itemMine : s.itemOther]}>
                <View style={[s.bubble, m.is_hidden ? s.bubbleHidden : mine ? s.bubbleMine : s.bubbleOther]}>
                  <Text style={[s.bubbleText, mine && !m.is_hidden && { color: "#fff" }, m.is_hidden && { color: C.mist }]}>
                    {m.is_hidden ? "관리자가 숨긴 쪽지예요." : m.body}
                  </Text>
                </View>
                <View style={s.meta}>
                  <Text style={s.metaText}>{timeAgo(m.created_at)}</Text>
                  {/* 안 읽은 내 쪽지는 "안 읽음", 읽었으면 마지막 쪽지에만 "읽음" (웹과 같음) */}
                  {mine && !isReadByOther(userId, conv, m) && <Text style={[s.metaText, s.unread]}>안 읽음</Text>}
                  {mine && isReadByOther(userId, conv, m) && m.id === lastMineId && <Text style={[s.metaText, s.read]}>읽음</Text>}
                  {!mine && !m.is_hidden && (
                    <Text style={s.metaText} onPress={() => report(m.id)} accessibilityRole="button">
                      신고
                    </Text>
                  )}
                </View>
              </View>
            );
          }}
        />
        <View style={[s.bar, { paddingBottom: 10 + insets.bottom }]}>
          {blocked ? (
            <Text style={s.closed}>차단한 사용자예요. 내 정보의 설정에서 차단을 풀면 보낼 수 있어요.</Text>
          ) : otherLeft ? (
            <Text style={s.closed}>{other}님이 대화방을 나갔어요.</Text>
          ) : (
            <>
              {error ? <Text style={s.error}>{error}</Text> : null}
              <View style={s.inputRow}>
                <TextInput
                  value={draft}
                  onChangeText={setDraft}
                  placeholder="쪽지 내용"
                  placeholderTextColor={C.mist}
                  accessibilityLabel="쪽지 내용"
                  multiline
                  maxLength={1000}
                  style={s.input}
                />
                <Pressable onPress={send} disabled={busy} accessibilityRole="button" style={[s.send, busy && { opacity: 0.6 }]}>
                  <Text style={s.sendText}>{busy ? "보내는 중" : "보내기"}</Text>
                </Pressable>
              </View>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </>
  );
}

const s = StyleSheet.create({
  leave: { height: 36, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: C.line, justifyContent: "center" },
  leaveText: { fontSize: 14, color: C.fog },
  post: { paddingHorizontal: 16, paddingTop: 12, fontSize: 13.5, color: C.fog, textDecorationLine: "underline" },
  notice: { marginHorizontal: 16, marginTop: 10, marginBottom: 6, padding: 10, borderRadius: 8, backgroundColor: C.snow, fontSize: 13, lineHeight: 19, color: C.fog },
  first: { paddingVertical: 40, textAlign: "center", fontSize: 14, color: C.mist },
  item: { maxWidth: "85%", marginHorizontal: 16, marginTop: 12, gap: 4 },
  itemMine: { alignSelf: "flex-end", alignItems: "flex-end" },
  itemOther: { alignSelf: "flex-start", alignItems: "flex-start" },
  bubble: { borderRadius: 16, paddingHorizontal: 14, paddingVertical: 8 },
  bubbleMine: { backgroundColor: C.slate, borderBottomRightRadius: 6 },
  bubbleOther: { backgroundColor: C.snow, borderBottomLeftRadius: 6 },
  bubbleHidden: { borderWidth: 1, borderStyle: "dashed", borderColor: C.line },
  bubbleText: { fontSize: 15, lineHeight: 22, color: C.slate },
  meta: { flexDirection: "row", gap: 12, paddingHorizontal: 4 },
  metaText: { fontSize: 12, color: C.mist },
  unread: { color: C.maple, fontWeight: "500" },
  read: { color: C.spruce, fontWeight: "500" },
  bar: { padding: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.frost, backgroundColor: C.paper },
  inputRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  input: { flex: 1, minHeight: 44, maxHeight: 120, borderWidth: 1, borderColor: C.line, borderRadius: 8, paddingHorizontal: 12, paddingTop: 11, paddingBottom: 11, fontSize: 15, color: C.slate },
  send: { height: 44, paddingHorizontal: 16, borderRadius: 8, backgroundColor: C.maple, justifyContent: "center" },
  sendText: { fontSize: 15, fontWeight: "500", color: "#fff" },
  closed: { paddingVertical: 10, textAlign: "center", fontSize: 14, color: C.fog },
  error: { marginBottom: 6, fontSize: 13, color: C.maple },
});

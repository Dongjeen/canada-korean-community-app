// 글 상세: 본문, 좋아요, 댓글, (내 글) 삭제, (남의 글) 신고·차단
import { useCallback, useEffect, useRef, useState } from "react";
import { Stack, router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { provinceByCode } from "@/lib/constants";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { confirm, notify } from "@/lib/confirm";
import { messageErrorText } from "@/lib/messages";
import { timeAgo } from "@/lib/time";
import { BoardTag, Button, Empty } from "@/components/ui";
import { C } from "@/lib/theme";

type Post = {
  id: number;
  prov: string;
  board: string;
  title: string;
  body: string;
  price: string | null;
  views: number;
  created_at: string;
  author_id: string;
  author: { nickname: string } | null;
};
type Comment = { id: number; body: string; created_at: string; author_id: string; author: { nickname: string } | null };

export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const postId = Number(id);
  const { userId } = useAuth();

  const [post, setPost] = useState<Post | null | undefined>(undefined); // undefined = 읽는 중, null = 없음
  const [views, setViews] = useState<number | null>(null);
  const [likeCount, setLikeCount] = useState(0);
  const [liked, setLiked] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    if (!Number.isInteger(postId)) return setPost(null);
    const [p, c, l] = await Promise.all([
      supabase
        .from("posts")
        .select("id, prov, board, title, body, price, views, created_at, author_id, author:profiles!posts_author_id_fkey(nickname)")
        .eq("id", postId)
        .maybeSingle(),
      supabase
        .from("comments")
        .select("id, body, created_at, author_id, author:profiles!comments_author_id_fkey(nickname)")
        .eq("post_id", postId)
        .order("created_at"),
      supabase.from("likes").select("user_id").eq("post_id", postId),
    ]);
    setPost((p.data as unknown as Post) ?? null);
    setComments((c.data ?? []) as unknown as Comment[]);
    setLikeCount(l.data?.length ?? 0);
    setLiked(!!userId && (l.data ?? []).some((r) => r.user_id === userId));
  }, [postId, userId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  // 조회수: 이 화면을 처음 열 때 한 번만 +1 (웹 ViewCount와 같은 DB 함수)
  const counted = useRef(false);
  useEffect(() => {
    if (counted.current || !Number.isInteger(postId)) return;
    counted.current = true;
    supabase.rpc("increment_views", { p_post_id: postId }).then(({ data }) => {
      if (typeof data === "number") setViews(data);
    });
  }, [postId]);

  const needLogin = () => router.push({ pathname: "/login", params: { next: `/post/${postId}`, back: "1" } });

  async function toggleLike() {
    if (!userId) return needLogin();
    // 화면 먼저 바꾸고(빠르게 느껴지게) DB에 반영
    setLiked(!liked);
    setLikeCount((n) => n + (liked ? -1 : 1));
    if (liked) await supabase.from("likes").delete().eq("post_id", postId).eq("user_id", userId);
    else await supabase.from("likes").insert({ post_id: postId }); // user_id는 DB가 auth.uid()로 채움
  }

  // 쪽지 보내기: 이 글로 만든 대화방을 열거나(있으면 그 방) 새로 만듦 (웹과 같은 DB 함수)
  async function openMessage() {
    if (!userId) return needLogin();
    const { data, error } = await supabase.rpc("start_conversation", { p_post_id: postId });
    if (error || typeof data !== "number") return notify(messageErrorText(error?.code, error?.message));
    router.push(`/messages/${data}`);
  }

  async function sendComment() {
    const body = draft.trim();
    if (!body) return;
    setSending(true);
    const { error } = await supabase.from("comments").insert({ post_id: postId, body });
    setSending(false);
    if (error) return notify(`댓글 등록 실패: ${error.message}`);
    setDraft("");
    load();
  }

  async function deletePost() {
    if (!(await confirm("이 글을 삭제할까요?", "삭제"))) return;
    const { error } = await supabase.from("posts").delete().eq("id", postId);
    if (error) return notify(`삭제 실패: ${error.message}`);
    leave();
  }

  // 이전 화면이 있으면 뒤로, 링크로 바로 열어 이전 화면이 없으면 그 지역 게시판으로
  function leave() {
    if (router.canGoBack()) router.back();
    else router.replace(`/${provinceByCode(post?.prov ?? "")?.slug ?? ""}`);
  }

  async function deleteComment(cid: number) {
    if (!(await confirm("댓글을 삭제할까요?", "삭제"))) return;
    await supabase.from("comments").delete().eq("id", cid);
    load();
  }

  async function report(targetType: "post" | "comment", targetId: number) {
    if (!userId) return needLogin();
    if (!(await confirm("신고할까요? 관리자가 확인해요.", "신고하기"))) return;
    const { error } = await supabase.from("reports").insert({ target_type: targetType, target_id: targetId, reason: "앱에서 신고" });
    notify(error ? (error.code === "23505" ? "이미 신고했어요." : `신고 실패: ${error.message}`) : "신고가 접수됐어요.");
  }

  async function block(authorId: string, nickname: string, goBack: boolean) {
    if (!userId) return needLogin();
    if (!(await confirm(`${nickname}님을 차단할까요? 이 사람의 글과 댓글이 더 이상 보이지 않아요.`, "차단"))) return;
    const { error } = await supabase.from("blocks").insert({ blocked_id: authorId });
    if (error && error.code !== "23505") return notify(`차단 실패: ${error.message}`);
    if (goBack) leave();
    else load();
  }

  if (post === undefined) return null;
  if (post === null) return <Empty>글이 없거나 삭제됐어요.</Empty>;

  const prov = provinceByCode(post.prov);
  const mine = userId === post.author_id;
  const nickname = post.author?.nickname ?? "알 수 없음";

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
      <Stack.Screen options={{ title: prov?.short ?? "" }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40, flexGrow: 1, backgroundColor: C.paper }}>
        <View style={s.head}>
          <View style={{ flexDirection: "row" }}>
            <BoardTag board={post.board} />
          </View>
          <Text style={s.title}>{post.title}</Text>
          <View style={s.meta}>
            {/* 닉네임을 누르면 쪽지 보내기 (웹의 닉네임 메뉴와 같은 역할). 내 글이면 그냥 글자 */}
            {mine ? (
              <Text style={[s.metaText, { color: C.slate, fontWeight: "500" }]}>{nickname}</Text>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${nickname}님에게 쪽지 보내기`}
                hitSlop={8}
                onPress={async () => {
                  if (!userId) return needLogin();
                  if (await confirm(`${nickname}님에게 쪽지를 보낼까요?`, "쪽지 보내기")) openMessage();
                }}
              >
                <Text style={[s.metaText, { color: C.slate, fontWeight: "500", textDecorationLine: "underline" }]}>{nickname}</Text>
              </Pressable>
            )}
            <Text style={s.metaText}>{timeAgo(post.created_at)}</Text>
            <Text style={s.metaText}>조회 {(views ?? post.views).toLocaleString()}</Text>
          </View>
        </View>

        {post.price ? (
          <View style={s.priceBox}>
            <Text style={s.priceLabel}>가격</Text>
            <Text style={s.price}>{post.price}</Text>
          </View>
        ) : null}
        <Text style={s.body}>{post.body}</Text>

        <View style={s.actions}>
          <Pressable onPress={toggleLike} accessibilityRole="button" style={[s.like, liked && { borderColor: C.maple, backgroundColor: "#fdf0ef" }]}>
            <Text style={{ fontSize: 14, color: liked ? C.maple : C.slate }}>
              {liked ? "♥" : "♡"} 좋아요 {likeCount}
            </Text>
          </Pressable>
          {!mine && (
            <Pressable onPress={openMessage} accessibilityRole="button" style={s.like}>
              <Text style={{ fontSize: 14, color: C.slate }}>쪽지 보내기</Text>
            </Pressable>
          )}
          <View style={{ flex: 1 }} />
          {mine ? (
            <Pressable onPress={deletePost} hitSlop={8} accessibilityRole="button">
              <Text style={s.small}>삭제</Text>
            </Pressable>
          ) : (
            <>
              <Pressable onPress={() => report("post", post.id)} hitSlop={8} accessibilityRole="button">
                <Text style={s.small}>신고하기</Text>
              </Pressable>
              <Pressable onPress={() => block(post.author_id, nickname, true)} hitSlop={8} accessibilityRole="button">
                <Text style={s.small}>작성자 차단</Text>
              </Pressable>
            </>
          )}
        </View>

        <View style={s.commentHead}>
          <Text style={s.commentTitle}>
            댓글 <Text style={{ color: C.maple }}>{comments.length}</Text>
          </Text>
        </View>
        {comments.length === 0 && <Text style={s.noComment}>아직 댓글이 없어요.</Text>}
        {comments.map((c) => {
          const cn = c.author?.nickname ?? "알 수 없음";
          return (
            <View key={c.id} style={s.comment}>
              <View style={s.meta}>
                <Text style={[s.metaText, { color: C.slate, fontWeight: "500" }]}>{cn}</Text>
                <Text style={s.metaText}>{timeAgo(c.created_at)}</Text>
                <View style={{ flex: 1 }} />
                {userId === c.author_id ? (
                  <Text style={s.metaText} onPress={() => deleteComment(c.id)}>
                    삭제
                  </Text>
                ) : userId ? (
                  <>
                    <Text style={s.metaText} onPress={() => report("comment", c.id)}>
                      신고
                    </Text>
                    <Text style={s.metaText} onPress={() => block(c.author_id, cn, false)}>
                      차단
                    </Text>
                  </>
                ) : null}
              </View>
              <Text style={s.commentBody}>{c.body}</Text>
            </View>
          );
        })}

        <View style={{ paddingHorizontal: 16, marginTop: 14 }}>
          {userId ? (
            <View style={{ gap: 8 }}>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder="댓글을 입력하세요 (300자까지)"
                placeholderTextColor={C.mist}
                maxLength={300}
                multiline
                style={s.input}
              />
              <Button title="댓글 등록" onPress={sendComment} loading={sending} disabled={!draft.trim()} />
            </View>
          ) : (
            <Button variant="outline" title="로그인하고 댓글 남기기" onPress={needLogin} />
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  head: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.frost, gap: 8 },
  title: { fontSize: 22, lineHeight: 30, fontWeight: "600", color: C.slate },
  meta: { flexDirection: "row", alignItems: "center", gap: 10 },
  metaText: { fontSize: 13.5, color: C.mist },
  priceBox: { flexDirection: "row", alignItems: "baseline", gap: 10, marginHorizontal: 16, marginTop: 14, backgroundColor: C.snow, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10 },
  priceLabel: { fontSize: 13, color: C.fog },
  price: { fontSize: 18, fontWeight: "600", color: C.slate },
  body: { paddingHorizontal: 16, paddingTop: 16, fontSize: 17, lineHeight: 28, color: C.slate },
  actions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12, paddingHorizontal: 16, marginTop: 24 },
  like: { borderWidth: 1, borderColor: C.line, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  small: { fontSize: 14, color: C.fog },
  commentHead: { marginTop: 28, marginHorizontal: 16, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: C.slate },
  commentTitle: { fontSize: 16, fontWeight: "600", color: C.slate },
  noComment: { paddingHorizontal: 16, paddingVertical: 20, fontSize: 14, color: C.mist },
  comment: { marginHorizontal: 16, paddingVertical: 11, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.frost, gap: 4 },
  commentBody: { fontSize: 15, lineHeight: 22, color: C.slate },
  input: { minHeight: 72, borderWidth: 1, borderColor: C.frost, borderRadius: 8, padding: 12, fontSize: 15, color: C.slate, textAlignVertical: "top" },
});

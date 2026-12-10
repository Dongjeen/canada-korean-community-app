// 내 정보 (웹 /me와 같은 구성): 프로필·활동 숫자 + 탭(내 글 / 내 댓글 / 좋아요한 글 / 설정)
import { useCallback, useRef, useState } from "react";
import { Link, router, useFocusEffect } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { PROVINCES, provinceByCode } from "@/lib/constants";
import { POST_LIST_SELECT, supabase, type PostListItem } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { notify } from "@/lib/confirm";
import { timeAgo } from "@/lib/time";
import { Button, Empty, PostRow } from "@/components/ui";
import { C } from "@/lib/theme";

type Tab = "posts" | "comments" | "likes" | "settings";
const TABS: { id: Tab; name: string }[] = [
  { id: "posts", name: "내 글" },
  { id: "comments", name: "내 댓글" },
  { id: "likes", name: "좋아요한 글" },
  { id: "settings", name: "설정" },
];
type Profile = { nickname: string; home_prov: string | null; created_at: string };
type MyComment = { id: number; body: string; created_at: string; post: { id: number; title: string; prov: string } | null };
type Block = { blocked_id: string; profile: { nickname: string } | null };

export default function Me() {
  const { userId, ready, session } = useAuth();
  const [tab, setTab] = useState<Tab>("posts");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [stats, setStats] = useState({ posts: 0, comments: 0, liked: 0 });
  const [posts, setPosts] = useState<PostListItem[]>([]);
  const [comments, setComments] = useState<MyComment[]>([]);
  const [likes, setLikes] = useState<PostListItem[]>([]);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [nickDraft, setNickDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const loggingOut = useRef(false); // 로그아웃 중에는 "로그인 안 됨 → 로그인 화면"으로 보내지 않음

  const load = useCallback(async () => {
    if (!userId) return;
    const [p, pc, cc, lc, myPosts, myComments, myLikes, b] = await Promise.all([
      supabase.from("profiles").select("nickname, home_prov, created_at").eq("id", userId).maybeSingle(),
      supabase.from("posts").select("id", { count: "exact", head: true }).eq("author_id", userId),
      supabase.from("comments").select("id", { count: "exact", head: true }).eq("author_id", userId),
      supabase.from("likes").select("post_id, posts!inner(author_id)", { count: "exact", head: true }).eq("posts.author_id", userId),
      supabase.from("posts").select(POST_LIST_SELECT).eq("author_id", userId).order("created_at", { ascending: false }).limit(50),
      supabase
        .from("comments")
        .select("id, body, created_at, post:posts(id, title, prov)")
        .eq("author_id", userId)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase.from("likes").select(`created_at, post:posts(${POST_LIST_SELECT})`).eq("user_id", userId).order("created_at", { ascending: false }).limit(50),
      supabase.from("blocks").select("blocked_id, profile:profiles!blocks_blocked_id_fkey(nickname)"),
    ]);
    const prof = p.data as Profile | null;
    setProfile(prof);
    setNickDraft(prof?.nickname ?? "");
    setStats({ posts: pc.count ?? 0, comments: cc.count ?? 0, liked: lc.count ?? 0 });
    setPosts((myPosts.data ?? []) as unknown as PostListItem[]);
    setComments((myComments.data ?? []) as unknown as MyComment[]);
    setLikes(((myLikes.data ?? []) as unknown as { post: PostListItem | null }[]).map((r) => r.post).filter((x): x is PostListItem => !!x));
    setBlocks((b.data ?? []) as unknown as Block[]);
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      if (ready && !userId && !loggingOut.current) router.replace({ pathname: "/login", params: { next: "/me" } });
      else load();
    }, [ready, userId, load])
  );

  if (!userId) return null;
  const home = profile?.home_prov ? provinceByCode(profile.home_prov) : undefined;
  const nickname = profile?.nickname ?? "";
  const joined = profile ? new Date(profile.created_at) : null;

  // 닉네임 변경: profiles(글에 보이는 이름) + 로그인 정보(헤더에 보이는 이름) 둘 다
  async function saveNickname() {
    const nick = nickDraft.trim();
    if (nick.length < 2 || nick.length > 20) return notify("닉네임은 2~20자로 입력해 주세요.");
    setSaving(true);
    const { error } = await supabase.from("profiles").update({ nickname: nick }).eq("id", userId!);
    if (!error) await supabase.auth.updateUser({ data: { nickname: nick } });
    setSaving(false);
    if (error) return notify(error.code === "23505" ? "이미 쓰고 있는 닉네임이에요." : `변경 실패: ${error.message}`);
    notify("닉네임을 바꿨어요.");
    load();
  }

  async function saveHome(code: string | null) {
    const { error } = await supabase.from("profiles").update({ home_prov: code }).eq("id", userId!);
    if (error) return notify(`변경 실패: ${error.message}`);
    load();
  }

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingBottom: 40 }}>
      {/* 프로필 */}
      <View style={s.card}>
        <View style={s.profileRow}>
          <View style={[s.avatar, { backgroundColor: home?.bg ?? "#eceef1" }]}>
            <Text style={[s.avatarText, { color: home?.acc ?? C.slate }]}>{nickname.slice(0, 1)}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.name} numberOfLines={1}>
              {nickname}
            </Text>
            <Text style={s.email} numberOfLines={1}>
              {session?.user.email}
            </Text>
            <View style={{ flexDirection: "row", gap: 10, marginTop: 2 }}>
              {joined && <Text style={s.meta}>{`${joined.getFullYear()}년 ${joined.getMonth() + 1}월 가입`}</Text>}
              {home ? (
                <Link href={`/${home.slug}`} style={{ fontSize: 13, fontWeight: "500", color: home.acc }}>
                  {home.name}
                </Link>
              ) : (
                <Text style={[s.meta, { textDecorationLine: "underline" }]} onPress={() => setTab("settings")}>
                  내 지역 정하기
                </Text>
              )}
            </View>
          </View>
        </View>
        <View style={s.stats}>
          {[
            ["쓴 글", stats.posts],
            ["쓴 댓글", stats.comments],
            ["받은 좋아요", stats.liked],
          ].map(([label, value], i) => (
            <View key={label} style={[s.stat, i > 0 && { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: C.frost }]}>
              <Text style={s.statLabel}>{label}</Text>
              <Text style={s.statValue}>{Number(value).toLocaleString()}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* 탭 */}
      <View style={s.tabs}>
        {TABS.map((t) => (
          <Pressable key={t.id} role="tab" aria-selected={tab === t.id} onPress={() => setTab(t.id)} style={[s.tab, tab === t.id && s.tabActive]}>
            <Text style={[s.tabText, tab === t.id && { color: C.slate, fontWeight: "600" }]}>{t.name}</Text>
          </Pressable>
        ))}
      </View>

      {tab === "posts" && (posts.length === 0 ? <Empty>아직 쓴 글이 없어요.</Empty> : posts.map((p) => <PostRow key={p.id} post={p} showBoard showProv />))}

      {tab === "comments" &&
        (comments.length === 0 ? (
          <Empty>아직 쓴 댓글이 없어요.</Empty>
        ) : (
          comments.map((c) => {
            const prov = c.post ? provinceByCode(c.post.prov) : undefined;
            return (
              <Pressable key={c.id} onPress={() => c.post && router.push(`/post/${c.post.id}`)} style={s.commentRow}>
                <Text style={s.commentBody} numberOfLines={2}>
                  {c.body}
                </Text>
                <View style={{ flexDirection: "row", gap: 8, marginTop: 3 }}>
                  {prov && <Text style={{ fontSize: 13, fontWeight: "500", color: prov.acc }}>{prov.short}</Text>}
                  <Text style={[s.meta, { flexShrink: 1, color: C.fog }]} numberOfLines={1}>
                    {c.post?.title ?? "삭제된 글"}
                  </Text>
                  <Text style={s.meta}>{timeAgo(c.created_at)}</Text>
                </View>
              </Pressable>
            );
          })
        ))}

      {tab === "likes" && (likes.length === 0 ? <Empty>좋아요한 글이 없어요.</Empty> : likes.map((p) => <PostRow key={p.id} post={p} showBoard showProv />))}

      {tab === "settings" && (
        <View style={s.settings}>
          <Text style={s.label}>닉네임</Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TextInput value={nickDraft} onChangeText={setNickDraft} maxLength={20} style={[s.input, { flex: 1 }]} />
            <Pressable accessibilityRole="button" onPress={saveNickname} disabled={saving} style={s.darkBtn}>
              <Text style={s.darkBtnText}>바꾸기</Text>
            </Pressable>
          </View>

          <Text style={[s.label, { marginTop: 20 }]}>
            내 지역 <Text style={{ fontWeight: "400", color: C.fog }}>홈에 바로가기로 보여요</Text>
          </Text>
          <View style={s.provGrid}>
            {[{ code: null, short: "안 정함", acc: C.slate, bg: "#eceef1" }, ...PROVINCES].map((p) => {
              const active = (profile?.home_prov ?? null) === p.code;
              return (
                <Pressable
                  key={p.code ?? "none"}
                  role="radio"
                  aria-checked={active}
                  onPress={() => saveHome(p.code)}
                  style={[s.provChip, active && { backgroundColor: p.bg, borderColor: p.acc }]}
                >
                  <Text style={[s.provChipText, active && { color: p.acc, fontWeight: "600" }]}>{p.short}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[s.label, { marginTop: 20 }]}>
            차단한 사용자 <Text style={{ fontWeight: "400", color: C.fog }}>{blocks.length}</Text>
          </Text>
          <View style={s.blockBox}>
            {blocks.length === 0 && <Text style={s.none}>차단한 사용자가 없어요.</Text>}
            {blocks.map((b) => (
              <View key={b.blocked_id} style={s.blockRow}>
                <Text style={{ flex: 1, fontSize: 15, color: C.slate }}>{b.profile?.nickname ?? "알 수 없음"}</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={async () => {
                    await supabase.from("blocks").delete().eq("blocker_id", userId).eq("blocked_id", b.blocked_id);
                    load();
                  }}
                  style={s.unblock}
                >
                  <Text style={{ fontSize: 13.5, color: C.slate }}>차단 해제</Text>
                </Pressable>
              </View>
            ))}
          </View>

          <View style={{ marginTop: 24 }}>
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
        </View>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: C.paper, padding: 16 },
  profileRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatar: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 22, fontWeight: "600" },
  name: { fontSize: 20, fontWeight: "600", color: C.slate },
  email: { fontSize: 13.5, color: C.fog },
  meta: { fontSize: 13, color: C.mist },
  stats: { flexDirection: "row", marginTop: 14, backgroundColor: C.snow, borderRadius: 8, paddingVertical: 10 },
  stat: { flex: 1, alignItems: "center" },
  statLabel: { fontSize: 12.5, color: C.fog },
  statValue: { fontSize: 18, fontWeight: "600", color: C.slate },
  tabs: { flexDirection: "row", marginTop: 8, backgroundColor: C.paper, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.frost },
  tab: { flex: 1, alignItems: "center", paddingVertical: 12, borderBottomWidth: 2, borderBottomColor: "transparent" },
  tabActive: { borderBottomColor: C.slate },
  tabText: { fontSize: 14, color: C.fog },
  commentRow: { paddingHorizontal: 16, paddingVertical: 11, backgroundColor: C.paper, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.frost },
  commentBody: { fontSize: 15, lineHeight: 21, color: C.slate },
  settings: { backgroundColor: C.paper, padding: 16 },
  label: { marginBottom: 6, fontSize: 14, fontWeight: "500", color: C.slate },
  input: { height: 44, borderWidth: 1, borderColor: C.frost, borderRadius: 8, paddingHorizontal: 12, fontSize: 15, color: C.slate },
  darkBtn: { height: 44, borderRadius: 8, backgroundColor: C.slate, paddingHorizontal: 16, alignItems: "center", justifyContent: "center" },
  darkBtnText: { color: "#fff", fontSize: 15, fontWeight: "500" },
  provGrid: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  provChip: { borderWidth: 1, borderColor: C.frost, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 6 },
  provChipText: { fontSize: 13.5, color: C.slate },
  blockBox: { borderWidth: 1, borderColor: C.frost, borderRadius: 8 },
  none: { paddingVertical: 16, textAlign: "center", fontSize: 14, color: C.fog },
  blockRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.frost },
  unblock: { borderWidth: 1, borderColor: C.frost, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 6 },
});

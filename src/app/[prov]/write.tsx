// 글쓰기. 로그인 안 했으면 로그인 화면으로 바꿔치기하고, 로그인 후 이 화면(같은 게시판)으로 돌아옴
import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { BOARDS, PROVINCES, findArea, isBoardId, type BoardId } from "@/lib/constants";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { Button, Empty } from "@/components/ui";
import { C } from "@/lib/theme";

export default function Write() {
  const params = useLocalSearchParams<{ prov: string; board?: string }>();
  const area = findArea(params.prov ?? ""); // all(캐나다 전체)이면 아래에서 지역을 고름
  const [pickedSlug, setPickedSlug] = useState<string | null>(null);
  const prov = area?.slug === "all" ? PROVINCES.find((p) => p.slug === pickedSlug) : area;
  const { userId, ready } = useAuth();
  const [board, setBoard] = useState<BoardId>(params.board && isBoardId(params.board) ? params.board : "free");
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (ready && !userId && area) {
      const next = `/${area.slug}/write${params.board && isBoardId(params.board) ? `?board=${params.board}` : ""}`;
      router.replace({ pathname: "/login", params: { next } });
    }
  }, [ready, userId, area, params.board]);

  if (!area) return <Empty>없는 지역이에요.</Empty>;
  if (!userId) return null;

  async function submit() {
    setError("");
    if (!prov) return setError("지역을 골라 주세요.");
    if (!title.trim() || !body.trim()) return setError("제목과 내용을 입력하세요.");
    setBusy(true);
    const { data, error } = await supabase
      .from("posts")
      .insert({ prov: prov!.code, board, title: title.trim(), body: body.trim(), price: price.trim() || null })
      .select("id")
      .single();
    setBusy(false);
    if (error) return setError(`글 올리기 실패: ${error.message}`);
    // 글쓰기 화면을 새 글 화면으로 바꿔치기 → 뒤로 가면 게시판
    router.replace(`/post/${data.id}`);
  }

  const needsPrice = board === "market" || board === "rent" || board === "homestay";

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
        {area.slug === "all" ? (
          <>
            <Text style={s.label}>지역</Text>
            <View style={s.boards}>
              {PROVINCES.map((p) => {
                const active = p.slug === pickedSlug;
                return (
                  <Pressable
                    key={p.slug}
                    onPress={() => setPickedSlug(p.slug)}
                    aria-checked={active}
                    accessibilityRole="button"
                    style={[s.chip, active && { backgroundColor: p.bg, borderColor: p.acc }]}
                  >
                    <Text style={[s.chipText, active && { color: p.acc, fontWeight: "600" }]}>{p.short}</Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : (
          <Text style={[s.where, { color: area.acc }]}>{area.name}</Text>
        )}
        <Text style={s.label}>게시판</Text>
        <View style={s.boards}>
          {BOARDS.map((b) => {
            const active = b.id === board;
            return (
              <Pressable
                key={b.id}
                onPress={() => setBoard(b.id)}
                role="radio"
                aria-checked={active}
                style={[s.chip, active && { backgroundColor: b.tint, borderColor: b.color }]}
              >
                <Text style={[s.chipText, active && { color: b.color, fontWeight: "600" }]}>{b.name}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={s.label}>제목</Text>
        <TextInput value={title} onChangeText={setTitle} maxLength={80} style={s.input} />
        {needsPrice && (
          <>
            <Text style={s.label}>가격 (선택)</Text>
            <TextInput value={price} onChangeText={setPrice} maxLength={30} placeholder="$380, $1,650/월, 무료나눔" placeholderTextColor={C.mist} style={s.input} />
          </>
        )}
        <Text style={s.label}>내용</Text>
        <TextInput value={body} onChangeText={setBody} maxLength={2000} multiline style={[s.input, { height: 200, paddingTop: 12, textAlignVertical: "top" }]} />
        {error ? <Text style={s.error}>{error}</Text> : null}
        <Button title="글 올리기" onPress={submit} loading={busy} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  wrap: { flexGrow: 1, padding: 16, gap: 8, paddingBottom: 40, backgroundColor: C.paper },
  where: { fontSize: 15, fontWeight: "600", marginBottom: 4 },
  label: { marginTop: 8, fontSize: 14, fontWeight: "500", color: C.slate },
  boards: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { borderWidth: 1, borderColor: C.line, borderRadius: 6, paddingHorizontal: 12, paddingVertical: 7 },
  chipText: { fontSize: 14, color: C.slate },
  input: { height: 48, borderWidth: 1, borderColor: C.line, borderRadius: 8, paddingHorizontal: 12, fontSize: 16, color: C.slate },
  error: { fontSize: 14, color: C.maple },
});

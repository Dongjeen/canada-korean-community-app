// 로그인·회원가입. 끝나면 ?next= 로 받은 원래 화면으로 "바꿔치기"해서 돌아감
// (뒤로 가기를 눌러도 로그인 화면이 다시 나오지 않게)
import { useState } from "react";
import { type Href, router, useLocalSearchParams } from "expo-router";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { supabase } from "@/lib/supabase";
import { safeNext } from "@/lib/next-path";
import { Button } from "@/components/ui";
import { C } from "@/lib/theme";

export default function Login() {
  // back=1: 지금 화면 위에 로그인 화면을 "올린" 경우(헤더 로그인, 좋아요·댓글) → 닫기만 하면 원래 화면
  // 그 외: 글쓰기처럼 화면 자체를 로그인으로 바꾼 경우 → next 화면으로 바꿔치기
  const { next, back } = useLocalSearchParams<{ next?: string; back?: string }>();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isLogin = mode === "login";

  function goNext() {
    if (back === "1" && router.canGoBack()) router.back();
    else router.replace(safeNext(next) as Href);
  }

  async function submit() {
    setError("");
    if (!email.includes("@") || password.length < 8) return setError("이메일과 8자 이상 비밀번호를 입력하세요.");
    setBusy(true);
    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) return setError("이메일 또는 비밀번호가 맞지 않아요.");
      } else {
        const nick = nickname.trim();
        if (nick.length < 2 || nick.length > 20) return setError("닉네임은 2~20자로 입력하세요.");
        const { data: taken } = await supabase.from("profiles").select("id").eq("nickname", nick).maybeSingle();
        if (taken) return setError("이미 쓰고 있는 닉네임이에요.");
        // DB 트리거가 user_metadata.nickname으로 profiles 행을 만듦 (웹과 같음)
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { nickname: nick } } });
        if (error) {
          return setError(
            error.code === "user_already_exists" || error.message.includes("already registered") ? "이미 가입된 이메일이에요." : `가입 실패: ${error.message}`
          );
        }
        if (!data.session) return setError("가입됐어요. 메일함에서 인증 링크를 누른 뒤 로그인하세요.");
      }
      goNext();
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
        <Text style={s.h1}>{isLogin ? "로그인" : "회원가입"}</Text>
        {!isLogin && (
          <Field label="닉네임">
            <TextInput value={nickname} onChangeText={setNickname} placeholder="2~20자, 글과 댓글에 표시돼요" maxLength={20} style={s.input} placeholderTextColor={C.mist} />
          </Field>
        )}
        <Field label="이메일">
          <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" style={s.input} />
        </Field>
        <Field label="비밀번호">
          <TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder="8자 이상" style={s.input} placeholderTextColor={C.mist} />
        </Field>
        {error ? <Text style={s.error}>{error}</Text> : null}
        <Button title={isLogin ? "로그인" : "회원가입"} onPress={submit} loading={busy} />
        <Text style={s.switch}>
          {isLogin ? "처음이신가요? " : "이미 회원인가요? "}
          <Text style={s.switchLink} onPress={() => { setError(""); setMode(isLogin ? "signup" : "login"); }}>
            {isLogin ? "회원가입" : "로그인"}
          </Text>
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flexGrow: 1, padding: 20, gap: 16, backgroundColor: C.paper },
  h1: { fontSize: 22, fontWeight: "600", color: C.slate },
  label: { fontSize: 14, fontWeight: "500", color: C.slate },
  input: { height: 48, borderWidth: 1, borderColor: C.frost, borderRadius: 8, paddingHorizontal: 12, fontSize: 16, color: C.slate },
  error: { fontSize: 14, color: C.maple },
  switch: { textAlign: "center", fontSize: 14, color: C.fog },
  switchLink: { color: C.slate, fontWeight: "500", textDecorationLine: "underline" },
});

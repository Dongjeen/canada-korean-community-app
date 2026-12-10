// 헤더 오른쪽: 검색 버튼 + (로그인 전 "로그인" 버튼 / 로그인 후 동그란 첫 글자 + 닉네임 → 내 정보)
// 글자만 있으면 버튼인지 제목인지 구분이 안 된다는 의견이 있어서, 각각 테두리가 있는 버튼 모양으로 나눔 (웹과 같음)
import { useEffect, useState } from "react";
import { Link, usePathname } from "expo-router";
import { AppState, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { onMessagesRead } from "@/lib/messages";
import { C } from "@/lib/theme";

export function HeaderUser() {
  return (
    <View style={s.wrap}>
      <Link href="/search" asChild>
        <Pressable accessibilityRole="button" accessibilityLabel="검색" style={s.iconBtn}>
          <Svg viewBox="0 0 24 24" width={19} height={19} fill="none">
            <Circle cx={11} cy={11} r={7} stroke={C.slate} strokeWidth={2} />
            <Path d="m20 20-3.5-3.5" stroke={C.slate} strokeWidth={2} strokeLinecap="round" />
          </Svg>
        </Pressable>
      </Link>
      <MessagesLink />
      <UserLink />
    </View>
  );
}

// 쪽지함 버튼 + 안 읽은 대화 수 (로그인했을 때만). 화면이 바뀔 때, 앱으로 돌아올 때, 1분마다 다시 셈
function MessagesLink() {
  const { userId } = useAuth();
  const pathname = usePathname();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!userId) return;
    let alive = true;
    const load = () =>
      supabase.rpc("unread_conversation_count").then(({ data }) => {
        if (alive && typeof data === "number") setUnread(data);
      });
    load();
    const timer = setInterval(load, 60_000);
    const sub = AppState.addEventListener("change", (st) => st === "active" && load());
    const off = onMessagesRead(load); // 대화방에서 읽음이 저장되면 바로 다시 셈
    return () => {
      off();
      alive = false;
      clearInterval(timer);
      sub.remove();
    };
  }, [userId, pathname]);

  if (!userId) return null;
  return (
    <Link href="/messages" asChild>
      <Pressable accessibilityRole="button" accessibilityLabel={unread > 0 ? `쪽지함, 안 읽은 대화 ${unread}개` : "쪽지함"} style={s.iconBtn}>
        <Svg viewBox="0 0 24 24" width={19} height={19} fill="none">
          <Path d="M4 5.5h16v11H9l-5 3.5v-14.5Z" stroke={C.slate} strokeWidth={2} strokeLinejoin="round" />
        </Svg>
        {unread > 0 && (
          <View style={s.badge}>
            <Text style={s.badgeText}>{unread > 99 ? "99+" : unread}</Text>
          </View>
        )}
      </Pressable>
    </Link>
  );
}

function UserLink() {
  const { nickname, userId } = useAuth();
  const here = usePathname();
  if (userId) {
    const name = nickname ?? "내 정보";
    return (
      <Link href="/me" asChild>
        <Pressable accessibilityRole="button" accessibilityLabel={`내 정보 ${name}`} style={s.userBtn}>
          <View style={s.avatar}>
            <Text style={s.avatarText}>{name.slice(0, 1).toUpperCase()}</Text>
          </View>
          <Text style={s.userText} numberOfLines={1}>
            {name}
          </Text>
        </Pressable>
      </Link>
    );
  }
  return (
    <Link href={{ pathname: "/login", params: { next: here, back: "1" } }} asChild>
      <Pressable accessibilityRole="button" style={s.textBtn}>
        <Text style={s.userText}>로그인</Text>
      </Pressable>
    </Link>
  );
}

const s = StyleSheet.create({
  wrap: { flexDirection: "row", alignItems: "center", gap: 8 },
  iconBtn: { width: 36, height: 36, borderRadius: 8, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  textBtn: { height: 36, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: C.line, justifyContent: "center" },
  badge: { position: "absolute", top: -6, right: -6, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: C.maple, alignItems: "center", justifyContent: "center" },
  badgeText: { fontSize: 11, fontWeight: "600", color: "#fff" },
  userBtn: { height: 36, maxWidth: 120, paddingLeft: 4, paddingRight: 10, borderRadius: 8, borderWidth: 1, borderColor: C.line, flexDirection: "row", alignItems: "center", gap: 6 },
  avatar: { width: 26, height: 26, borderRadius: 13, backgroundColor: C.snow, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 13, fontWeight: "600", color: C.fog },
  userText: { flexShrink: 1, fontSize: 14, fontWeight: "500", color: C.slate },
});

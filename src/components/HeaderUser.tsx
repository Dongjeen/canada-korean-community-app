// 헤더 오른쪽: 검색 버튼 + (로그인 전 "로그인" 버튼 / 로그인 후 동그란 첫 글자 + 닉네임 → 내 정보)
// 글자만 있으면 버튼인지 제목인지 구분이 안 된다는 의견이 있어서, 각각 테두리가 있는 버튼 모양으로 나눔 (웹과 같음)
import { Link, usePathname } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { useAuth } from "@/lib/auth";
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
      <UserLink />
    </View>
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
  userBtn: { height: 36, maxWidth: 140, paddingLeft: 4, paddingRight: 10, borderRadius: 8, borderWidth: 1, borderColor: C.line, flexDirection: "row", alignItems: "center", gap: 6 },
  avatar: { width: 26, height: 26, borderRadius: 13, backgroundColor: C.snow, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 13, fontWeight: "600", color: C.fog },
  userText: { flexShrink: 1, fontSize: 14, fontWeight: "500", color: C.slate },
});

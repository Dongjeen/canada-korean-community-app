// 헤더 오른쪽: 검색 돋보기 + (로그인 전 "로그인" / 로그인 후 닉네임 → 내 정보)
import { Link, usePathname } from "expo-router";
import { View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { useAuth } from "@/lib/auth";
import { C } from "@/lib/theme";

export function HeaderUser() {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      <Link href="/search" accessibilityLabel="검색" style={{ padding: 4 }}>
        <Svg viewBox="0 0 24 24" width={20} height={20} fill="none">
          <Circle cx={11} cy={11} r={7} stroke={C.fog} strokeWidth={2} />
          <Path d="m20 20-3.5-3.5" stroke={C.fog} strokeWidth={2} strokeLinecap="round" />
        </Svg>
      </Link>
      <UserLink />
    </View>
  );
}

function UserLink() {
  const { nickname, userId } = useAuth();
  const here = usePathname();
  if (userId) {
    return (
      <Link href="/me" style={{ fontSize: 15, fontWeight: "500", color: C.slate, paddingHorizontal: 4 }}>
        {nickname ?? "내 정보"}
      </Link>
    );
  }
  return (
    <Link href={{ pathname: "/login", params: { next: here, back: "1" } }} style={{ fontSize: 15, color: C.fog, paddingHorizontal: 4 }}>
      로그인
    </Link>
  );
}


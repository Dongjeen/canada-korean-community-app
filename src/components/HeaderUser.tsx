// 헤더 오른쪽: 검색 돋보기 + (로그인 전 "로그인" / 로그인 후 닉네임 → 내 정보)
import { Link, Stack, router, usePathname } from "expo-router";
import { Platform, View } from "react-native";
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

// 아이폰(iOS 26): 헤더 오른쪽을 시스템 유리 버튼으로 따로따로 그림.
// 직접 만든 View를 headerRight에 넣으면 버튼 두 개가 유리 캡슐 하나에 끼어 겹침 → Stack.Toolbar 사용 (Expo 문서 방식)
export function IosHeaderButtons() {
  const { nickname, userId } = useAuth();
  const here = usePathname();
  return (
    <Stack.Toolbar placement="right">
      <Stack.Toolbar.Button icon="magnifyingglass" accessibilityLabel="검색" onPress={() => router.push("/search")} />
      <Stack.Toolbar.Button
        accessibilityLabel={userId ? "내 정보" : "로그인"}
        onPress={() => (userId ? router.push("/me") : router.push({ pathname: "/login", params: { next: here, back: "1" } }))}
      >
        {userId ? (nickname ?? "내 정보") : "로그인"}
      </Stack.Toolbar.Button>
    </Stack.Toolbar>
  );
}

// 화면에서 쓰는 방법: 아이폰은 <IosHeaderButtons />를 화면 안에 그리고, 나머지는 headerRight로
export const headerRightFor = Platform.OS === "ios" ? undefined : () => <HeaderUser />;

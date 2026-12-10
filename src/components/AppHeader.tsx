// 앱 위쪽 머리(헤더)를 직접 그림. 아이폰 26은 기본 헤더의 버튼(뒤로·오른쪽 버튼)을 무조건 유리 캡슐로 그려서
// 웹사이트와 어울리지 않았음 → Stack의 header 옵션으로 이 컴포넌트를 쓰면 모든 휴대폰에서 웹과 같은 모양.
// 왼쪽: 뒤로(이전 화면이 없으면 홈) / 가운데: 제목(홈은 로고) / 오른쪽: 화면이 정한 버튼(검색·로그인)
import { router, type NativeStackHeaderProps } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { C } from "@/lib/theme";

export function AppHeader({ navigation, route, options, back }: NativeStackHeaderProps) {
  const insets = useSafeAreaInsets();
  const isHome = route.name === "index";
  const title = typeof options.title === "string" ? options.title : "";

  const titleNode =
    typeof options.headerTitle === "function" ? (
      options.headerTitle({ children: title, tintColor: C.slate })
    ) : (
      <Text style={s.title} numberOfLines={1}>
        {title}
      </Text>
    );

  return (
    <View style={[s.wrap, { paddingTop: insets.top }]}>
      <View style={s.bar}>
        {!isHome && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={back ? "뒤로" : "홈으로"}
            hitSlop={10}
            onPress={() => (back ? navigation.goBack() : router.replace("/"))}
            style={s.back}
          >
            <Svg viewBox="0 0 24 24" width={24} height={24} fill="none">
              <Path d="M15 5l-7 7 7 7" stroke={C.slate} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </Pressable>
        )}
        <View style={s.center}>{titleNode}</View>
        {options.headerRight ? <View style={s.right}>{options.headerRight({ tintColor: C.slate, canGoBack: !!back })}</View> : null}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  // 웹 헤더처럼: 위에 빨간 띠, 흰 바탕, 아래 얇은 선
  wrap: { backgroundColor: C.paper, borderTopWidth: 3, borderTopColor: C.maple, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.frost },
  bar: { height: 52, flexDirection: "row", alignItems: "center", paddingHorizontal: 12, gap: 4 },
  back: { width: 36, height: 36, alignItems: "center", justifyContent: "center", marginLeft: -6 },
  center: { flex: 1, minWidth: 0, justifyContent: "center", paddingLeft: 4 },
  title: { fontSize: 17, fontWeight: "600", color: C.slate },
  right: { flexDirection: "row", alignItems: "center" },
});

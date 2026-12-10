// 앱 전체 틀: 로그인 상태 상자 + 화면 쌓기(Stack). 뒤로 가기는 휴대폰 기본 동작 그대로.
import { Stack, enableLegacyHeaderAppearance } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { AuthProvider } from "@/lib/auth";
import { C } from "@/lib/theme";

// 아이폰(iOS 26)의 유리(Liquid Glass) 헤더 대신 웹사이트와 같은 흰 헤더 + 아래 구분선.
// 유리 헤더는 버튼이 아이폰 전용 모양이라 웹과 어울리지 않았음 (Expo 문서의 enableLegacyHeaderAppearance)
enableLegacyHeaderAppearance();

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTintColor: C.slate,
          headerTitleStyle: { fontSize: 17, fontWeight: "600" },
          headerShadowVisible: true, // 아래 얇은 구분선 (웹 헤더의 border-b와 같은 역할)
          headerStyle: { backgroundColor: C.paper },
          headerBackButtonDisplayMode: "minimal",
          contentStyle: { backgroundColor: C.canvas },
        }}
      >
        <Stack.Screen name="index" options={{ title: "단풍마당" }} />
        <Stack.Screen name="[prov]/index" options={{ title: "" }} />
        <Stack.Screen name="[prov]/write" options={{ title: "글쓰기" }} />
        <Stack.Screen name="post/[id]" options={{ title: "" }} />
        <Stack.Screen name="login" options={{ title: "로그인" }} />
        <Stack.Screen name="news" options={{ title: "한인 뉴스" }} />
        <Stack.Screen name="search" options={{ title: "검색" }} />
        <Stack.Screen name="me" options={{ title: "내 정보" }} />
      </Stack>
    </AuthProvider>
  );
}

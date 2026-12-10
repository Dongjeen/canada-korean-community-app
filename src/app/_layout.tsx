// 앱 전체 틀: 로그인 상태 상자 + 화면 쌓기(Stack). 뒤로 가기는 휴대폰 기본 동작 그대로.
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { AuthProvider } from "@/lib/auth";
import { C } from "@/lib/theme";

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTintColor: C.slate,
          headerTitleStyle: { fontSize: 17, fontWeight: "600" },
          headerShadowVisible: false,
          headerBackButtonDisplayMode: "minimal",
          contentStyle: { backgroundColor: C.canvas },
        }}
      >
        <Stack.Screen name="index" options={{ title: "캐나다 한인" }} />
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

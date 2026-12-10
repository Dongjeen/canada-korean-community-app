// 앱 전체 틀: 로그인 상태 상자 + 화면 쌓기(Stack). 뒤로 가기는 휴대폰 기본 동작 그대로.
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { AuthProvider } from "@/lib/auth";
import { C } from "@/lib/theme";
import { AppHeader } from "@/components/AppHeader";

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          // 머리(헤더)는 직접 그림: 아이폰 26 기본 헤더는 버튼을 유리 캡슐로 그려 웹과 어울리지 않음
          header: (props) => <AppHeader {...props} />,
          // iOS 26은 헤더를 기본으로 투명하게 띄워 내용이 밑으로 들어감 → 직접 그린 헤더 아래에서 내용이 시작하게
          headerTransparent: false,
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
        <Stack.Screen name="messages/index" options={{ title: "쪽지함" }} />
        <Stack.Screen name="messages/[id]" options={{ title: "쪽지" }} />
      </Stack>
    </AuthProvider>
  );
}

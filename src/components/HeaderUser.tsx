// 헤더 오른쪽: 로그인 전 "로그인", 로그인 후 닉네임(내 정보로)
import { Link, usePathname } from "expo-router";
import { useAuth } from "@/lib/auth";
import { C } from "@/lib/theme";

export function HeaderUser() {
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

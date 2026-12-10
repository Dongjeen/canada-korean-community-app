// 로그인 후 돌아갈 주소 검사 (웹 web/lib/next-path.ts와 같은 규칙): 앱 안 주소만 허용
export function safeNext(value: unknown, fallback = "/"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (value.startsWith("/login")) return fallback;
  return value;
}

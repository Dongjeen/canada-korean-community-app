// Supabase 연결 — 웹사이트와 같은 DB, 같은 회원.
// 로그인 상태는 휴대폰 안(SQLite로 만든 localStorage)에 저장돼서 앱을 껐다 켜도 유지됨.
import "expo-sqlite/localStorage/install";
import { AppState, Platform } from "react-native";
import { createClient } from "@supabase/supabase-js";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) {
  throw new Error(".env.local에 EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY를 넣어 주세요 (.env.example 참고)");
}

export const supabase = createClient(url, key, {
  auth: {
    storage: localStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// 앱이 화면에 있을 때만 로그인 토큰 자동 갱신 (휴대폰에서는 배경에서 계속 돌면 배터리 낭비)
if (Platform.OS !== "web") {
  AppState.addEventListener("change", (state) => {
    if (state === "active") supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

// 웹사이트(web/lib/queries.ts)와 같은 모양으로 읽음. 외래키를 꼭 지정 (안 하면 PGRST201)
export const POST_LIST_SELECT =
  "id, prov, board, title, price, views, created_at, author_id, author:profiles!posts_author_id_fkey(nickname), likes(count), comments(count)";

export type PostListItem = {
  id: number;
  prov: string;
  board: string;
  title: string;
  price: string | null;
  views: number;
  created_at: string;
  author_id: string;
  author: { nickname: string } | null;
  likes?: { count: number }[];
  comments: { count: number }[];
};

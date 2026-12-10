// 로그인 상태를 앱 전체에서 쓰기 위한 상자(Context).
// 닉네임은 웹과 똑같이 user_metadata.nickname에서 꺼냄 (profiles를 다시 조회하지 않음)
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";

type Auth = { session: Session | null; userId: string | null; nickname: string | null; ready: boolean };
const AuthContext = createContext<Auth>({ session: null, userId: null, nickname: null, ready: false });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    // 로그인·로그아웃·토큰 갱신이 일어날 때마다 자동으로 알려 줌
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const user = session?.user;
  return (
    <AuthContext.Provider
      value={{ session, userId: user?.id ?? null, nickname: (user?.user_metadata?.nickname as string) ?? null, ready }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

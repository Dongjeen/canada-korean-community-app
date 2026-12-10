# 단풍마당 (캐나다 한인 커뮤니티) — 앱

웹사이트 [canada-korean-community](https://github.com/Dongjeen/canada-korean-community)의 휴대폰 앱입니다.
**같은 Supabase DB와 같은 회원**을 씁니다. 웹에서 쓴 글이 앱에 보이고, 앱에서 가입한 아이디로 웹에 로그인할 수 있습니다.

- Expo SDK 58, Expo Router, React Native, TypeScript
- 화면: 홈(지역·최신 글·뉴스), 지역 게시판(카테고리), 글 상세(좋아요·댓글·신고·차단), 글쓰기, 로그인·회원가입, 한인 뉴스, 내 정보

## 처음 실행하기

1. 패키지 설치
   ```
   npm install
   ```
2. `.env.example`을 복사해 `.env.local`을 만들고, 웹의 `.env.local`에 있는 Supabase 주소와 공개 키를 넣습니다.
   ```
   EXPO_PUBLIC_SUPABASE_URL=https://....supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```
   공개 키(publishable/anon)만 넣습니다. `service_role`이나 `sb_secret_` 키는 절대 넣지 마세요.
3. 개발 서버 실행
   ```
   npx expo start
   ```
   휴대폰에 **Expo Go** 앱을 깔고 화면의 QR 코드를 찍으면 바로 실행됩니다. (컴퓨터와 휴대폰이 같은 와이파이)
   `w`를 누르면 브라우저에서도 볼 수 있습니다.

## 확인

```
npx tsc --noEmit
npx eslint src
```

## 폴더

```
src/app/            화면 (파일 하나 = 화면 하나)
  index.tsx         홈
  [prov]/index.tsx  지역 게시판  (/ab, /ab?board=rent)
  [prov]/write.tsx  글쓰기
  post/[id].tsx     글 상세
  login.tsx         로그인·회원가입
  news.tsx          한인 뉴스
  me.tsx            내 정보
src/components/     화면 조각 (글 목록 줄, 아이콘, 버튼)
src/lib/            Supabase 연결, 로그인 상태, 지역·게시판 목록, 뉴스
```

## 앱스토어·플레이스토어에 올리려면

EAS(Expo의 빌드 서비스)로 만듭니다. Apple 개발자 계정(연 99달러)과 Google Play 개발자 계정(한 번 25달러)이 필요합니다.
```
npx eas-cli@latest build --platform all
```

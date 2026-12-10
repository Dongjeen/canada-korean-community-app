# AGENTS.md — AI 코딩 도구가 이 저장소에서 지킬 규칙

이 앱은 웹 저장소 `canada-korean-community`와 **같은 Supabase DB**를 씁니다.
DB 구조, 권한(RLS), 마이그레이션은 웹 저장소에 있고, 이 저장소에서는 DB를 바꾸지 않습니다.

## 작업 방식

- `main`에 직접 커밋하지 말고 `feat/...`, `fix/...` 브랜치 → Pull Request.
- 커밋 메시지는 `feat:`, `fix:`, `design:`, `docs:`, `chore:` 로 시작합니다.
- PR 전에 `npx tsc --noEmit`, `npx eslint src`가 에러 없이 끝나야 합니다.
- 패키지는 `npx expo install <이름>`으로 넣습니다 (SDK에 맞는 버전을 골라 줌).

## Expo는 자주 바뀝니다 — 기억에 의존하지 말 것

- 지금 버전: **Expo SDK 58**, Expo Router, React Native 0.88, React 19.
- Expo API를 쓰기 전에 `https://docs.expo.dev/versions/v58.0.0/` 또는 `https://docs.expo.dev/llms.txt`를 확인합니다.
- 화면은 `src/app/`에만 둡니다 (파일 하나 = 화면). 화면이 아닌 코드는 `src/components`, `src/lib`.
- `ios/`, `android/` 폴더는 직접 만들거나 고치지 않습니다. 설정은 `app.json`에서.

## 앱 규칙

- Supabase는 `src/lib/supabase.ts`의 `supabase`만 씁니다. 로그인 상태는 `useAuth()`.
- 닉네임은 `session.user.user_metadata.nickname`. 헤더 표시용으로 `profiles`를 다시 조회하지 않습니다.
- 임베드할 때 외래키를 지정합니다: `profiles!posts_author_id_fkey`, `profiles!comments_author_id_fkey` (안 하면 PGRST201).
- 에러 구분은 코드로 합니다 (`23505` = 중복).
- 지역 코드는 DB에 대문자(`AB`), 주소에는 소문자(`/ab`). `src/lib/constants.ts`는 웹의 `web/lib/constants.ts`와 똑같이 유지합니다.
- 다른 화면에서 돌아올 때 새로 읽어야 하는 목록은 `useFocusEffect`로 읽습니다.
- 로그인 화면:
  - 지금 화면 위에 올릴 때(헤더, 좋아요, 댓글) → `router.push({ pathname: "/login", params: { next, back: "1" } })` (로그인 후 닫힘)
  - 화면 자체를 로그인으로 바꿀 때(글쓰기, 내 정보) → `router.replace({ pathname: "/login", params: { next } })` (로그인 후 next로 바꿔치기)
- 글 올린 뒤는 `router.replace`로 상세 화면 (뒤로 가면 게시판). 삭제 뒤는 이전 화면이 없으면 지역 게시판으로.
- `Link asChild` 안의 `Pressable`에는 `style`을 **객체 하나**로 줍니다. 함수(`({pressed}) => ...`)나 배열을 주면 웹에서 스타일이 사라지거나 에러가 납니다.
  여러 개를 합칠 때는 `StyleSheet.flatten([...])`.
- 선택 상태는 `aria-selected`, `aria-checked`, 버튼은 `accessibilityRole="button"`.
- 뉴스는 Google 뉴스 한국어 RSS에서 제목·언론사·시간·링크만. 기사 본문을 가져오지 않습니다.
- 화면 구성은 웹과 맞춥니다: 홈(지역·내 지역·최신 글·인기 글·게시판별 최신 글·뉴스), 검색(`/search`),
  내 정보(프로필·활동 숫자·내 글/내 댓글/좋아요한 글/설정 탭). 웹에 기능을 더하면 앱에도 더합니다.
- 렌더 중에 `Date.now()`를 직접 부르지 않습니다 (lint의 purity 규칙). `useState(() => Date.now())`처럼 처음 한 번만.

## 쪽지 (웹과 같은 DB)

- 글 상세의 "쪽지 보내기" → `rpc("start_conversation")` → `/messages/[id]`. 쪽지함은 `/messages`.
- 쓰기는 모두 DB 함수로만 합니다: `start_conversation`, `send_message`, `mark_conversation_read`, `leave_conversation`,
  `unread_conversation_count`. 테이블에 직접 insert/update하면 권한 에러가 납니다 (차단·횟수 제한·길이를 DB가 검사).
- 에러는 코드로: `MS001` 차단, `MS002` 너무 자주, `MS003` 내 글, `MS004` 없음, `MS005` 상대가 나감 → `src/lib/messages.ts`의 문장.
- 대화방은 화면이 보이는 동안 5초마다 새로 읽습니다. 읽음 기록은 `await`로 저장을 기다린 뒤 `emitMessagesRead()`로
  헤더 숫자를 다시 세게 합니다 (기다리지 않으면 답장해야만 숫자가 사라짐). 내 쪽지 아래 "안 읽음"/"읽음"은 `isReadByOther`. 쪽지 신고는 `reports`에 `target_type: "message"`.
- 홈의 상자마다 "더보기"(`MoreLink`): 최신 글 `/all`, 인기 글 `/all?sort=views&period=week`, 게시판 상자 `/all?board=`, 뉴스 `/news`.
  `/all`은 캐나다 전체 목록(`findArea`, `CANADA`). 글쓰기에서 지역을 고르게 함.

## 보안

- `.env.local`은 커밋하지 않습니다. `EXPO_PUBLIC_`이 붙은 값은 앱 안에 그대로 들어가 공개됩니다.
- `service_role` 키, `sb_secret_` 키는 앱에 절대 넣지 않습니다. 권한은 DB(RLS)가 지킵니다.

## 디자인 (웹과 같은 규칙)

- 이름은 **단풍마당**. 로고는 `src/components/Logo.tsx`(웹과 같은 모양), 앱 아이콘은 `assets/images/*.png`
  (빨간 바탕 + 흰 단풍잎). 아이콘을 바꾸면 iOS(`icon.png`), 안드로이드(foreground/background/monochrome), 시작 화면을 같이 바꿉니다.
- 지역 이름표(홈 지역 상자, 내 지역, 검색·글쓰기·설정·뉴스의 지역 버튼, 화면 제목)는 모두 영어 약자(`abbr`)로 웹과 통일.
  한글 정식 이름(`name`)은 지역 화면의 큰 제목과 `accessibilityLabel`에만. 홈 지역 상자는 약자 + 대표 도시(`main`).
- 목록의 지역 표시는 `ProvCode`(AB·BC… 약자), 가격은 가격 게시판(`PRICE_BOARDS`) 목록에서만 둘째 줄 맨 앞 (웹과 같음).
- 지역 목록은 정렬(최신·조회)·기간(오늘·1주일·1개월)을 DB에서 처리하고, 20개씩 아래로 내리면 더 불러옵니다(`.range`).

- 색은 `src/lib/theme.ts`(웹 globals.css와 같은 값)와 `constants.ts`의 지역·게시판 색만 씁니다.
  버튼·입력칸 테두리는 `C.line`, 줄 사이 구분선은 `C.frost` (frost는 흰 바탕에서 버튼 경계가 안 보임).
- 목록 둘째 줄: 글쓴이(`fog`, 500) → 시간 → 하트+좋아요 수 → 눈+조회수 (웹과 같음). 헤더 오른쪽은 테두리 있는 검색·로그인/닉네임 버튼.
- 카테고리 아이콘·게시판 태그는 어디서나 게시판마다 고유 색. 지역 색은 지역 이름과 왼쪽 띠에만 (한 화면을 지역 색으로 도배하지 않음).
- 바탕은 옅은 회색(`C.canvas`), 내용은 흰 블록(`C.paper`)으로 나누고 블록 사이는 8px 회색 틈.
- iOS 26부터 헤더가 투명(Liquid Glass)이라, 화면의 가장 바깥 `ScrollView`/`FlatList`에는 꼭
  `contentInsetAdjustmentBehavior="automatic"`을 넣습니다. 없으면 내용이 헤더 밑으로 들어가 겹칩니다.
- 헤더는 `src/components/AppHeader.tsx`로 **직접 그립니다** (`_layout.tsx`의 `header` 옵션). 아이폰 26 기본 헤더는
  `enableLegacyHeaderAppearance()`를 써도 뒤로·오른쪽 버튼을 유리 캡슐로 그려서 웹과 어울리지 않았습니다.
  모양은 웹 헤더와 같게: 흰 바탕, 아래 얇은 선 (위쪽 빨간 띠는 없앰), 왼쪽 `<` 뒤로(이전 화면이 없으면 홈), 제목, 오른쪽 `headerRight`.
  화면에서는 지금처럼 `title`, `headerTitle`, `headerRight`만 정하면 됩니다. `headerTransparent`는 `false` 유지.
  오른쪽 버튼은 모든 플랫폼에서 `HeaderUser`(검색 돋보기 + 쪽지(로그인 시, 안 읽은 수) + 로그인/닉네임).
- 게시판 목록 위 "이 게시판에서 검색" → `/search?q=&prov=&board=` (웹과 같음).
- 빨강(`maple`)은 단풍잎, 글쓰기·글 올리기·쪽지 보내기(대화방) 버튼, 댓글 수, 안 읽은 쪽지 표시에만.
- 글자 굵기는 400/500/600만. 메타 정보는 가운뎃점 대신 간격(`gap`)으로 나눕니다.
- 문구는 있는 그대로 ("로그인", "글 올리기"). 광고 문구, 이모지, 화살표(→)를 붙이지 않습니다.

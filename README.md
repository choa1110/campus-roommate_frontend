# 캠퍼스 룸메이트 · 모바일 앱

학교 근처 매물과 룸메이트 모집 글을 한곳에서 볼 수 있는 앱입니다. React Native와 Expo로 만들고 TypeScript를 사용했습니다.

방을 구할 때는 사진과 조건을 먼저 보지만, 같이 살 사람을 찾을 때는 상대가 어떤 생활을 하는지가 더 궁금했습니다. 매물과 룸메이트 모집 화면을 따로 두고, 글을 보다가 궁금한 점은 작성자에게 채팅으로 물어볼 수 있게 했습니다.

[화면 구성](src/screens) · [Spring Boot 백엔드](https://github.com/choa1110/project_roommate)

## 웹과 앱에서 확인할 수 있는 기능

- [로그인 상태 관리](src/contexts/AuthContext.tsx)에서 앱을 다시 열 때 세션 복원을 처리합니다.
- [게시글 업데이트](src/api/boardLive.ts)와 [채팅 연결](src/api/chatTransport.ts)을 분리해 실시간 이벤트를 처리합니다.
- [영상 재생](src/components/VideoPlayer.tsx)은 expo-video를 사용합니다. API와 클라이언트 모두에서 영상 기능을 켜야 합니다.

## 로컬 실행과 테스트

1. `npm ci`로 잠금 파일에 맞춰 의존성을 설치합니다.
2. `.env.example`을 `.env`로 복사하고 EXPO_PUBLIC_API_URL에 개발 서버 주소를 입력합니다. 로컬 웹에서는 `http://localhost:8080`을 사용합니다. EXPO_PUBLIC_ 변수는 앱에 포함되므로 비밀키를 넣지 마세요.
3. `npx expo start --web`으로 웹 화면을 실행합니다. 실제 로그인과 학교 인증에는 별도 백엔드와 메일 설정이 필요합니다.
4. `npx tsc --noEmit`으로 타입을 검사합니다. 웹 빌드 검증은 API 주소를 HTTPS 예시 주소인 `https://api.example.com`으로 설정한 뒤 `npm run build:web`, `node --test tests/*.test.cjs` 순으로 실행합니다. 예시 주소는 실제 로그인 서버가 아닙니다.

Android 네이티브 빌드에는 앱 패키지에 맞는 본인 Firebase 프로젝트의 google-services.json을 루트에 추가하세요. 파일은 Git에서 제외됩니다. 배포 예시의 프로젝트와 문의 주소는 실제 서비스에 맞게 교체해야 합니다.

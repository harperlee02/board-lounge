# 보드 라운지

로그인 없이 링크 하나로 친구와 바로 즐기는 웹 보드게임 사이트.

| 게임 | 인원 | 방식 |
|---|---|---|
| 넘버 코드 | 2~4 | 숨겨진 숫자 타일 추리 (다빈치 코드 방식) |
| 타일 러미 | 2~4 | 숫자 타일로 줄·묶음 만들기 (루미큐브 방식) |
| 요트 다이스 | 1~4 | 주사위 족보 점수 |
| 리버시 | 2 | 돌 뒤집기 |
| 오목 | 2 | 다섯 개 잇기 (자유룰) |

- **혼자하기**: 봇과 대결. 서버 설정 없이도 바로 동작
- **친구와 하기**: 방 만들기 → 링크 공유 → 친구가 닉네임만 넣고 참가. 빈자리는 봇으로 채울 수 있음

기술: Next.js 16 (App Router) · Supabase Realtime (방 통신) · Vercel (배포)

---

## 배포 가이드 (처음 하는 사람 기준, 약 1시간)

준비물: 이메일 하나. 모두 무료 요금제로 충분해.

### 1단계. 내 컴퓨터에서 실행해 보기 (선택)

1. [Node.js](https://nodejs.org) LTS 버전 설치
2. 이 폴더에서 터미널을 열고:
   ```bash
   npm install
   npm run dev
   ```
3. 브라우저에서 http://localhost:3000 접속 → 혼자하기가 되면 성공

### 2단계. Supabase 만들기 (온라인 대전용 실시간 서버)

1. https://supabase.com 가입 → **New project**
2. 이름 아무거나, 지역은 **Northeast Asia (Seoul)**, 비밀번호는 아무거나 정해서 저장
3. 프로젝트가 만들어지면 **Project Settings → API** (또는 **Connect** 버튼)로 가서 두 값을 복사
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` 키 (새 화면에서는 `publishable` 키) → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. 로컬에서 테스트하려면 이 폴더에 `.env.local` 파일을 만들고 `.env.example` 형식대로 두 값을 붙여넣기

> 데이터베이스 테이블은 만들 필요 없어. 방은 Realtime 채널(브로드캐스트)만 써.
> 혹시 방이 연결되지 않으면 Supabase **Realtime → Settings**에서 "Allow public access"(공개 채널 허용)가 켜져 있는지 확인해.

### 3단계. GitHub에 올리기

1. https://github.com 가입 → 오른쪽 위 **+ → New repository** → 이름 `board-lounge`, Private 가능 → Create
2. 가장 쉬운 방법: 생성된 저장소 페이지에서 **uploading an existing file** 링크를 눌러 이 폴더 안의 파일을 전부 끌어다 놓고 Commit
   - `node_modules`, `.next` 폴더와 `.env.local` 파일은 올리지 마 (키가 공개될 수 있어)

### 4단계. Vercel로 배포

1. https://vercel.com 에 GitHub 계정으로 가입
2. **Add New → Project** → 방금 만든 `board-lounge` 저장소 **Import**
3. **Environment Variables**에 2단계의 두 값을 그대로 추가
4. **Deploy** → 1~2분 뒤 `board-lounge.vercel.app` 같은 주소가 생김

이후로는 GitHub에서 파일을 고치면 Vercel이 자동으로 다시 배포해.

### 5단계. 내 도메인 연결 (선택)

1. 가비아·Cloudflare·Namecheap 등에서 도메인 구매
2. Vercel 프로젝트 → **Settings → Domains** → 도메인 입력 → 안내되는 DNS 값을 도메인 회사에 입력

---

## 배포 후 꼭 해볼 테스트

1. 컴퓨터에서 게임 하나 골라 **방 만들기**
2. 휴대폰(와이파이 말고 LTE도 한 번)으로 초대 링크 열기 → 닉네임 입력 → 참가
3. 방장이 **게임 시작** → 양쪽 화면에서 번갈아 두기
4. 휴대폰을 새로고침해도 자리가 유지되는지 확인

## 구조

```
app/                 페이지 (홈, /g/게임, /solo/게임, /r/방코드)
components/          화면 (RoomView: 방·대기실, games/: 게임별 판)
lib/games/           게임 규칙과 봇 (화면과 분리돼 있어서 규칙만 고치기 쉬움)
lib/room.js          온라인 방 동작
lib/site.js          사이트 이름·문구
```

## 알아둘 점

- **방장 브라우저가 서버 역할**을 해. 방장이 탭을 닫으면 게임이 멈추고, 다시 열면 이어서 진행돼.
- 숨긴 타일 정보도 방 안의 모든 브라우저로 전달돼. 친구끼리는 문제없지만, 개발자 도구로 엿보는 것까지 막으려면 서버(Supabase Edge Function 등)에서 판정하도록 바꿔야 해.
- 랭킹이나 전적 기록은 아직 없어. Supabase 데이터베이스 테이블을 붙여서 추가할 수 있어.
- 게임 이름과 그림은 원작 상표나 디자인과 겹치지 않게 새로 만들었어. 원작 이름이나 로고를 넣고 싶어도 그대로 쓰지 않는 게 안전해.

## 이름 바꾸기

`lib/site.js`에서 사이트 이름과 소개 문구를 바꾸면 전체에 반영돼.

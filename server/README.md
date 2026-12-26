# WSC · CUSTOM STUDIO — 의견 게시판 API 서버 (`server/`)

판매 사이트의 **'다른 상품 추가 문의 받습니다' 의견 게시판**을 모든 방문자가 함께 보는
공용 저장소로 쓰기 위한 초경량 Flask API 서버입니다. Render 무료 웹서비스에서 1클릭으로 배포할 수 있습니다.

- 프론트엔드 연동 지점: `js/config.js` 의 `INQUIRY_API_URL`
  (비어 있는 동안에는 기존처럼 브라우저 `localStorage`에만 저장됩니다.)

## 배포 (Render Blueprint · 원클릭)

1. 아래 링크를 엽니다.
   https://render.com/deploy?repo=https://github.com/woosung3174-creator/wsc-custom-studio
2. GitHub 계정으로 로그인 → 저장소 권한 허용 → **Apply** 클릭.
   저장소 루트의 `render.yaml` 을 읽어 아래 서비스가 자동 생성됩니다.
   - 서비스 이름: `wsc-inquiry-api`
   - 플랜: Free · 리전: Singapore · 루트 폴더: `server`
   - 빌드: `pip install -r requirements.txt`
   - 실행: `gunicorn app:app --bind 0.0.0.0:$PORT --workers 1 --threads 4`
   - 헬스 체크: `/health`
3. 배포가 끝나면 `https://wsc-inquiry-api.onrender.com` (이름이 겹치면 뒤에 임의 문자열이 붙습니다) 형태의
   주소가 발급됩니다. 브라우저에서 `주소/health` → `{"ok":true}` 가 보이면 성공입니다.
4. 발급된 주소를 `js/config.js` 에 넣습니다. **끝에 `/inquiries` 를 꼭 붙입니다.**

```js
const INQUIRY_API_URL = "https://wsc-inquiry-api.onrender.com/inquiries";
```

## Render 무료 플랜 주의사항

- **15분 유휴 절전**: 15분 동안 요청이 없으면 서비스가 잠들고, 다음 첫 요청은 깨어나는 데
  30~50초 정도 걸릴 수 있습니다(그동안 사이트의 의견 목록은 "불러오지 못했어요"로 보였다가,
  다시 열면 정상 표시). 트래픽이 꾸준하면 대부분 깨어 있는 상태로 유지됩니다.
- **로컬 파일은 영구 저장이 아님**: 무료 웹서비스에는 영구 디스크가 없어 기본 SQLite 파일
  (`DATA_DIR/inquiries.db`)은 **재배포·재기동 시 초기화될 수 있습니다.** 가벼운 의견 게시판 용도로는
  충분하지만, 의견을 오래 보관하고 싶다면 아래 영구 DB로 전환하세요.
- **영구 DB 전환 (코드 수정 불필요)**: Render 대시보드 → 해당 서비스 → *Environment* 에
  `DATABASE_URL` 만 추가하면 서버가 자동으로 PostgreSQL을 사용합니다.
  - Render Postgres 무료 플랜은 생성 후 30일 뒤 만료되는 제약이 있어 기본 구성에는 넣지 않았습니다.
    (만료 전 유료 전환하거나, Neon · Supabase 등 무료 Postgres의 연결 문자열을 넣어도 됩니다.)
  - 예) `postgresql://user:password@host:5432/dbname` (Neon 등은 `?sslmode=require` 포함 그대로 입력)
- 절전을 없애려면 유료 인스턴스(Starter)로 올리거나, 외부 모니터링으로 주기적으로 `/health` 를 호출하면 됩니다.

## API

| 메서드 | 경로 | 설명 |
| --- | --- | --- |
| `GET` | `/health` | 상태 확인 → `{"ok": true}` |
| `GET` | `/inquiries` | 최신순 최대 200건 → `{"items": [{id, content, nick, createdAt}, ...]}` |
| `POST` | `/inquiries` | 본문 `{content, nick}` → 201 + 생성된 항목 `{id, content, nick, createdAt}` |
| `DELETE` | `/inquiries/<id>` | `X-Admin-Token` 헤더가 `ADMIN_TOKEN` 과 일치할 때만 삭제 |

### 입력 규칙

- `content`: 필수, 문자열, 앞뒤 공백 제거 후 1~1000자 (줄바꿈 허용, `\r\n` → `\n` 정규화)
- `nick`: 선택, 최대 30자. 비우거나 공백만 있으면 `익명`
- 위반 시 `400 {"error": "..."}`
- 응답의 `createdAt` 은 UTC ISO-8601 (`2026-12-26T08:40:00.123Z`)

### 연속 도배 방지 (429)

프로세스 메모리 기반 슬라이딩 윈도우로 막습니다. 제한 시 `429` + `Retry-After`(초) 헤더와
`{"error": "...", "retryAfter": n}` 을 돌려줍니다.

| 환경변수 | 기본값 | 의미 |
| --- | --- | --- |
| `RATE_LIMIT_PER_IP` | `5` | 같은 IP에서 10분 창에 최대 등록 수 |
| `RATE_LIMIT_GLOBAL` | `60` | 전체에서 10분 창에 최대 등록 수 |
| `RATE_LIMIT_WINDOW_SECONDS` | `600` | 창 길이(초) |
| `RATE_LIMIT_MIN_INTERVAL_SECONDS` | `3` | 같은 IP 연속 등록 최소 간격(초) |

### CORS

- 기본 허용: `https://woosung3174-creator.github.io` (GitHub Pages) + `http://localhost:*` · `http://127.0.0.1:*` (로컬 개발)
- 환경변수 `ALLOWED_ORIGIN` 에 쉼표로 구분해 **추가** 오리진을 넣을 수 있습니다. (예: 커스텀 도메인을 붙일 때)
- `OPTIONS` preflight 처리, 허용 헤더: `Content-Type`, `Accept`, `X-Admin-Token`

### 관리자 삭제 (선택)

`ADMIN_TOKEN` 환경변수를 설정한 경우에만 `DELETE` 가 동작합니다. 설정하지 않으면 항상 403(비활성)입니다.

```bash
curl -X DELETE "https://wsc-inquiry-api.onrender.com/inquiries/3" \
  -H "X-Admin-Token: <ADMIN_TOKEN 값>"
# 성공: 200 {"ok": true, "deleted": "3"}
```

- `ADMIN_TOKEN` 미설정 → 403
- 토큰 없음/불일치 → 403
- 없는 id → 404, 숫자가 아닌 id → 400

## 환경변수 정리

| 이름 | 필수 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `PORT` | Render 자동 | `5000` | 서버 포트 |
| `ALLOWED_ORIGIN` | 선택 | (GitHub Pages 오리진은 항상 허용) | 추가 허용 오리진, 쉼표 구분 |
| `ADMIN_TOKEN` | 선택 | (없음) | 설정 시 DELETE 활성화 |
| `DATABASE_URL` | 선택 | (없음 → SQLite) | PostgreSQL 연결 문자열 |
| `DATA_DIR` | 선택 | `server/data` | SQLite 파일 저장 폴더 |

## 로컬에서 실행 · 테스트

```bash
cd server
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

# 1) 단위 테스트 (Flask test_client · unittest)
python -m unittest -v

# 2) 실제 gunicorn 프로세스로 실행
DATA_DIR=./data PORT=5055 gunicorn app:app --bind 0.0.0.0:$PORT --workers 1 --threads 4
# 다른 터미널에서
curl http://127.0.0.1:5055/health
curl http://127.0.0.1:5055/inquiries
curl -X POST http://127.0.0.1:5055/inquiries \
  -H "Content-Type: application/json" \
  -d '{"content":"원피스 카드용 스탠드 문의드려요!","nick":"우성"}'
```

## 파일 구성

```
server/
  app.py            Flask API (저장소 추상화 · 속도 제한 · CORS · 관리자 삭제)
  requirements.txt  Flask · flask-cors · gunicorn · psycopg2-binary
  Procfile          Render/Heroku 형식 프로세스 정의 (web: gunicorn ...)
  test_app.py       unittest 기반 API 테스트
  data/             로컬 SQLite 저장 위치 (git 무시, Render에서는 임시)
render.yaml         저장소 루트의 Render Blueprint
```

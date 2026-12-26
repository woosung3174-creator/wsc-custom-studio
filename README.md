# WSC · CUSTOM STUDIO — 공식 판매 사이트

3D 프린터로 직접 제작하는 포켓몬카드 액세서리 브랜드 **WSC · CUSTOM STUDIO**의 정적 판매 페이지입니다.
빌드 과정 없이 순수 HTML / CSS / JS로 동작하며 GitHub Pages로 배포됩니다.

- 배포 주소: https://woosung3174-creator.github.io/wsc-custom-studio/
- 저장소: https://github.com/woosung3174-creator/wsc-custom-studio

## 오픈카톡 링크 연결 방법

`js/config.js` 파일의 아래 한 줄만 수정하면 됩니다.

```js
const OPEN_KAKAO_URL = "https://open.kakao.com/o/xxxxxxxx";
```

- 비어 있을 때: [오픈카톡으로 주문 보내기]를 누르면 주문서가 클립보드에 복사되고
  "주문서가 복사되었어요! 곧 오픈카톡 링크가 연결될 예정입니다." 안내가 표시됩니다.
- 입력했을 때: 같은 버튼을 누르면 주문서가 복사된 뒤 새 탭으로 오픈카톡 링크가 열립니다.

## '다른 상품 추가 문의' 게시판 저장소

상품 그리드 맨 마지막 카드(다른 상품 추가 문의 받습니다)의 의견은 `js/config.js`의 `INQUIRY_API_URL`로 저장합니다.

```js
const INQUIRY_API_URL = "https://wsc-inquiry-api.onrender.com/inquiries";
```

- 비어 있으면: 브라우저 `localStorage`(`wsc.inquiries.v1`)에만 저장됩니다. 같은 브라우저·기기에서는 즉시 등록·확인되지만 다른 사람의 기기와는 공유되지 않습니다.
- 값을 넣으면 서버 연동: `GET INQUIRY_API_URL`로 목록 조회(배열 또는 `{ items: [...] }`), `POST`로 `{ content, nick }` 등록.
  항목 형식 `{ id, content, nick, createdAt }`, CORS 허용 필요.

### 공용 서버(Render) 연결됨

현재 Render 무료 웹서비스 `wsc-inquiry-api`(싱가포르)에 연결되어 있어 모든 방문자가 같은 의견 목록을 봅니다.
`server/`의 초경량 Flask API와 저장소 루트 `render.yaml`(Render Blueprint)로 배포했습니다.
자세한 내용·환경변수·로컬 실행법은 [`server/README.md`](server/README.md)를 참고하세요.

1. 원클릭 배포: https://render.com/deploy?repo=https://github.com/woosung3174-creator/wsc-custom-studio
2. 배포 후 발급된 주소를 `js/config.js`에 입력 (끝에 `/inquiries` 포함):
   ```js
   const INQUIRY_API_URL = "https://wsc-inquiry-api.onrender.com/inquiries";
   ```

- Render 무료 플랜은 15분 유휴 시 절전되며(첫 요청 30~50초 지연 가능), 영구 디스크가 없어 로컬 SQLite 파일은 재배포·재기동 시 초기화될 수 있습니다.
- 의견을 영구 보관하려면 `DATABASE_URL` 환경변수만 추가하면 PostgreSQL로 자동 전환됩니다 (Render 무료 Postgres는 30일 만료 제약이 있어 기본 구성에서는 제외).
- 의견 삭제(DELETE)는 `ADMIN_TOKEN` 환경변수를 설정했을 때만 활성화됩니다.

## 폴더 구조

```
index.html            페이지 본문
css/style.css         스타일 (모바일 퍼스트 반응형)
js/config.js          OPEN_KAKAO_URL · 배송비 · INQUIRY_API_URL · 신년 기간 한정 할인(WSC_PROMO) 설정
js/products.js        상품 7종 데이터 (이름·정가·할인액·사진·설명)
js/app.js             필터 · 상세 모달 · 장바구니 · 주문서 로직
assets/logo.svg       WSC 카드 슬랩 모노그램 로고
assets/favicon*       파비콘
assets/images/*.jpg   웹용 상품 사진 (긴 변 최대 1200px, quality 82)
server/               의견 게시판용 Flask API (Render 무료 플랜용 · server/README.md 참고)
render.yaml           Render Blueprint (wsc-inquiry-api 웹서비스 정의)
```

## 기능

- 카테고리 필터: 전체 / 범퍼 / 스탠드 / 보관함 / 목걸이
- 상품 상세 모달: 사진 갤러리(썸네일 · 좌우 · 스와이프) · 색상 4종(살구·초록·흰색·주황) · 수량 · 요청 메모
- 장바구니 드로어: `localStorage` 저장, 수량/삭제, 배송 방법 선택(반값택배 +2,000원 / 일반택배 +4,000원),
  주문서 자동 생성 미리보기 · 복사 · 오픈카톡 전송
- 다른 상품 추가 문의 카드(그리드 마지막, 전체 필터에서만 표시): 의견 등록 → 모달 안 '남겨진 의견 (N건)' 목록에 최신순 표시
  (`INQUIRY_API_URL`이 비어 있으면 localStorage 저장, 현재는 Render 서버의 공용 게시판에 저장)
- 탑로더 범퍼 갤러리 3장(3색 탑로더 범퍼 · 블랙 탑로더 범퍼 · 포스터 컷), 히어로 메인 사진은 3색 탑로더 범퍼
- 신년 기념 할인 (`js/config.js`의 `WSC_PROMO`, `2027-01-31 23:59:59+09:00`까지 자동 적용 후 정가 복귀): 탑로더 범퍼 -500원 / 나머지 -1,000원. 상단 배너 · 카드/모달/장바구니 정가 취소선+할인가+배지 · 주문서 할인 표시. 종료 시각이 지나면 배너·배지·취소선이 모두 사라지고 정가로 자동 복원

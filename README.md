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

## 폴더 구조

```
index.html            페이지 본문
css/style.css         스타일 (모바일 퍼스트 반응형)
js/config.js          OPEN_KAKAO_URL · 배송비 설정
js/products.js        상품 7종 데이터 (이름·가격·사진·설명)
js/app.js             필터 · 상세 모달 · 장바구니 · 주문서 로직
assets/logo.svg       WSC 카드 슬랩 모노그램 로고
assets/favicon*       파비콘
assets/images/*.jpg   웹용 상품 사진 (긴 변 최대 1200px, quality 82)
```

## 기능

- 카테고리 필터: 전체 / 범퍼 / 스탠드 / 보관함 / 목걸이
- 상품 상세 모달: 사진 갤러리(썸네일 · 좌우 · 스와이프) · 색상 4종(살구·초록·흰색·주황) · 수량 · 요청 메모
- 장바구니 드로어: `localStorage` 저장, 수량/삭제, 배송 방법 선택(반값택배 +2,000원 / 일반택배 +4,000원),
  주문서 자동 생성 미리보기 · 복사 · 오픈카톡 전송

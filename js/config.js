/* ============================================================
   WSC · CUSTOM STUDIO — 사이트 설정
   ------------------------------------------------------------
   ▶ 오픈카톡 주문 링크를 받으면 아래 OPEN_KAKAO_URL 값만 바꾸면 됩니다.
     (상품 장바구니 주문용 · 문의 게시판은 맨 아래 INQUIRY_API_URL 사용)
     예) const OPEN_KAKAO_URL = "https://open.kakao.com/o/xxxxxxxx";
   ▶ 비어 있는 동안에는 [오픈카톡으로 주문 보내기]를 누르면
     주문서를 복사하고 "곧 오픈카톡 링크가 연결될 예정입니다." 안내가 뜹니다.
   ============================================================ */

const OPEN_KAKAO_URL = "https://open.kakao.com/o/sGu4CaIi";

/* ------------------------------------------------------------
   ▶ '다른 상품 추가 문의' 게시판 저장소
   - 비어 있으면( "" ) 브라우저 localStorage에만 저장됩니다.
     (같은 브라우저·기기에서 즉시 등록/확인 가능, 다른 사람의 기기와 공유 X)
   - 값을 넣으면 GET(목록 조회) · POST({ content, nick } 등록) JSON API를 사용합니다.
     예) const INQUIRY_API_URL = "https://my-api.example.com/inquiries";
     GET  → 배열 또는 { items: [...] } / 항목: { id, content, nick, createdAt }
     POST → { content, nick } 전송
   ------------------------------------------------------------ */
const INQUIRY_API_URL = "https://wsc-inquiry-api.onrender.com/inquiries";

/* 배송 방법 (장바구니에서 선택) */
const WSC_SHIPPING = [
  {
    id: "half",
    name: "반값택배",
    fee: 2000,
    note: "GS25 편의점 반값택배 · 수령 지점 지정"
  },
  {
    id: "normal",
    name: "일반택배",
    fee: 4000,
    note: "택배사 일반 배송 · 주소지 배송"
  }
];

/* ------------------------------------------------------------
   ▶ 신년 기념 할인 (기간 한정 · 자동 적용/자동 종료)
   - endAt(한국 시간)까지 자동 적용되고, 그 시각이 지나면 배너·배지·취소선이
     모두 사라지며 정가로 자동 복귀합니다. (2027-01-31 23:59:59+09:00 까지 =
     2027-02-01 00:00:00 KST 직전까지 유효)
   - 상품별 할인 금액은 js/products.js 각 상품의 `discount` 값
     (탑로더 범퍼 500원 / 나머지 1,000원)
   - 할인을 미리 끝내려면 enabled를 false로 바꾸거나 endAt을 과거 시각으로 바꾸면 됩니다.
   ------------------------------------------------------------ */
const WSC_PROMO = {
  enabled: true,
  label: "신년 기념 할인",
  shortLabel: "신년",
  period: "~1월 31일",
  detail: "탑로더 범퍼 500원 / 나머지 1,000원 할인",
  cartLabel: "신년 할인",
  orderTag: "[신년 기념 할인 적용]",
  endAt: "2027-01-31T23:59:59+09:00"
};

const WSC_CONFIG = {
  brandName: "WSC · CUSTOM STUDIO",
  brandTagline: "3D 프린팅 카드 액세서리 주문제작",
  defaultShipping: "half"
};

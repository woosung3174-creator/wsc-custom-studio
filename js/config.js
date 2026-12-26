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

const WSC_CONFIG = {
  brandName: "WSC · CUSTOM STUDIO",
  brandTagline: "3D 프린팅 카드 액세서리 주문제작",
  defaultShipping: "half"
};

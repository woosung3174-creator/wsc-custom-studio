/* ============================================================
   WSC · CUSTOM STUDIO — 상품 데이터
   가격·설명·사진을 바꾸려면 이 파일만 수정하면 됩니다.
   `price`는 정가(할인 종료 후 복귀 가격), `discount`는 기간 한정 할인 금액
   (js/config.js의 WSC_PROMO.endAt 까지 자동 적용, 끝나면 자동으로 정가 복귀).
   ============================================================ */

const COLORS = [
  { id: "apricot", name: "살구", hex: "#F2C6A0" },
  { id: "green",   name: "초록", hex: "#4E8B63" },
  { id: "white",   name: "흰색", hex: "#FFFFFF" },
  { id: "orange",  name: "주황", hex: "#EC7D32" }
];

const CATEGORIES = [
  { id: "all",      name: "전체" },
  { id: "bumper",   name: "범퍼" },
  { id: "stand",    name: "스탠드" },
  { id: "box",      name: "보관함" },
  { id: "necklace", name: "목걸이" }
];

const PRODUCTS = [
  {
    id: "toploader-bumper",
    name: "탑로더 범퍼",
    category: "bumper",
    categoryName: "범퍼",
    price: 3000,
    discount: 500,
    badge: null,
    short: "탑로더 모서리를 감싸주는 맞춤 보호 범퍼",
    description:
      "탑로더 외곽을 감싸 모서리 충격·스크래치를 줄여주는 맞춤 범퍼입니다.",
    features: [
      "탑로더 외곽에 맞춘 3D 프린팅 맞춤 설계",
      "모서리 충격 · 스크래치 완화",
      "살구 · 초록 · 흰색 · 주황 4색상"
    ],
    memoPlaceholder: "예) 탑로더 종류(Ultra PRO 등) 관련 요청",
    warning: null,
    images: [
      { src: "assets/images/toploader-bumper-1.jpg", alt: "화이트 · 레드 · 블루 탑로더 범퍼를 장착한 카드 3종" },
      { src: "assets/images/toploader-bumper-2.jpg", alt: "검은색 탑로더 범퍼를 장착한 팬텀 ex 카드" },
      { src: "assets/images/toploader-bumper-3.jpg", alt: "탑로더 범퍼를 장착한 카드 3종 (포스터 이미지)" }
    ]
  },
  {
    id: "slab-bumper",
    name: "등급카드 범퍼",
    category: "bumper",
    categoryName: "범퍼",
    price: 4000,
    discount: 1000,
    badge: "인기",
    short: "PSA 등 등급카드(슬랩) 보호 · 전시용 컬러 범퍼 (BRG는 로고 각인)",
    description:
      "PSA 등 등급카드(슬랩) 케이스 보호·전시용 컬러 범퍼입니다. 주문 시 슬랩 규격(PSA/BRG 등) 메모 가능. (※ BRG 범퍼는 브랜드 로고 각인)",
    features: [
      "등급카드(슬랩) 외곽을 감싸는 컬러 범퍼",
      "PSA · BRG 등 슬랩 규격에 맞춰 제작",
      "주문 메모에 슬랩 규격을 남겨주세요",
      "※ BRG 범퍼는 브랜드 로고 각인"
    ],
    memoPlaceholder: "예) PSA 슬랩용 3개 / BRG 슬랩용 1개",
    warning: null,
    images: [
      { src: "assets/images/slab-bumper-1.jpg", alt: "여러 색상의 등급카드 범퍼가 장착된 슬랩 단체샷" },
      { src: "assets/images/slab-bumper-2.jpg", alt: "TAG 등급카드 슬랩에 등급카드 범퍼를 착용한 모습" },
      { src: "assets/images/slab-bumper-3.jpg", alt: "화이트 등급카드 범퍼를 착용한 PSA 슬랩" }
    ]
  },
  {
    id: "card-stand",
    name: "싱카·등카 스탠드",
    category: "stand",
    categoryName: "스탠드",
    price: 5000,
    discount: 1000,
    badge: null,
    short: "싱글 카드 · 탑로더 · 등급카드를 세워두는 거치 스탠드",
    description:
      "싱글 카드·탑로더·등급카드를 깔끔하게 전시할 수 있는 거치 스탠드입니다.",
    features: [
      "싱글 카드 · 탑로더 · 등급카드 거치 가능",
      "책상 · 진열대 위 전시용",
      "3D 프린터 직접 출력"
    ],
    memoPlaceholder: "예) 거치할 카드 종류(싱카/탑로더/등급카드)",
    warning: null,
    images: [
      { src: "assets/images/stand-1.jpg", alt: "싱카·등카 스탠드 홍보 이미지" },
      { src: "assets/images/stand-2.jpg", alt: "3D 프린터 출력 직후의 스탠드 실사" }
    ]
  },
  {
    id: "toploader-box",
    name: "탑로더 보관함 (범퍼 호환 X)",
    category: "box",
    categoryName: "보관함",
    price: 15000,
    discount: 1000,
    badge: null,
    short: "탑로더를 대량으로 정리하는 전용 보관 박스",
    description:
      "탑로더를 대량으로 깔끔하게 정리·보관하는 전용 박스입니다. (※ 범퍼 장착 상태는 호환되지 않습니다.)",
    features: [
      "탑로더 대량 수납 전용 박스",
      "뚜껑 결합형 · 세워서 보관 가능",
      "※ 범퍼 장착 상태는 호환되지 않습니다"
    ],
    memoPlaceholder: "예) 보관함 색상 관련 요청",
    warning: "범퍼를 장착한 탑로더는 보관함에 호환되지 않습니다.",
    images: [
      { src: "assets/images/toploader-box-1.jpg", alt: "탑로더 보관함 그레이·옐로 오픈샷" },
      { src: "assets/images/toploader-box-2.jpg", alt: "탑로더 보관함 뚜껑 닫힘 샷" },
      { src: "assets/images/toploader-box-3.jpg", alt: "탑로더 보관함 눕힘 수납 샷" }
    ]
  },
  {
    id: "slab-box",
    name: "등급카드 보관함 (범퍼 호환 X)",
    category: "box",
    categoryName: "보관함",
    price: 17000,
    discount: 1000,
    badge: "인기",
    short: "전면·측면 전시창이 있는 등급카드(슬랩) 보관함",
    description:
      "등급카드(슬랩)를 안전하게 보관하면서 전면/측면 전시창으로 대표 카드를 볼 수 있는 보관함입니다. (※ 범퍼 장착 상태는 호환되지 않습니다.)",
    features: [
      "등급카드(슬랩) 전용 보관함",
      "전면 · 측면 전시창으로 대표 카드 진열",
      "내부 분할 수납 · 뚜껑 결합형",
      "※ 범퍼 장착 상태는 호환되지 않습니다"
    ],
    memoPlaceholder: "예) 보관함 색상 관련 요청",
    warning: "범퍼를 장착한 등급카드는 보관함에 호환되지 않습니다.",
    images: [
      { src: "assets/images/slab-box-1.jpg", alt: "등급카드 보관함 3면 전시창 닫힘 샷" },
      { src: "assets/images/slab-box-2.jpg", alt: "등급카드 보관함 정면 듀얼샷" },
      { src: "assets/images/slab-box-3.jpg", alt: "등급카드 보관함 내부 수납 분할샷" },
      { src: "assets/images/slab-box-4.jpg", alt: "등급카드 보관함 각도 분할샷" }
    ]
  },
  {
    id: "toploader-binder",
    name: "슬라이드 탑로더 바인더 (범퍼 호환 X · 6장 슬라이드)",
    category: "box",
    categoryName: "보관함",
    price: 14000,
    discount: 1000,
    badge: null,
    short: "탑로더 6장을 슬라이드로 꺼내 쓰는 바인더형 보관함",
    description:
      "탑로더 6장을 슬라이드 방식으로 수납하는 바인더형 보관함입니다. 뚜껑에는 WSC 로고가 각인되어 있습니다. (※ 범퍼를 장착한 탑로더는 호환되지 않습니다.)",
    features: [
      "탑로더 6장 슬라이드 수납",
      "바인더처럼 펼쳐 뽑아 쓰는 슬라이드 구조",
      "뚜껑에 WSC 로고 각인",
      "※ 범퍼를 장착한 탑로더는 호환되지 않습니다"
    ],
    memoPlaceholder: "예) 바인더 색상 관련 요청",
    warning: "범퍼를 장착한 탑로더는 바인더에 호환되지 않습니다.",
    images: [
      { src: "assets/images/toploader-binder-1.jpg", alt: "WSC 로고가 각인된 슬라이드 탑로더 바인더 닫힌 모습" },
      { src: "assets/images/toploader-binder-2.jpg", alt: "슬라이드 탑로더 바인더를 길게 펼친 모습" },
      { src: "assets/images/toploader-binder-3.jpg", alt: "슬라이드 탑로더 바인더 후면·바닥면 구조" }
    ]
  },
  {
    id: "slab-necklace",
    name: "등카 목걸이 (소량 커스텀)",
    category: "necklace",
    categoryName: "목걸이",
    price: 30000,
    discount: 1000,
    badge: "소량 커스텀",
    short: "등급카드(슬랩)를 목에 걸 수 있는 3D 프린팅 체인 목걸이",
    description:
      "등급카드(슬랩)를 목에 걸 수 있는 3D 프린팅 체인 목걸이입니다. 소량 커스텀 제작으로 진행됩니다.",
    features: [
      "등급카드(슬랩) 착용형 체인 목걸이",
      "3D 프린터 직접 출력 · 소량 커스텀 제작",
      "주문 메모에 원하는 색상·규격을 남겨주세요"
    ],
    memoPlaceholder: "예) PSA 슬랩용 / 원하는 체인 색상 조합",
    warning: null,
    images: [
      { src: "assets/images/slab-necklace-1.jpg", alt: "등카 목걸이 체인과 PSA 슬랩 착용 상세샷" },
      { src: "assets/images/slab-necklace-2.jpg", alt: "스탠드에 거치한 등카 목걸이" }
    ]
  },
  {
    id: "toploader-necklace",
    name: "탑로더 호환 목걸이 (소량 커스텀)",
    category: "necklace",
    categoryName: "목걸이",
    price: 27000,
    discount: 1000,
    badge: "소량 커스텀",
    short: "탑로더를 넣어 착용·전시할 수 있는 호환 체인 목걸이",
    description:
      "탑로더를 넣어 착용·전시할 수 있는 호환 체인 목걸이입니다. 소량 커스텀 제작으로 진행됩니다.",
    features: [
      "탑로더 호환 착용형 체인 목걸이",
      "3D 프린터 직접 출력 · 소량 커스텀 제작",
      "주문 메모에 원하는 색상·요청을 남겨주세요"
    ],
    memoPlaceholder: "예) 원하는 체인 색상 조합",
    warning: null,
    images: [
      { src: "assets/images/toploader-necklace-1.jpg", alt: "탑로더 호환 목걸이 체인과 탑로더 상세샷" },
      { src: "assets/images/toploader-necklace-2.jpg", alt: "스탠드에 거치한 탑로더 호환 목걸이" }
    ]
  }
];

/* 상품 그리드 맨 마지막 카드 — 다른 상품 추가 문의 / 의견 제안 (판매 상품 아님) */
const INQUIRY_CARD = {
  categoryName: "문의 · 제안",
  title: "다른 상품 추가 문의 받습니다",
  subtitle: "주문제작 · 의견 제안",
  description:
    "원하시는 카드 액세서리나 추가되었으면 하는 상품을 자유롭게 적어 주세요. 남겨주신 의견은 아래 '남겨진 의견' 목록에 바로 모여요.",
  placeholder: "예) 원피스 카드용 스탠드, 특정 슬랩 규격 범퍼, 새로운 색상 등"
};

/* 포스터 기준 공통 안내 문구 */
const WSC_INFO = {
  material: "필라멘트 (3D 프린터 직접 제작)",
  order: "상시 주문",
  colors: "살구 · 초록 · 흰색 · 주황",
  shipping: "반값택배 2,000원 / 일반택배 4,000원",
  custom: "원하시는 상품 따로 주문제작도 가능",
  refund: "배송 중 파손 시 환불 가능 · 단순 변심 / 본인 과실 환불 불가"
};

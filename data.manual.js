// data.js — 성분 / 제품 / 상호작용 데이터
// ⚠️ 교육용 데모 데이터입니다. 실제 복약 판단은 반드시 의사·약사와 상담하세요.

// ── 1) 성분(INGREDIENTS) ────────────────────────────────────────────
// 상호작용은 "성분" 단위로 정의됩니다.
const INGREDIENTS = [
  { id: "acetaminophen",  name: "아세트아미노펜",   category: "해열진통제" },
  { id: "ibuprofen",      name: "이부프로펜",       category: "소염진통제(NSAID)" },
  { id: "naproxen",       name: "나프록센",         category: "소염진통제(NSAID)" },
  { id: "aspirin",        name: "아스피린",         category: "소염진통제(NSAID)·항혈전" },
  { id: "warfarin",       name: "와파린",           category: "항응고제" },
  { id: "clopidogrel",    name: "클로피도그렐",     category: "항혈소판제" },
  { id: "omeprazole",     name: "오메프라졸",       category: "위산분비억제제" },
  { id: "simvastatin",    name: "심바스타틴",       category: "고지혈증약(스타틴)" },
  { id: "atorvastatin",   name: "아토르바스타틴",   category: "고지혈증약(스타틴)" },
  { id: "clarithromycin", name: "클래리트로마이신", category: "항생제(마크로라이드)" },
  { id: "metformin",      name: "메트포르민",       category: "당뇨약" },
  { id: "caffeine",       name: "카페인무수물",     category: "기타" },
  { id: "isopropylantipyrine", name: "이소프로필안티피린", category: "진통보조" },
  { id: "chlorpheniramine", name: "클로르페니라민", category: "항히스타민제" },
  { id: "dextromethorphan", name: "덱스트로메토르판", category: "진해제" },
  { id: "pseudoephedrine", name: "슈도에페드린",    category: "비충혈제거제" },
  { id: "codeine",        name: "코데인",           category: "마약성 진통·진해" },
  { id: "tramadol",       name: "트라마돌",         category: "진통제" },
  { id: "diazepam",       name: "디아제팜",         category: "신경안정제(벤조디아제핀)" },
  { id: "escitalopram",   name: "에스시탈로프람",   category: "항우울제(SSRI)" },
  { id: "alcohol",        name: "알코올",           category: "기타" },
];

// ── 2) 제품(PRODUCTS) ───────────────────────────────────────────────
// 사용자가 선택하는 단위. 성분 1개(=성분 자체) 또는 여러 개(복합제)를 가집니다.
// aliases: 검색용 다른 이름(상품명·동의어).
const PRODUCTS = [
  // 단일 성분 (성분명 자체로도, 대표 상품명으로도 검색되게)
  { id: "p_acetaminophen", name: "아세트아미노펜", ingredients: ["acetaminophen"], aliases: ["타이레놀", "써스펜", "세토펜", "타세놀"] },
  { id: "p_ibuprofen",     name: "이부프로펜",     ingredients: ["ibuprofen"],     aliases: ["이지엔6", "이지엔6애니", "부루펜", "캐롤에프"] },
  { id: "p_naproxen",      name: "나프록센",       ingredients: ["naproxen"],      aliases: ["낙센", "탁센", "아나프록스"] },
  { id: "p_aspirin",       name: "아스피린",       ingredients: ["aspirin"],       aliases: ["아스피린프로텍트", "바이엘아스피린", "아스트릭스"] },
  { id: "p_warfarin",      name: "와파린",         ingredients: ["warfarin"],      aliases: ["쿠마딘", "와르파린"] },
  { id: "p_clopidogrel",   name: "클로피도그렐",   ingredients: ["clopidogrel"],   aliases: ["플라빅스", "플라비톨"] },
  { id: "p_omeprazole",    name: "오메프라졸",     ingredients: ["omeprazole"],    aliases: ["로섹", "오엠피", "오메드"] },
  { id: "p_simvastatin",   name: "심바스타틴",     ingredients: ["simvastatin"],   aliases: ["조코", "심바틴"] },
  { id: "p_atorvastatin",  name: "아토르바스타틴", ingredients: ["atorvastatin"],  aliases: ["리피토", "아토르바"] },
  { id: "p_clarithromycin",name: "클래리트로마이신", ingredients: ["clarithromycin"], aliases: ["클래리시드", "클라리"] },
  { id: "p_metformin",     name: "메트포르민",     ingredients: ["metformin"],     aliases: ["글루코파지", "다이아벡스"] },
  { id: "p_diazepam",      name: "디아제팜",       ingredients: ["diazepam"],      aliases: ["바리움", "신경안정제"] },
  { id: "p_tramadol",      name: "트라마돌",       ingredients: ["tramadol"],      aliases: ["울트라셋(트라마돌)", "트리돌"] },
  { id: "p_escitalopram",  name: "에스시탈로프람", ingredients: ["escitalopram"],  aliases: ["렉사프로", "항우울제"] },
  { id: "p_alcohol",       name: "알코올(음주)",   ingredients: ["alcohol"],       aliases: ["술", "음주", "맥주", "소주", "와인"] },

  // 복합 성분 제품 (여러 성분 포함)
  { id: "p_gebolin",       name: "게보린",         ingredients: ["acetaminophen", "isopropylantipyrine", "caffeine"], aliases: ["게보린정"] },
  { id: "p_penzal",        name: "펜잘큐",         ingredients: ["acetaminophen", "caffeine"], aliases: ["펜잘", "펜잘큐정"] },
  { id: "p_tylenolcold",   name: "타이레놀콜드", ingredients: ["acetaminophen", "pseudoephedrine", "chlorpheniramine", "dextromethorphan"], aliases: ["타이레놀콜드에스", "감기약"] },
  { id: "p_pancold",       name: "판콜에이", ingredients: ["acetaminophen", "chlorpheniramine", "dextromethorphan", "caffeine"], aliases: ["판피린", "종합감기약"] },
  { id: "p_grippo",        name: "코데인복합제(진해거담)", ingredients: ["codeine", "chlorpheniramine"], aliases: ["코데인", "코대원", "기침약"] },
];

// ── 3) 상호작용(INTERACTIONS) ───────────────────────────────────────
// pair: 두 "성분" id (순서 무관). severity: high | moderate | low
// action: 권장 행동지침.
const INTERACTIONS = [
  { pair: ["aspirin", "warfarin"],      severity: "high",     summary: "출혈 위험 크게 증가", detail: "둘 다 혈액 응고를 억제해 위장출혈·멍 등 출혈 위험이 크게 높아집니다.", action: "임의 병용 금지, 반드시 의사와 상담하세요." },
  { pair: ["warfarin", "ibuprofen"],    severity: "high",     summary: "출혈 위험 증가",     detail: "NSAID가 와파린의 항응고 효과를 강화하고 위점막을 자극해 출혈 위험이 커집니다.", action: "진통이 필요하면 아세트아미노펜 등 대안을 의사와 상의하세요." },
  { pair: ["warfarin", "naproxen"],     severity: "high",     summary: "출혈 위험 증가",     detail: "NSAID(나프록센)와 와파린 병용은 출혈 위험을 높입니다.", action: "병용을 피하고 의사와 상의하세요." },
  { pair: ["warfarin", "acetaminophen"],severity: "moderate", summary: "INR 상승 가능",      detail: "아세트아미노펜을 장기·고용량 복용하면 와파린의 INR이 올라 출혈 위험이 늘 수 있습니다.", action: "단기·권장용량은 비교적 안전하나, 장기 복용 시 INR을 모니터링하세요." },
  { pair: ["aspirin", "ibuprofen"],     severity: "moderate", summary: "심혈관 보호효과 감소 + 위장장애", detail: "이부프로펜이 아스피린의 혈소판 억제 효과를 방해할 수 있고 위장출혈 위험도 늘어납니다.", action: "복용 간격을 두거나(아스피린 먼저) 의사와 상의하세요." },
  { pair: ["aspirin", "naproxen"],      severity: "moderate", summary: "NSAID 중복 — 위장출혈 위험", detail: "같은 계열(NSAID) 약을 함께 쓰면 위장출혈·신장 부담이 커집니다.", action: "동일 계열 중복을 피하세요." },
  { pair: ["ibuprofen", "naproxen"],    severity: "moderate", summary: "NSAID 중복 — 위장출혈·신장 부담", detail: "이부프로펜과 나프록센은 같은 NSAID라 함께 쓰면 부작용만 커지고 이득이 없습니다.", action: "둘 중 하나만 사용하세요." },
  { pair: ["clopidogrel", "omeprazole"],severity: "moderate", summary: "항혈소판 효과 감소", detail: "오메프라졸이 클로피도그렐 활성화 효소(CYP2C19)를 억제해 효과가 떨어질 수 있습니다.", action: "위장약이 필요하면 다른 약(판토프라졸 등)을 의사와 상의하세요." },
  { pair: ["clopidogrel", "aspirin"],   severity: "moderate", summary: "출혈 위험 증가",     detail: "두 항혈전제 병용은 치료 목적이면 처방되지만 출혈 위험이 높아집니다.", action: "자가 병용은 피하고 처방대로만 복용하세요." },
  { pair: ["simvastatin", "clarithromycin"], severity: "high", summary: "근육손상(횡문근융해증) 위험", detail: "항생제가 스타틴 분해를 막아 혈중 농도가 급증, 심한 근육통·횡문근융해증 위험이 커집니다.", action: "항생제 복용 기간 동안 스타틴 중단을 의사와 상의하세요." },
  { pair: ["atorvastatin", "clarithromycin"], severity: "high", summary: "근육손상 위험", detail: "클래리트로마이신이 아토르바스타틴 농도를 높여 근육 부작용 위험이 커집니다.", action: "병용 시 용량 조절·중단을 의사와 상의하세요." },
  { pair: ["acetaminophen", "alcohol"], severity: "high",     summary: "간 손상 위험",       detail: "음주와 아세트아미노펜을 함께 하면 간독성 대사산물이 늘어 간 손상 위험이 높아집니다.", action: "음주 중에는 아세트아미노펜 복용을 피하세요." },
  { pair: ["aspirin", "alcohol"],       severity: "moderate", summary: "위장출혈 위험 증가", detail: "알코올이 위점막을 자극해 아스피린의 위장출혈 위험을 키웁니다.", action: "공복 음주와 병용을 피하세요." },
  { pair: ["ibuprofen", "alcohol"],     severity: "moderate", summary: "위장출혈 위험 증가", detail: "음주와 NSAID 병용은 위·장 출혈 위험을 높입니다.", action: "음주 시 NSAID 복용을 피하세요." },
  { pair: ["naproxen", "alcohol"],      severity: "moderate", summary: "위장출혈 위험 증가", detail: "음주와 NSAID 병용은 위·장 출혈 위험을 높입니다.", action: "음주 시 NSAID 복용을 피하세요." },
  { pair: ["metformin", "alcohol"],     severity: "moderate", summary: "젖산산증 위험",      detail: "과음 시 메트포르민과 함께 드물지만 위험한 젖산산증 위험이 높아질 수 있습니다.", action: "과음을 피하세요." },
  { pair: ["alcohol", "chlorpheniramine"], severity: "moderate", summary: "졸음·진정 심화", detail: "항히스타민제와 음주가 겹치면 졸음·어지럼이 심해져 사고 위험이 있습니다.", action: "복용 중 음주·운전을 피하세요." },
  { pair: ["alcohol", "dextromethorphan"], severity: "moderate", summary: "어지럼·졸음 증가", detail: "진해제와 음주가 겹치면 중추신경 억제로 어지럼·졸음이 심해집니다.", action: "복용 중 음주를 피하세요." },
  { pair: ["alcohol", "diazepam"],      severity: "high",     summary: "과진정·호흡억제 위험", detail: "신경안정제와 음주는 호흡 억제·심한 진정으로 위험할 수 있습니다.", action: "절대 함께 복용하지 마세요." },
  { pair: ["alcohol", "codeine"],       severity: "high",     summary: "호흡억제 위험",      detail: "마약성 진해·진통제와 음주는 호흡 억제 위험을 크게 높입니다.", action: "절대 함께 복용하지 마세요." },
  { pair: ["diazepam", "codeine"],      severity: "high",     summary: "호흡억제 위험",      detail: "신경안정제와 마약성 약물 병용은 호흡 억제·과진정 위험이 큽니다.", action: "병용은 의사 처방 하에서만 하세요." },
  { pair: ["codeine", "tramadol"],      severity: "high",     summary: "호흡억제·세로토닌 위험", detail: "두 진통제 병용은 호흡 억제와 세로토닌 과다 위험을 높입니다.", action: "병용을 피하세요." },
  { pair: ["tramadol", "escitalopram"], severity: "high",     summary: "세로토닌 증후군 위험", detail: "트라마돌과 SSRI 병용은 세로토닌 증후군(고열·근경직·혼란)을 유발할 수 있습니다.", action: "병용 전 반드시 의사와 상의하세요." },
  { pair: ["pseudoephedrine", "caffeine"], severity: "low",  summary: "심계항진·불면 가능", detail: "둘 다 각성 작용이 있어 가슴 두근거림·불면이 나타날 수 있습니다.", action: "카페인 섭취를 줄이세요." },
  { pair: ["chlorpheniramine", "diazepam"], severity: "moderate", summary: "과진정·졸음", detail: "항히스타민제와 신경안정제가 겹치면 졸음·진정이 심해집니다.", action: "운전·기계조작을 피하세요." },
];

// ── 4) 조회 헬퍼 ────────────────────────────────────────────────────
function getIngredient(id) {
  return INGREDIENTS.find((x) => x.id === id) || null;
}
function ingredientName(id) {
  const g = getIngredient(id);
  return g ? g.name : id;
}
function getProduct(id) {
  return PRODUCTS.find((p) => p.id === id) || null;
}

// 두 성분 id로 상호작용을 찾는다 (순서 무관). 없으면 null.
function findInteraction(idA, idB) {
  return (
    INTERACTIONS.find(
      (it) =>
        (it.pair[0] === idA && it.pair[1] === idB) ||
        (it.pair[0] === idB && it.pair[1] === idA)
    ) || null
  );
}

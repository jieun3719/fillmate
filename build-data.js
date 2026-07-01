// build-data.js
// 식약처 DUR "병용금기" 오픈API를 호출해 우리 앱의 data.js 형식으로 변환합니다.
//
// ── 사용법 ─────────────────────────────────────────────────
//   1) 공공데이터포털(data.go.kr)에서 "의약품안전사용서비스(DUR)품목정보" 활용신청 → 인증키 발급
//   2) 발급받은 "일반 인증키(Decoding)" 를 환경변수 SERVICE_KEY 로 넣고 실행
//
//   Windows PowerShell:
//      $env:SERVICE_KEY="여기에_디코딩_인증키"; node build-data.js
//   Git Bash / macOS / Linux:
//      SERVICE_KEY="여기에_디코딩_인증키" node build-data.js
//
//   선택 옵션(환경변수):
//      MAX_INTERACTIONS=300   # 가져올 상호작용 최대 건수 (기본 300, 0이면 무제한)
//      FILTER="아세트아미노펜,와파린,이부프로펜"  # 이 성분이 포함된 쌍만 (쉼표로 구분, 비우면 전체)
//      OUT=data.js            # 출력 파일 (기본 data.js, 기존 파일은 data.backup.js로 백업)
//
//   ⚠️ Node 18 이상 필요(내장 fetch 사용). 이 PC는 Node 24라 그대로 됩니다.

const fs = require("fs");

const SERVICE_KEY = process.env.SERVICE_KEY;
const MAX_INTERACTIONS = Number(process.env.MAX_INTERACTIONS ?? 300);
const MAX_PAGES = Number(process.env.MAX_PAGES ?? 500); // 조기 종료 안전 한도
const FILTER = (process.env.FILTER || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const OUT = process.env.OUT || "data.js";
const BASE_FILE = process.env.BASE || "data.manual.js"; // 병합 기준(원본 수동 데이터)

// 기준 파일(const INGREDIENTS/PRODUCTS/INTERACTIONS 선언)을 읽어 배열로 추출
function loadBase(file) {
  if (!fs.existsSync(file)) {
    console.warn(`⚠️ 기준 파일 ${file} 이 없어 빈 base로 시작합니다.`);
    return { INGREDIENTS: [], PRODUCTS: [], INTERACTIONS: [] };
  }
  const text = fs.readFileSync(file, "utf8");
  const fn = new Function(
    text + "\n;return { INGREDIENTS, PRODUCTS, INTERACTIONS };"
  );
  return fn();
}

const BASE =
  "http://apis.data.go.kr/1471000/DURPrdlstInfoService03/getUsjntTabooInfoList03";
const NUM_ROWS = 500; // API 최대값(500)에 맞춤
const SAMPLE_PAGES = Number(process.env.SAMPLE_PAGES ?? 200); // 데이터 전체에서 표본으로 볼 페이지 수

if (!SERVICE_KEY) {
  console.error(
    "❌ SERVICE_KEY 환경변수가 없습니다.\n" +
      '   PowerShell:  $env:SERVICE_KEY="발급키"; node build-data.js\n' +
      '   Git Bash:    SERVICE_KEY="발급키" node build-data.js'
  );
  process.exit(1);
}

// 응답 필드명이 환경마다 조금 다를 수 있어 여러 후보를 시도하는 헬퍼
function pick(obj, ...keys) {
  for (const k of keys) {
    if (obj[k] !== undefined && obj[k] !== null && obj[k] !== "") return obj[k];
  }
  return "";
}

// data.go.kr JSON 응답은 { response: { header, body } } 또는 { header, body } 형태가 섞여 있음
function getBody(json) {
  const root = json.response || json;
  return root.body || root;
}
function getItems(body) {
  let items = body.items;
  if (!items) return [];
  if (Array.isArray(items)) return items.map((x) => x.item || x);
  if (items.item) return Array.isArray(items.item) ? items.item : [items.item];
  return [];
}

async function fetchPage(pageNo) {
  const url =
    `${BASE}?serviceKey=${encodeURIComponent(SERVICE_KEY)}` +
    `&pageNo=${pageNo}&numOfRows=${NUM_ROWS}&type=json`;
  const res = await fetch(url);
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch (e) {
    throw new Error(
      "JSON 파싱 실패 — 응답 앞부분:\n" + text.slice(0, 300)
    );
  }
  return json;
}

function sanitizeId(code, fallback) {
  const c = String(code || "").replace(/[^a-zA-Z0-9]/g, "");
  return c || "ing_" + fallback;
}

(async () => {
  console.log("DUR 병용금기 데이터를 가져옵니다...");

  // 1페이지로 총 건수 확인 + 필드 샘플 출력
  const first = await fetchPage(1);
  const body0 = getBody(first);
  const total = Number(pick(body0, "totalCount") || 0);
  const sample = getItems(body0)[0];

  if (!sample) {
    console.error(
      "❌ 데이터를 못 받았습니다. 인증키/승인상태를 확인하세요. 응답:\n" +
        JSON.stringify(first).slice(0, 400)
    );
    process.exit(1);
  }

  console.log(`총 ${total}건. 응답 필드 샘플:`);
  console.log(Object.keys(sample).join(", "));
  console.log("샘플 1건:", JSON.stringify(sample, null, 2).slice(0, 600));

  // 2) 우리 형식으로 변환 — 페이지를 받으면서 바로 처리하고,
  //    목표 상호작용 건수에 도달하면 즉시 중단합니다. (전체 80만행을 다 받지 않음)
  const ingredients = new Map(); // id -> {id,name,category}
  const productAliases = new Map(); // ingredientId -> Set(상품명)
  const interactions = new Map(); // pairKey -> {pair,severity,summary,detail,action}

  function addIngredient(code, name, category) {
    if (!name) return null;
    const id = sanitizeId(code, name);
    if (!ingredients.has(id))
      ingredients.set(id, {
        id,
        name,
        category: category || "기타",
      });
    return id;
  }

  function processRow(r) {
    const nameA = pick(r, "INGR_KOR_NAME", "INGR_NAME");
    const nameB = pick(r, "MIXTURE_INGR_KOR_NAME", "MIXTURE_INGR_NAME");
    const codeA = pick(r, "INGR_CODE");
    const codeB = pick(r, "MIXTURE_INGR_CODE");
    const itemA = pick(r, "ITEM_NAME");
    const itemB = pick(r, "MIXTURE_ITEM_NAME");
    const reason = pick(r, "PROHBT_CONTENT", "REMARK");

    const classA = pick(r, "CLASS_NAME");
    const classB = pick(r, "MIXTURE_CLASS_NAME");
    const idA = addIngredient(codeA, nameA, classA);
    const idB = addIngredient(codeB, nameB, classB);
    if (!idA || !idB || idA === idB) return;

    // 필터: 지정 성분이 있으면 둘 중 하나라도 포함될 때만
    if (
      FILTER.length &&
      !FILTER.some((f) => nameA.includes(f) || nameB.includes(f))
    )
      return;

    // 상품명을 별칭으로 모음
    if (itemA) {
      if (!productAliases.has(idA)) productAliases.set(idA, new Set());
      productAliases.get(idA).add(itemA);
    }
    if (itemB) {
      if (!productAliases.has(idB)) productAliases.set(idB, new Set());
      productAliases.get(idB).add(itemB);
    }

    const key = [idA, idB].sort().join("__");
    if (!interactions.has(key)) {
      interactions.set(key, {
        pair: [idA, idB],
        severity: "high",
        summary: "병용금기 (함께 복용 금지)",
        detail: reason || "식약처 DUR에 병용금기로 등록된 조합입니다.",
        action: "함께 복용하지 말고 반드시 의사·약사와 상담하세요.",
      });
    }
  }

  const enough = () =>
    MAX_INTERACTIONS > 0 && interactions.size >= MAX_INTERACTIONS;

  // DUR 데이터는 같은 성분의 제품이 수천 개씩 연속돼 있어, 앞에서부터 순서대로 받으면
  // 성분 쌍이 매우 느리게 쌓입니다. 그래서 전체 페이지에 걸쳐 "띄엄띄엄(stride)" 표본을 뽑아
  // 다양한 성분을 빠르게 확보합니다.
  const totalPages = Math.ceil(total / NUM_ROWS);
  const stride = Math.max(1, Math.floor(totalPages / SAMPLE_PAGES));
  getItems(getBody(first)).forEach(processRow);
  let lastPage = 1;
  let fetched = 1;
  for (let p = 1 + stride; p <= totalPages && !enough(); p += stride) {
    const json = await fetchPage(p);
    getItems(getBody(json)).forEach(processRow);
    lastPage = p;
    fetched++;
    if (fetched % 10 === 0)
      console.log(
        `  ${fetched}페이지 표본 수집(전체 ${totalPages}p 중 ${p}p)... 상호작용 ${interactions.size}건`
      );
    if (fetched >= MAX_PAGES) {
      console.log(`  안전 한도(${MAX_PAGES}회) 도달로 중단합니다.`);
      break;
    }
  }
  console.log(
    `${lastPage}페이지까지 처리. 상호작용 ${interactions.size}건 확보 (DUR 전체 ${total}행 중 일부).`
  );

  // 상호작용 건수 제한
  let interList = [...interactions.values()];
  if (MAX_INTERACTIONS > 0 && interList.length > MAX_INTERACTIONS) {
    console.log(
      `상호작용 ${interList.length}건 중 ${MAX_INTERACTIONS}건으로 제한합니다. (MAX_INTERACTIONS 로 조절)`
    );
    interList = interList.slice(0, MAX_INTERACTIONS);
  }

  // 3) 원본(수동) 데이터와 병합 — 원본 유지, DUR 추가, 겹치면 하나로
  const base = loadBase(BASE_FILE);
  console.log(
    `기준(원본) 데이터: 성분 ${base.INGREDIENTS.length} / 제품 ${base.PRODUCTS.length} / 상호작용 ${base.INTERACTIONS.length}`
  );

  const pairKey = (a, b) => [a, b].sort().join("__");

  // 성분: 이름으로 표준 id를 정하고, DUR id → 표준 id 매핑 생성
  const nameToId = new Map();
  base.INGREDIENTS.forEach((g) => nameToId.set(g.name, g.id));

  const durToCanon = new Map();
  const mergedIng = [...base.INGREDIENTS];
  ingredients.forEach((g) => {
    if (nameToId.has(g.name)) {
      durToCanon.set(g.id, nameToId.get(g.name)); // 겹침 → 원본 id로 통일
    } else {
      durToCanon.set(g.id, g.id);
      nameToId.set(g.name, g.id);
      mergedIng.push(g); // 원본에 없던 새 성분 추가
    }
  });

  // 상호작용: 원본 먼저, DUR 추가(표준 id로 변환). 겹치는 쌍은 원본 유지.
  const mergedInter = [...base.INTERACTIONS];
  const seenPairs = new Set(
    base.INTERACTIONS.map((it) => pairKey(it.pair[0], it.pair[1]))
  );
  interList.forEach((it) => {
    const a = durToCanon.get(it.pair[0]) || it.pair[0];
    const b = durToCanon.get(it.pair[1]) || it.pair[1];
    if (a === b) return;
    const k = pairKey(a, b);
    if (seenPairs.has(k)) return; // 겹치는 상호작용은 원본(등급 있는) 유지
    seenPairs.add(k);
    mergedInter.push({ ...it, pair: [a, b] });
  });

  // 제품: 원본 먼저. DUR 성분은 이름이 겹치면 상품명(별칭)만 원본에 합치고,
  //       새 성분이면 성분 1개짜리 제품으로 추가.
  // 원본(대표) 제품은 featured 표시 → 화면 기본 목록에 이것만 보여줌
  const mergedProd = base.PRODUCTS.map((p) => ({ ...p, featured: true }));
  const nameToProd = new Map();
  mergedProd.forEach((p) => nameToProd.set(p.name, p));
  ingredients.forEach((g) => {
    const canon = durToCanon.get(g.id);
    const durAliases = [...(productAliases.get(g.id) || [])];
    const existing = nameToProd.get(g.name);
    if (existing) {
      existing.aliases = [
        ...new Set([...(existing.aliases || []), ...durAliases]),
      ].slice(0, 8);
    } else {
      const p = {
        id: "p_" + canon,
        name: g.name,
        ingredients: [canon],
        aliases: durAliases.slice(0, 6),
      };
      nameToProd.set(g.name, p);
      mergedProd.push(p);
    }
  });

  // 정리: 상호작용에 쓰이거나 원본에 있던 성분만 유지 (제한으로 잘린 고아 성분 제거)
  const usedIng = new Set(base.INGREDIENTS.map((g) => g.id));
  mergedInter.forEach((it) => it.pair.forEach((id) => usedIng.add(id)));
  const ingList = mergedIng.filter((g) => usedIng.has(g.id));
  const ingIdSet = new Set(ingList.map((g) => g.id));
  const prodList = mergedProd.filter((p) =>
    p.ingredients.every((id) => ingIdSet.has(id))
  );
  const interList2 = mergedInter;

  // 4) data.js 파일 생성
  const header =
    "// data.js — 원본 수동 데이터 + 식약처 DUR 병용금기 데이터 (병합 자동 생성)\n" +
    "// ⚠️ build-data.js 로 생성됨. 원본은 data.manual.js 에서 관리하세요.\n" +
    "// 출처: 식품의약품안전처 의약품안전사용서비스(DUR) 병용금기 정보 (공공데이터포털)\n\n";

  const body =
    "const INGREDIENTS = " + JSON.stringify(ingList, null, 2) + ";\n\n" +
    "const PRODUCTS = " + JSON.stringify(prodList, null, 2) + ";\n\n" +
    "const INTERACTIONS = " + JSON.stringify(interList2, null, 2) + ";\n\n";

  const helpers = `function getIngredient(id) { return INGREDIENTS.find((x) => x.id === id) || null; }
function ingredientName(id) { const g = getIngredient(id); return g ? g.name : id; }
function getProduct(id) { return PRODUCTS.find((p) => p.id === id) || null; }
function findInteraction(idA, idB) {
  return (
    INTERACTIONS.find(
      (it) =>
        (it.pair[0] === idA && it.pair[1] === idB) ||
        (it.pair[0] === idB && it.pair[1] === idA)
    ) || null
  );
}
`;

  // 기존 data.js 백업
  if (fs.existsSync(OUT)) {
    fs.copyFileSync(OUT, "data.backup.js");
    console.log(`기존 ${OUT} → data.backup.js 로 백업했습니다.`);
  }
  fs.writeFileSync(OUT, header + body + helpers);

  const addedInter = interList2.length - base.INTERACTIONS.length;
  console.log(
    `\n✅ 완료! (병합) 성분 ${ingList.length} / 제품 ${prodList.length} / 상호작용 ${interList2.length} 건을 ${OUT} 에 저장했습니다.`
  );
  console.log(
    `   원본 ${base.INTERACTIONS.length}건 유지 + DUR ${addedInter}건 추가.`
  );
  console.log("브라우저에서 index.html 을 새로고침해 확인하세요.");
})().catch((e) => {
  console.error("❌ 오류:", e.message);
  process.exit(1);
});

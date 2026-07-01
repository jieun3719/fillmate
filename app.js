// app.js — 제품 선택 + 검색 + 복합성분 대응 상호작용/중복 검사

const drugListEl = document.getElementById("drug-list");
const resultsEl = document.getElementById("results");
const summaryEl = document.getElementById("summary");
const chipsEl = document.getElementById("chips");
const countEl = document.getElementById("selected-count");
const checkBtn = document.getElementById("check-btn");
const resetBtn = document.getElementById("reset-btn");
const searchInput = document.getElementById("search-input");
const searchClear = document.getElementById("search-clear");
const searchBox = searchInput.closest(".search-box");
const noMatchEl = document.getElementById("no-match");
const listHintEl = document.getElementById("list-hint");

const SEVERITY_LABEL = { high: "위험", moderate: "주의", low: "참고" };
const SEVERITY_ORDER = { high: 0, moderate: 1, low: 2 };

// 선택 상태는 검색 필터와 무관하게 유지되도록 Set으로 관리 (제품 id 저장)
const selected = new Set();

// ── 검색 매칭 ───────────────────────────────────────────────
// 제품을 이름·상품명별칭·포함성분(이름/분류)으로 검색
function productIngredientNames(p) {
  return p.ingredients.map((id) => ingredientName(id));
}
function matchesQuery(p, q) {
  if (!q) return true;
  if (p.name.toLowerCase().includes(q)) return true;
  if ((p.aliases || []).some((a) => a.toLowerCase().includes(q))) return true;
  return p.ingredients.some((id) => {
    const g = getIngredient(id);
    return g && (g.name.toLowerCase().includes(q) || g.category.toLowerCase().includes(q));
  });
}
// 상품명(별칭)으로 검색된 경우 그 별칭을 반환 (없으면 null)
function matchedAlias(p, q) {
  if (!q || p.name.toLowerCase().includes(q)) return null;
  return (p.aliases || []).find((a) => a.toLowerCase().includes(q)) || null;
}

// ── 제품 목록 렌더 ──────────────────────────────────────────
function renderProductList(query = "") {
  const q = query.trim().toLowerCase();
  // 검색어가 없으면 대표 약물(featured)만 표시. 검색하면 전체에서 찾음.
  const filtered = q
    ? PRODUCTS.filter((p) => matchesQuery(p, q))
    : PRODUCTS.filter((p) => p.featured);

  drugListEl.innerHTML = "";
  filtered.forEach((product) => {
    const alias = matchedAlias(product, q);
    const isCombo = product.ingredients.length > 1;
    const sub = alias
      ? `<span class="d-alias">${alias} → ${product.name}</span>`
      : "";
    const ingLine = isCombo
      ? `<span class="d-cat">성분: ${productIngredientNames(product).join(", ")}</span>`
      : `<span class="d-cat">${getIngredient(product.ingredients[0])?.category || ""}</span>`;

    const label = document.createElement("label");
    label.className = "drug-item" + (selected.has(product.id) ? " checked" : "");
    label.innerHTML = `
      <input type="checkbox" value="${product.id}" ${selected.has(product.id) ? "checked" : ""} />
      <span>
        <span class="d-name">${product.name}${isCombo ? ' <span class="combo-tag">복합</span>' : ""}</span>
        ${sub}
        ${ingLine}
      </span>
    `;
    const input = label.querySelector("input");
    input.addEventListener("change", () => {
      if (input.checked) selected.add(product.id);
      else selected.delete(product.id);
      label.classList.toggle("checked", input.checked);
      afterSelectionChange();
    });
    drugListEl.appendChild(label);
  });

  // 대표 목록 안내: 검색어가 없을 때만 "더 검색해보라" 힌트 표시
  if (listHintEl) {
    if (!q && filtered.length > 0) {
      listHintEl.hidden = false;
      listHintEl.textContent = `대표 약물 ${filtered.length}종을 표시 중이에요. 다른 약은 위 검색창에서 이름으로 찾을 수 있어요.`;
    } else {
      listHintEl.hidden = true;
    }
  }

  noMatchEl.hidden = filtered.length > 0;
  if (filtered.length === 0) {
    const typed = query.trim();
    noMatchEl.innerHTML = typed
      ? `'<b>${typed}</b>' 은(는) 목록에 없어요. 다른 이름(성분명·상품명)으로 검색해 보세요.`
      : "검색 결과가 없습니다.";
  }
}

// ── 선택 칩 렌더 ────────────────────────────────────────────
function renderChips() {
  const ids = Array.from(selected);
  if (ids.length === 0) {
    chipsEl.innerHTML = '<span class="chips-empty">선택한 약이 없습니다.</span>';
    return;
  }
  chipsEl.innerHTML = ids
    .map((id) => {
      const p = getProduct(id);
      return `<span class="chip">${p ? p.name : id}<button type="button" class="chip-x" data-id="${id}" aria-label="제거">✕</button></span>`;
    })
    .join("");
  chipsEl.querySelectorAll(".chip-x").forEach((btn) => {
    btn.addEventListener("click", () => {
      selected.delete(btn.dataset.id);
      // 목록의 체크 상태도 동기화
      const box = drugListEl.querySelector(`input[value="${btn.dataset.id}"]`);
      if (box) {
        box.checked = false;
        box.closest(".drug-item").classList.remove("checked");
      }
      afterSelectionChange();
    });
  });
}

function updateCount() {
  countEl.textContent = `선택: ${selected.size}개`;
}

// 한 번이라도 "확인"을 누르면 이후 선택 변경 시 결과를 자동 갱신
let hasChecked = false;

function afterSelectionChange() {
  updateCount();
  renderChips();
  if (hasChecked) runCheck({ manual: false });
}

// 버튼 클릭 핸들러: 검사를 시작하고 이후 자동 갱신을 켠다
function checkInteractions() {
  hasChecked = true;
  runCheck({ manual: true });
}

// ── 핵심 검사 ───────────────────────────────────────────────
function runCheck({ manual }) {
  const ids = Array.from(selected);
  summaryEl.innerHTML = "";

  if (ids.length < 1) {
    // 자동 갱신 중 선택이 비면 안내문으로, 버튼을 직접 눌렀다면 오류로 표시
    resultsEl.innerHTML = manual
      ? '<p class="error-msg">약을 선택해주세요.</p>'
      : '<p class="placeholder">약을 선택하고 <b>상호작용 확인</b>을 눌러주세요.</p>';
    return;
  }

  const products = ids.map(getProduct).filter(Boolean);

  // 성분 -> 이 성분을 포함한 (선택된) 제품명 목록
  const ingToProducts = {};
  products.forEach((p) => {
    p.ingredients.forEach((ing) => {
      (ingToProducts[ing] = ingToProducts[ing] || []).push(p.name);
    });
  });
  const presentIngredients = Object.keys(ingToProducts);

  const findings = [];

  // (1) 동일 성분 중복 (서로 다른 2개 이상 제품에 같은 성분)
  presentIngredients.forEach((ing) => {
    const fromProducts = [...new Set(ingToProducts[ing])];
    if (fromProducts.length >= 2) {
      findings.push({
        kind: "duplicate",
        severity: "high",
        title: `동일 성분 중복: ${ingredientName(ing)}`,
        summary: "과다복용 위험",
        detail: `'${fromProducts.join("', '")}'에 모두 <b>${ingredientName(ing)}</b> 성분이 들어 있어, 함께 복용하면 같은 성분을 중복 섭취하게 됩니다.`,
        action: "같은 성분이 겹치지 않도록 한 가지만 복용하세요.",
      });
    }
  });

  // (2) 서로 다른 성분 간 상호작용 (서로 다른 제품에서 비롯된 경우만)
  for (let i = 0; i < presentIngredients.length; i++) {
    for (let j = i + 1; j < presentIngredients.length; j++) {
      const a = presentIngredients[i];
      const b = presentIngredients[j];
      const it = findInteraction(a, b);
      if (!it) continue;

      const aProducts = [...new Set(ingToProducts[a])];
      const bProducts = [...new Set(ingToProducts[b])];
      // 두 성분이 서로 다른 제품에서 와야 함 (한 복합제 내부 조합은 제외)
      const crossProduct = aProducts.some((pa) => bProducts.some((pb) => pa !== pb));
      if (!crossProduct) continue;

      findings.push({
        kind: "interaction",
        severity: it.severity,
        title: `${ingredientName(a)} ✕ ${ingredientName(b)}`,
        sourceA: `${ingredientName(a)} (${aProducts.join(", ")})`,
        sourceB: `${ingredientName(b)} (${bProducts.join(", ")})`,
        summary: it.summary,
        detail: it.detail,
        action: it.action,
      });
    }
  }

  // 결과 출력
  if (findings.length === 0) {
    summaryEl.innerHTML = '<div class="summary-ok">✅ 위험 0 · 주의 0</div>';
    resultsEl.innerHTML =
      '<div class="result-ok">선택한 약들 사이에 등록된 상호작용·중복이 없습니다.<br>' +
      '<span style="font-weight:400;font-size:0.85rem;">(데모 데이터 기준이며, 상호작용이 전혀 없다는 의미는 아닙니다.)</span></div>';
    return;
  }

  findings.sort((x, y) => SEVERITY_ORDER[x.severity] - SEVERITY_ORDER[y.severity]);

  // 요약 배너
  const counts = { high: 0, moderate: 0, low: 0 };
  findings.forEach((f) => counts[f.severity]++);
  summaryEl.innerHTML = `
    <div class="summary-banner">
      <span class="sum-item high">위험 ${counts.high}</span>
      <span class="sum-item moderate">주의 ${counts.moderate}</span>
      <span class="sum-item low">참고 ${counts.low}</span>
      <span class="sum-total">총 ${findings.length}건</span>
    </div>`;

  resultsEl.innerHTML = findings
    .map((f) => {
      const sev = f.severity;
      const src =
        f.kind === "interaction"
          ? `<p class="source">${f.sourceA} &nbsp;✕&nbsp; ${f.sourceB}</p>`
          : "";
      return `
      <div class="result-pair ${sev}">
        <div class="pair-title">
          ${f.kind === "duplicate" ? "🔁 " : ""}${f.title}
          <span class="badge ${sev}">${SEVERITY_LABEL[sev]}</span>
        </div>
        ${src}
        <p class="summary">${f.summary}</p>
        <p class="detail">${f.detail}</p>
        ${f.action ? `<p class="action">👉 ${f.action}</p>` : ""}
      </div>`;
    })
    .join("");
}

// ── 초기화 ──────────────────────────────────────────────────
function reset() {
  selected.clear();
  hasChecked = false;
  searchInput.value = "";
  searchBox.classList.remove("has-text");
  renderProductList();
  afterSelectionChange();
  summaryEl.innerHTML = "";
  resultsEl.innerHTML =
    '<p class="placeholder">약을 선택하고 <b>상호작용 확인</b>을 눌러주세요.</p>';
}

// ── 검색 이벤트 ─────────────────────────────────────────────
searchInput.addEventListener("input", () => {
  searchBox.classList.toggle("has-text", searchInput.value.length > 0);
  renderProductList(searchInput.value);
});
searchClear.addEventListener("click", () => {
  searchInput.value = "";
  searchBox.classList.remove("has-text");
  renderProductList();
  searchInput.focus();
});
// 엔터: 현재 검색 결과의 첫 번째 약을 바로 선택하고 검색창 비우기
searchInput.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  e.preventDefault();
  const q = searchInput.value.trim().toLowerCase();
  if (!q) return;
  const first = PRODUCTS.find((p) => matchesQuery(p, q));
  if (!first) return;
  selected.add(first.id);
  searchInput.value = "";
  searchBox.classList.remove("has-text");
  renderProductList();
  afterSelectionChange();
  searchInput.focus();
});

// ── 초기 실행 ───────────────────────────────────────────────
checkBtn.addEventListener("click", checkInteractions);
resetBtn.addEventListener("click", reset);
renderProductList();
afterSelectionChange();

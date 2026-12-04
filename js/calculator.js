// ============================================================
// Calculadora pública de atraso — Wonuskiz Cegs
// ============================================================

const els = {
  cegInput: document.getElementById("cegInput"),
  resetBtn: document.getElementById("resetBtn"),
  rowsContainer: document.getElementById("rows"),
  addRowBtn: document.getElementById("addRow"),
  totalBox: document.getElementById("totalBox"),
  totalLabel: document.getElementById("totalLabel"),
  grandTotal: document.getElementById("grandTotal"),
  lostNote: document.getElementById("lostNote"),
  noteText: document.getElementById("noteText"),
  formPagamento: document.getElementById("formPagamento"),
  planilhaCegs: document.getElementById("planilhaCegs"),
  regras: document.getElementById("regras"),
};

let TAXA_DIA = null;
let PRAZO_MAX = null;

let rows = [];
let nextId = 1;

function fmtBRL(n) {
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function diasAtraso(prazoStr) {
  if (!prazoStr) return null;
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const prazo = new Date(prazoStr + "T00:00:00");
  return Math.round((hoje - prazo) / 86400000);
}

function setupLinks() {
  els.formPagamento.href = CONFIG.FORM_PAGAMENTO_URL;
  els.planilhaCegs.href = CONFIG.PLANILHA_CEGS_URL;
  els.regras.href = CONFIG.REGRAS_URL;
}

function setNoteText() {
  els.noteText.textContent =
    `taxa de atraso: ${fmtBRL(TAXA_DIA)} por dia, por item. passado o prazo de ${PRAZO_MAX} dias de atraso, o item é perdido e será repassado sem direito a reembolso.`;
}

function fieldBlock(label, inputHtml, help) {
  let out = `<div class="field-block"><label>${label}</label>${inputHtml}`;
  if (help) out += `<div class="help-text">${help}</div>`;
  out += `</div>`;
  return out;
}

function newRow() {
  return { id: nextId++, set: "", valor: "", prazo: "", qtd: "" };
}

function buildRow(row, index) {
  const wrap = document.createElement("div");
  wrap.className = "set-card";
  wrap.dataset.rowId = row.id;

  let html = `<div class="lost-banner" style="display:none;"></div>`;
  html += `<div class="set-card-head">`;
  html += `<span class="set-label">set ${index + 1}</span>`;
  html += `<button type="button" class="set-remove-btn" aria-label="remover set">${rows.length > 1 ? '<i class="ti ti-x" aria-hidden="true"></i>' : ""}</button>`;
  html += `</div>`;
  html += fieldBlock("nome do set (opcional)", `<input class="f-set" value="${row.set}" placeholder="ex: aladin pob" />`);
  html += fieldBlock("valor cobrado por item (R$)", `<input class="f-valor" value="${row.valor}" placeholder="1,50" inputmode="decimal" />`, "frete e/ou taxa, igual ao valor informado na planilha");
  html += fieldBlock("data do prazo de pagamento", `<input type="date" class="f-prazo" value="${row.prazo}" />`);
  html += fieldBlock("quantidade de itens atrasados", `<input class="f-qtd" value="${row.qtd}" placeholder="0" inputmode="numeric" />`);
  html += `<div class="rowStatus"></div>`;

  wrap.innerHTML = html;

  wrap.querySelectorAll("input").forEach((el) => {
    el.addEventListener("input", () => {
      row.set = wrap.querySelector(".f-set").value;
      row.valor = wrap.querySelector(".f-valor").value;
      row.prazo = wrap.querySelector(".f-prazo").value;
      row.qtd = wrap.querySelector(".f-qtd").value;
      updateDerived();
    });
  });
  wrap.querySelector(".set-remove-btn").addEventListener("click", () => {
    rows = rows.filter((r) => r.id !== row.id);
    wrap.remove();
    relabelRows();
    updateDerived();
  });

  return wrap;
}

function relabelRows() {
  const wraps = document.querySelectorAll("#rows > div");
  wraps.forEach((wrap, i) => {
    wrap.querySelector(".set-label").textContent = `set ${i + 1}`;
    wrap.querySelector(".set-remove-btn").innerHTML = rows.length > 1 ? '<i class="ti ti-x" aria-hidden="true"></i>' : "";
  });
}

function updateDerived() {
  let grandTotal = 0;
  let anyFilled = false;
  let anyLost = false;

  document.querySelectorAll("#rows > div").forEach((wrap) => {
    const id = parseInt(wrap.dataset.rowId, 10);
    const row = rows.find((r) => r.id === id);
    const valor = parseFloat((row.valor || "").replace(",", ".")) || 0;
    const qtd = parseInt(row.qtd, 10) || 0;
    const dias = diasAtraso(row.prazo);
    const filled = row.prazo && qtd > 0;
    const statusEl = wrap.querySelector(".rowStatus");
    const bannerEl = wrap.querySelector(".lost-banner");
    let html = "";
    bannerEl.style.display = "none";
    wrap.classList.remove("is-late", "is-lost");

    if (filled) {
      anyFilled = true;
      const divider = `<div class="set-divider">`;

      if (dias <= 0) {
        const subtotal = valor * qtd;
        grandTotal += subtotal;
        html = divider;
        html += `<div class="set-status-row"><span class="set-row-label">status</span><span class="status-ok"><i class="ti ti-check" aria-hidden="true"></i> ainda dentro do prazo</span></div>`;
        html += `<div class="set-subtotal-row"><span class="set-row-label">subtotal do set</span><span class="set-subtotal-value">${fmtBRL(subtotal)}</span></div>`;
        html += `</div>`;
      } else if (dias > PRAZO_MAX) {
        anyLost = true;
        wrap.classList.add("is-lost");
        bannerEl.style.display = "block";
        bannerEl.innerHTML = `<div class="lost-banner-title"><i class="ti ti-alert-triangle" aria-hidden="true"></i> item perdido — prazo expirado</div><div class="lost-banner-text">${dias} dias de atraso (acima de ${PRAZO_MAX} dias). de acordo com as regras da comunidade, o item será repassado sem direito a reembolso.</div>`;
        html = divider;
        html += `<div class="set-status-row" style="padding-bottom:8px; margin-bottom:0;"><span class="set-row-label">status</span><span class="status-lost">item perdido — prazo expirado</span></div>`;
        html += `</div>`;
      } else {
        wrap.classList.add("is-late");
        const taxaAtraso = TAXA_DIA * dias * qtd;
        const subtotal = valor * qtd + taxaAtraso;
        grandTotal += subtotal;
        html = divider;
        html += `<div class="set-status-row"><span class="set-row-label">status</span><span class="status-late"><i class="ti ti-clock" aria-hidden="true"></i> ${dias} dias de atraso</span></div>`;
        html += `<div class="set-subtotal-row"><span class="set-row-label">subtotal do set</span><span class="set-subtotal-value">${fmtBRL(subtotal)}</span></div>`;
        html += `</div>`;
      }
    }
    statusEl.innerHTML = html;
  });

  els.lostNote.style.display = anyLost ? "block" : "none";

  if (anyFilled) {
    els.totalBox.classList.add("filled");
    els.grandTotal.textContent = fmtBRL(grandTotal);
  } else {
    els.totalBox.classList.remove("filled");
    els.grandTotal.textContent = "preencha os campos acima";
  }
}

function addRow() {
  const row = newRow();
  rows.push(row);
  els.rowsContainer.appendChild(buildRow(row, rows.length - 1));
  updateDerived();
}

function resetAll() {
  els.cegInput.value = "";
  rows = [];
  nextId = 1;
  els.rowsContainer.innerHTML = "";
  addRow();
}

async function init() {
  const atrasoConfig = await fetchAtrasoConfig();
  TAXA_DIA = atrasoConfig.taxaDiaItem;
  PRAZO_MAX = atrasoConfig.prazoMaximo;

  setupLinks();
  setNoteText();
  addRow();

  els.addRowBtn.addEventListener("click", addRow);
  els.resetBtn.addEventListener("click", resetAll);
}

init();

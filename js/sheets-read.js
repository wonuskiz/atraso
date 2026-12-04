// ============================================================
// Leitura pública (sem login) da taxa de atraso configurada pela GOM.
// Usa a exportação CSV da aba "Config_Atraso" da planilha.
// Isso só funciona se a planilha estiver com o acesso "Qualquer
// pessoa com o link pode ver" (mesmo nível já usado hoje).
//
// Aba "Config_Atraso" (uma linha por chave):
// chave | valor
// taxa_dia_item | 0.25
// prazo_maximo_dias | 20
// ============================================================

function parseCsvLine(line) {
  const result = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      inQuotes = !inQuotes;
    } else if (c === "," && !inQuotes) {
      result.push(cur.trim());
      cur = "";
    } else {
      cur += c;
    }
  }
  result.push(cur.trim());
  return result;
}

function csvUrlFor(sheetName) {
  return `https://docs.google.com/spreadsheets/d/${CONFIG.SPREADSHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}`;
}

async function fetchCsvLines(sheetName) {
  const res = await fetch(csvUrlFor(sheetName));
  if (!res.ok) throw new Error(`Falha ao buscar ${sheetName}`);
  const text = await res.text();
  if (text.trim().startsWith("<")) throw new Error(`Aba ${sheetName} não encontrada ainda`);
  return text.trim().split("\n").filter(Boolean);
}

/** Busca a config de atraso (taxa por dia/item + prazo máximo).
 * Cai nos padrões se a aba não existir ou estiver incompleta. */
async function fetchAtrasoConfig() {
  const defaults = {
    taxaDiaItem: CONFIG.DEFAULT_TAXA_DIA_ITEM,
    prazoMaximo: CONFIG.DEFAULT_PRAZO_MAXIMO,
  };
  try {
    const lines = await fetchCsvLines(CONFIG.CONFIG_ATRASO_SHEET);
    const result = { ...defaults };
    for (const line of lines) {
      const [chave, valor] = parseCsvLine(line);
      const key = (chave || "").trim().toLowerCase();
      const parsed = parseFloat((valor || "").replace(",", "."));
      if (isNaN(parsed)) continue;
      if (key === "taxa_dia_item") result.taxaDiaItem = parsed;
      if (key === "prazo_maximo_dias") result.prazoMaximo = parsed;
    }
    return result;
  } catch (err) {
    console.warn("[calculadora-atraso] Usando valores padrão:", err.message);
    return defaults;
  }
}

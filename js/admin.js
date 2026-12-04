// ============================================================
// Painel Admin — Calculadora de atraso — Wonuskiz Cegs
// Login Google (OAuth 2.0) + leitura/gravação da taxa de atraso
// e do prazo máximo, via Sheets API.
// ============================================================

const SCOPES = "https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/userinfo.email";

const adminEls = {
  loginState: document.getElementById("loginState"),
  deniedState: document.getElementById("deniedState"),
  adminState: document.getElementById("adminState"),
  btnLogin: document.getElementById("btnLogin"),
  btnLogout: document.getElementById("btnLogout"),
  btnLogoutDenied: document.getElementById("btnLogoutDenied"),
  btnSave: document.getElementById("btnSave"),
  welcomeMsg: document.getElementById("welcomeMsg"),
  saveMsg: document.getElementById("saveMsg"),
  taxaInput: document.getElementById("taxaInput"),
  prazoInput: document.getElementById("prazoInput"),
  taxaAtual: document.getElementById("taxaAtual"),
  prazoAtual: document.getElementById("prazoAtual"),
  headerSub: document.getElementById("headerSub"),
};

let accessToken = null;
let tokenClient = null;

function fmtBRL(n) {
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function showState(state) {
  adminEls.loginState.style.display = state === "login" ? "block" : "none";
  adminEls.deniedState.style.display = state === "denied" ? "block" : "none";
  adminEls.adminState.style.display = state === "admin" ? "block" : "none";
  adminEls.headerSub.textContent =
    state === "admin"
      ? "gerencie os valores da calculadora de atraso"
      : "faça login para gerenciar a calculadora de atraso";
}

async function getUserEmail(token) {
  const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Não foi possível confirmar o e-mail.");
  const data = await res.json();
  return data.email;
}

// ------------------------------------------------------------
// Carregamento inicial
// ------------------------------------------------------------

async function loadCurrentConfig() {
  const cfg = await fetchAtrasoConfig();
  adminEls.taxaInput.value = cfg.taxaDiaItem;
  adminEls.prazoInput.value = cfg.prazoMaximo;
  adminEls.taxaAtual.textContent = `valor atual em uso: ${fmtBRL(cfg.taxaDiaItem)}`;
  adminEls.prazoAtual.textContent = `valor atual em uso: ${cfg.prazoMaximo} dias`;
}

// ------------------------------------------------------------
// Login / Auth
// ------------------------------------------------------------

async function handleTokenResponse(tokenResponse) {
  if (tokenResponse.error) {
    console.error(tokenResponse);
    return;
  }
  accessToken = tokenResponse.access_token;

  try {
    const email = await getUserEmail(accessToken);
    const authorized = CONFIG.ADMIN_EMAILS.map((e) => e.toLowerCase()).includes(email.toLowerCase());

    if (!authorized) {
      showState("denied");
      return;
    }

    adminEls.welcomeMsg.textContent = `logada como ${email}`;
    showState("admin");
    await loadCurrentConfig();
  } catch (err) {
    alert("Erro ao entrar: " + err.message);
    showState("login");
  }
}

function initGoogle() {
  tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: CONFIG.GOOGLE_CLIENT_ID,
    scope: SCOPES,
    callback: handleTokenResponse,
  });
}

function login() {
  tokenClient.requestAccessToken({ prompt: "select_account" });
}

function logout() {
  if (accessToken) {
    google.accounts.oauth2.revoke(accessToken, () => {});
  }
  accessToken = null;
  showState("login");
}

// ------------------------------------------------------------
// Gravação
// ------------------------------------------------------------

async function ensureSheetExists(sheetName) {
  const metaRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${CONFIG.SPREADSHEET_ID}?fields=sheets.properties.title`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  const meta = await metaRes.json();
  const exists = (meta.sheets || []).some((s) => s.properties.title === sheetName);
  if (exists) return;

  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${CONFIG.SPREADSHEET_ID}:batchUpdate`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      requests: [{ addSheet: { properties: { title: sheetName } } }],
    }),
  });
}

async function writeValues(sheetName, range, values) {
  await ensureSheetExists(sheetName);
  const fullRange = `${sheetName}!${range}`;
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${CONFIG.SPREADSHEET_ID}/values/${encodeURIComponent(fullRange)}?valueInputOption=USER_ENTERED`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ range: fullRange, majorDimension: "ROWS", values }),
    }
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Falha ao salvar em ${sheetName}.`);
  }
}

async function saveAll() {
  adminEls.btnSave.disabled = true;
  adminEls.saveMsg.textContent = "salvando...";
  adminEls.saveMsg.className = "save-msg";

  try {
    const taxa = parseFloat((adminEls.taxaInput.value || "0").replace(",", ".")) || 0;
    const prazo = parseInt(adminEls.prazoInput.value, 10) || 0;

    const values = [
      ["chave", "valor"],
      ["taxa_dia_item", taxa],
      ["prazo_maximo_dias", prazo],
    ];
    await writeValues(CONFIG.CONFIG_ATRASO_SHEET, "A1:B3", values);

    adminEls.taxaAtual.textContent = `valor atual em uso: ${fmtBRL(taxa)}`;
    adminEls.prazoAtual.textContent = `valor atual em uso: ${prazo} dias`;

    adminEls.saveMsg.textContent = "✅ alterações salvas com sucesso!";
    adminEls.saveMsg.className = "save-msg ok";
  } catch (err) {
    adminEls.saveMsg.textContent = "❌ " + err.message;
    adminEls.saveMsg.className = "save-msg err";
  } finally {
    adminEls.btnSave.disabled = false;
  }
}

window.addEventListener("load", () => {
  initGoogle();
  showState("login");
});

adminEls.btnLogin.addEventListener("click", login);
adminEls.btnLogout.addEventListener("click", logout);
adminEls.btnLogoutDenied.addEventListener("click", logout);
adminEls.btnSave.addEventListener("click", saveAll);

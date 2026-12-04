// ============================================================
// CONFIGURAÇÕES DO PROJETO — Wonuskiz Calculadora de Atraso
// ============================================================
// Edite os valores abaixo conforme necessário.

const CONFIG = {
  // ID da planilha "Calculadora de cotação" (mesma da GOM) —
  // reaproveitada aqui, só com uma aba nova de configuração.
  SPREADSHEET_ID: "1Kq-UuOS_FmSR4AM7QObPlWZlIkLaSNJ9DHpH68Zcm9o",

  // Nome da aba de configuração (nova, não mexe nas abas originais da planilha).
  CONFIG_ATRASO_SHEET: "Config_Atraso",

  // Client ID do Google OAuth (mesmo usado nos outros painéis admin).
  GOOGLE_CLIENT_ID: "342854763708-1ht7gkhjjm61s28uhba1cecub35qkak4.apps.googleusercontent.com",

  // E-mail(s) do Google autorizados a acessar o painel admin.
  ADMIN_EMAILS: [
    "lorranysousa7@gmail.com",
    "luudyta@gmail.com"
  ],

  // Links da calculadora.
  FORM_PAGAMENTO_URL: "https://forms.gle/JzrSCoLBZfjvAJTh6",
  PLANILHA_CEGS_URL: "https://docs.google.com/spreadsheets/d/1fPvf_kyzIf4Yq9ps-tcpxI6rrAG6qvbY3LIGYlNGHa0/edit?usp=drivesdk",
  REGRAS_URL: "https://wonuskizs.carrd.co/",

  // ------------------------------------------------------------
  // Valores padrão (usados até a GOM salvar algo diferente pelo
  // painel admin).
  // ------------------------------------------------------------
  DEFAULT_TAXA_DIA_ITEM: 0.25, // R$ por dia, por item
  DEFAULT_PRAZO_MAXIMO: 20,    // dias
};

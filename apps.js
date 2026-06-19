// ===============================
// CONFIG (ajuste aqui se quiser)
// ===============================
// Alíquotas estimadas (em fração): 6% = 0.06
const ALIQUOTAS = {
  // Simples Nacional (muito depende do anexo/faixa; aqui está fixo para simulação)
  simplesNacional: 0.06,

  // Lucro Presumido (aprox. comum para prestação de serviços sem equiparação)
  lucroPresumido: 0.1333,

  // Lucro Presumido com equiparação hospitalar (estimativa comum em planejamentos)
  lucroPresumidoEquip: 0.0593,
};

// ===============================
// Helpers
// ===============================
function onlyDigits(str) {
  return String(str || "").replace(/\D+/g, "");
}

function parseBRL(input) {
  const s = String(input || "").trim();
  if (!s) return NaN;

  const cleaned = s.replace(/[^\d.,-]/g, "");

  if (cleaned.includes(",")) {
    const noThousands = cleaned.replace(/\./g, "");
    const normalized = noThousands.replace(",", ".");
    return Number(normalized);
  }

  return Number(cleaned.replace(/\./g, ""));
}

function formatBRL(value) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 2,
  }).format(value);
}

function show(el) {
  el.hidden = false;
}
function hide(el) {
  el.hidden = true;
}

function setError(el, msg) {
  if (!msg) {
    el.textContent = "";
    el.hidden = true;
    return;
  }
  el.textContent = msg;
  el.hidden = false;
}

function minBy(items, fn) {
  let best = items[0];
  let bestVal = fn(best);
  for (let i = 1; i < items.length; i++) {
    const v = fn(items[i]);
    if (v < bestVal) {
      best = items[i];
      bestVal = v;
    }
  }
  return best;
}

function maxBy(items, fn) {
  let best = items[0];
  let bestVal = fn(best);
  for (let i = 1; i < items.length; i++) {
    const v = fn(items[i]);
    if (v > bestVal) {
      best = items[i];
      bestVal = v;
    }
  }
  return best;
}

// ===============================
// DOM
// ===============================
const cardLead = document.querySelector("#cardLead");
const cardSim = document.querySelector("#cardSimulador");

const formLead = document.querySelector("#formLead");
const leadError = document.querySelector("#leadError");

const formSim = document.querySelector("#formSimulador");
const simError = document.querySelector("#simError");

const resultados = document.querySelector("#resultados");

const nomeEl = document.querySelector("#nome");
const whatsEl = document.querySelector("#whatsapp");
const espEl = document.querySelector("#especialidade");
const cnpjEl = document.querySelector("#cnpj");
const faturamentoEl = document.querySelector("#faturamento");

const btnEditarDados = document.querySelector("#btnEditarDados");
const btnWhatsapp = document.querySelector("#btnWhatsapp");

const snMensalEl = document.querySelector("#snMensal");
const snAnualEl = document.querySelector("#snAnual");
const lpMensalEl = document.querySelector("#lpMensal");
const lpAnualEl = document.querySelector("#lpAnual");
const lpeMensalEl = document.querySelector("#lpeMensal");
const lpeAnualEl = document.querySelector("#lpeAnual");

const pillMelhor = document.querySelector("#pillMelhor");
const pillEconomia = document.querySelector("#pillEconomia");

// Estado em memória
const state = {
  lead: null,
  lastCalc: null,
};

// ===============================
// Etapa 1: Liberar
// ===============================
formLead.addEventListener("submit", (e) => {
  e.preventDefault();
  setError(leadError, "");

  const nome = nomeEl.value.trim();
  const whatsappDigits = onlyDigits(whatsEl.value);
  const especialidade = espEl.value.trim();
  const cnpjDigits = onlyDigits(cnpjEl.value);

  if (!nome || nome.length < 2) {
    return setError(leadError, "Informe um nome válido.");
  }
  if (!especialidade || especialidade.length < 2) {
    return setError(leadError, "Informe sua especialidade.");
  }
  if (!(whatsappDigits.length === 10 || whatsappDigits.length === 11)) {
    return setError(
      leadError,
      "WhatsApp inválido. Use DDD + número (10 ou 11 dígitos). Ex.: 67999999999"
    );
  }
  if (cnpjDigits && cnpjDigits.length !== 14) {
    return setError(leadError, "CNPJ opcional, mas se preencher use 14 dígitos (somente números).");
  }

  state.lead = { nome, whatsappDigits, especialidade, cnpjDigits };

  hide(cardLead);
  show(cardSim);
  faturamentoEl.focus();
});

// Voltar para editar dados
btnEditarDados.addEventListener("click", () => {
  show(cardLead);
  hide(cardSim);
  hide(resultados);
  setError(simError, "");
});

// ===============================
// Etapa 2: Calcular
// ===============================
formSim.addEventListener("submit", (e) => {
  e.preventDefault();
  setError(simError, "");

  if (!state.lead) {
    return setError(simError, "Primeiro libere o simulador preenchendo os dados iniciais.");
  }

  const faturamento = parseBRL(faturamentoEl.value);

  if (!Number.isFinite(faturamento) || faturamento <= 0) {
    return setError(simError, "Informe um faturamento mensal válido (ex.: 50.000,00).");
  }

  const calc = calcularImpostos(faturamento);

  snMensalEl.textContent = formatBRL(calc.simples.mensal);
  snAnualEl.textContent = formatBRL(calc.simples.anual);

  lpMensalEl.textContent = formatBRL(calc.lucroPresumido.mensal);
  lpAnualEl.textContent = formatBRL(calc.lucroPresumido.anual);

  lpeMensalEl.textContent = formatBRL(calc.lucroPresumidoEquip.mensal);
  lpeAnualEl.textContent = formatBRL(calc.lucroPresumidoEquip.anual);

  pillMelhor.textContent = `Melhor opção: ${calc.melhor.nome}`;
  pillEconomia.textContent = `Economia potencial: ${formatBRL(calc.economia.anual)} / ano`;

  state.lastCalc = { faturamento, calc };

  show(resultados);
});

// ===============================
// WhatsApp CTA
// ===============================
btnWhatsapp.addEventListener("click", () => {
  if (!state.lead || !state.lastCalc) return;

  const { nome, especialidade, cnpjDigits } = state.lead;
  const { faturamento, calc } = state.lastCalc;

  const linhas = [
    `Olá! Sou ${nome}.`,
    `Especialidade: ${especialidade}.`,
    cnpjDigits ? `CNPJ: ${cnpjDigits}.` : null,
    `Faturamento mensal: ${formatBRL(faturamento)}.`,
    ``,
    `Simulação de impostos:`,
    `- Simples Nacional: ${formatBRL(calc.simples.mensal)}/mês | ${formatBRL(calc.simples.anual)}/ano`,
    `- Lucro Presumido: ${formatBRL(calc.lucroPresumido.mensal)}/mês | ${formatBRL(calc.lucroPresumido.anual)}/ano`,
    `- LP c/ Equiparação: ${formatBRL(calc.lucroPresumidoEquip.mensal)}/mês | ${formatBRL(calc.lucroPresumidoEquip.anual)}/ano`,
    ``,
    `Melhor opção: ${calc.melhor.nome}.`,
    `Economia potencial: ${formatBRL(calc.economia.anual)}/ano.`,
    ``,
    `Pode me ajudar a entender qual regime faz mais sentido no meu caso?`,
  ].filter(Boolean);

  const msg = encodeURIComponent(linhas.join("\n"));

  // ✅ SEU NÚMERO JÁ INSERIDO AQUI
  const SEU_NUMERO_COMERCIAL = "5567992879052";

  const url = `https://wa.me/${SEU_NUMERO_COMERCIAL}?text=${msg}`;

  window.open(url, "_blank", "noopener,noreferrer");
});

// ===============================
// Cálculo
// ===============================
function calcularImpostos(faturamentoMensal) {
  const regimes = [
    {
      key: "simples",
      nome: "Simples Nacional",
      aliquota: ALIQUOTAS.simplesNacional,
    },
    {
      key: "lucroPresumido",
      nome: "Lucro Presumido",
      aliquota: ALIQUOTAS.lucroPresumido,
    },
    {
      key: "lucroPresumidoEquip",
      nome: "Lucro Presumido com Equiparação",
      aliquota: ALIQUOTAS.lucroPresumidoEquip,
    },
  ];

  const valores = regimes.map((r) => {
    const mensal = faturamentoMensal * r.aliquota;
    const anual = mensal * 12;
    return { ...r, mensal, anual };
  });

  const melhor = minBy(valores, (x) => x.anual);
  const pior = maxBy(valores, (x) => x.anual);

  const economiaAnual = Math.max(0, pior.anual - melhor.anual);

  const byKey = Object.fromEntries(valores.map((v) => [v.key, v]));

  return {
    simples: byKey.simples,
    lucroPresumido: byKey.lucroPresumido,
    lucroPresumidoEquip: byKey.lucroPresumidoEquip,
    melhor,
    pior,
    economia: { anual: economiaAnual },
  };
}

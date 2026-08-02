/**
 * Verificação dos geradores de questão.
 *
 * Gera um volume grande de questões de todos os temas e níveis e checa
 * invariantes que, se quebrados, produziriam uma questão sem gabarito válido
 * ou com alternativa duplicada. Rode com: npm run verificar
 */
import { GERADORES, gerarPratica, gerarQuestao, gerarSimulado } from "../src/lib/questoes";
import { CONFIG_SIMULADO, TEMAS } from "../src/lib/questoes/temas";
import type { Dificuldade, Questao, TemaId } from "../src/lib/questoes/tipos";

const NIVEIS: Dificuldade[] = ["facil", "medio", "dificil"];
const POR_COMBINACAO = 400;

let erros = 0;
const amostras: Record<string, Questao> = {};
const subtemas = new Map<string, number>();

function falha(msg: string, q: Questao) {
  erros++;
  if (erros <= 20) {
    console.error(`\n[X] ${msg}`);
    console.error(`   tema=${q.tema} subtema=${q.subtema} nivel=${q.nivel}`);
    console.error(`   enunciado: ${q.enunciado}`);
    console.error(`   suporte: ${JSON.stringify(q.suporte)}`);
    console.error(`   alternativas: ${JSON.stringify(q.alternativas)}`);
    console.error(`   correta: ${q.correta}`);
  }
}

function chaveAlternativa(a: { texto?: string; visual?: unknown }): string {
  return a.texto !== undefined ? `t:${a.texto}` : `v:${JSON.stringify(a.visual)}`;
}

function chaveQuestao(q: Questao): string {
  return `${q.enunciado}|${(q.suporte ?? []).join("|")}|${JSON.stringify(q.visual ?? null)}`;
}

const ALFABETO = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const posicaoDaLetra = (l: string) => ALFABETO.indexOf(l) + 1;

/**
 * Séries de letras são o caso onde um erro passa despercebido: se a progressao
 * ultrapassa a posicao 26, a letra "da a volta" e a questao fica sem resposta
 * correta. Aqui a serie e reconstruida a partir do enunciado e conferida contra
 * a alternativa marcada como gabarito.
 */
function validarSerieDeLetras(q: Questao) {
  if (!q.subtema.startsWith("Letras")) return;

  const bruto = (q.suporte ?? []).join(" ");
  const letras = bruto
    .split(",")
    .map((p) => p.trim())
    .filter((p) => /^[A-Z]$/.test(p));

  if (letras.length < 5) {
    falha("serie de letras ilegivel no enunciado", q);
    return;
  }

  const posicoes = letras.map(posicaoDaLetra);
  if (posicoes.some((p) => p < 1 || p > 26)) {
    falha("serie de letras fora do alfabeto", q);
    return;
  }

  const gabarito = q.alternativas.find((a) => a.id === q.correta)?.texto ?? "";
  if (!/^[A-Z]$/.test(gabarito)) {
    falha("gabarito da serie de letras nao e uma letra unica", q);
    return;
  }
  const posGabarito = posicaoDaLetra(gabarito);

  let esperado: number;
  if (q.subtema === "Letras intercaladas") {
    // Posicoes impares formam uma PA; a resposta continua essa serie.
    const impares = posicoes.filter((_, i) => i % 2 === 0);
    const r = impares[1] - impares[0];
    if (!impares.every((p, i) => i === 0 || p - impares[i - 1] === r)) {
      falha("serie intercalada de letras sem razao constante", q);
      return;
    }
    esperado = impares[impares.length - 1] + r;
  } else if (q.subtema === "Letras com salto crescente") {
    const saltos = posicoes.slice(1).map((p, i) => p - posicoes[i]);
    const consistente = saltos.every((s, i) => s === saltos[0] + i);
    if (!consistente) {
      falha("saltos crescentes inconsistentes", q);
      return;
    }
    esperado = posicoes[posicoes.length - 1] + saltos[saltos.length - 1] + 1;
  } else {
    const r = posicoes[1] - posicoes[0];
    if (posicoes.some((p, i) => i > 0 && p - posicoes[i - 1] !== r)) {
      falha("serie de letras em PA sem razao constante", q);
      return;
    }
    esperado = posicoes[posicoes.length - 1] + r;
  }

  if (esperado > 26 || esperado < 1) {
    falha(`serie de letras exige a posicao ${esperado}, fora de A-Z`, q);
    return;
  }
  if (esperado !== posGabarito) {
    falha(`gabarito ${gabarito} (${posGabarito}) nao continua a serie (esperado ${esperado})`, q);
  }
  for (const a of q.alternativas) {
    if (a.texto && !/^[A-Z]$/.test(a.texto)) {
      falha("alternativa de serie de letras nao e uma letra unica", q);
    }
  }
}

function validar(q: Questao) {
  validarSerieDeLetras(q);
  const chave = `${q.tema}/${q.subtema}`;
  subtemas.set(chave, (subtemas.get(chave) ?? 0) + 1);
  if (!amostras[chave]) amostras[chave] = q;

  if (q.alternativas.length < 4 || q.alternativas.length > 5) {
    falha(`numero de alternativas invalido (${q.alternativas.length})`, q);
  }
  if (!q.alternativas.some((a) => a.id === q.correta)) {
    falha("id da alternativa correta nao existe entre as alternativas", q);
  }
  const chaves = q.alternativas.map(chaveAlternativa);
  if (new Set(chaves).size !== chaves.length) {
    falha("alternativas duplicadas", q);
  }
  for (const a of q.alternativas) {
    if (a.texto === undefined && a.visual === undefined) {
      falha("alternativa sem texto nem visual", q);
    }
    if (a.texto !== undefined && !a.texto.trim()) {
      falha("alternativa com texto vazio", q);
    }
  }
  const textoCompleto = `${q.enunciado} ${(q.suporte ?? []).join(" ")} ${q.explicacao} ${q.alternativas
    .map((a) => a.texto ?? "")
    .join(" ")}`;
  for (const proibido of ["undefined", "NaN", "Infinity", "[object Object]", "null"]) {
    if (textoCompleto.includes(proibido)) {
      falha(`texto contem "${proibido}"`, q);
    }
  }
  if (!q.explicacao || q.explicacao.length < 20) falha("explicacao ausente ou curta demais", q);
  if (!q.enunciado || q.enunciado.length < 10) falha("enunciado ausente ou curto demais", q);
  if (!(q.tempoEsperadoSegundos > 5)) falha("tempo esperado invalido", q);
}

console.log("Gerando questoes...\n");
let total = 0;
for (const tema of Object.keys(GERADORES) as TemaId[]) {
  for (const nivel of NIVEIS) {
    for (let i = 0; i < POR_COMBINACAO; i++) {
      const q = gerarQuestao(tema, nivel, `verif:${tema}:${nivel}:${i}`);
      validar(q);
      total++;
    }
  }
}

// Simulados completos e praticas: valida distribuicao e ausencia de repeticao.
for (let i = 0; i < 40; i++) {
  for (const nivel of NIVEIS) {
    const sim = gerarSimulado(nivel, `sim:${i}`);
    if (sim.length !== CONFIG_SIMULADO.questoes) {
      console.error(`[X] simulado ${nivel} #${i} gerou ${sim.length} questoes`);
      erros++;
    }
    const contagem = new Map<TemaId, number>();
    for (const q of sim) {
      validar(q);
      total++;
      contagem.set(q.tema, (contagem.get(q.tema) ?? 0) + 1);
    }
    for (const tema of TEMAS) {
      if (contagem.get(tema.id) !== tema.questoesNoSimulado) {
        console.error(
          `[X] simulado ${nivel} #${i}: tema ${tema.id} com ${contagem.get(tema.id)} questoes (esperado ${tema.questoesNoSimulado})`,
        );
        erros++;
      }
    }
    const chavesSim = sim.map(chaveQuestao);
    if (new Set(chavesSim).size !== chavesSim.length) {
      console.error(`[X] simulado ${nivel} #${i} tem questoes repetidas`);
      erros++;
    }
  }
}

for (let i = 0; i < 30; i++) {
  for (const tema of TEMAS) {
    const pratica = gerarPratica(tema.id, `prat:${i}`);
    if (pratica.length !== 10) {
      console.error(`[X] pratica ${tema.id} #${i} gerou ${pratica.length} questoes`);
      erros++;
    }
    for (const q of pratica) {
      validar(q);
      total++;
    }
    const chavesPrat = pratica.map(chaveQuestao);
    if (new Set(chavesPrat).size !== chavesPrat.length) {
      console.error(`[X] pratica ${tema.id} #${i} tem questoes repetidas`);
      erros++;
    }
  }
}

console.log(`\nSubtemas cobertos (${subtemas.size}):`);
for (const [chave, qtd] of [...subtemas.entries()].sort()) {
  console.log(`  ${chave.padEnd(58)} ${qtd}`);
}

console.log(`\nQuestoes geradas: ${total}`);
if (erros > 0) {
  console.error(`\nFALHOU: ${erros} problema(s) encontrado(s).`);
  process.exit(1);
}
console.log("\nOK: todos os invariantes passaram.");

if (process.argv.includes("--amostras")) {
  console.log("\n--- Amostra de uma questao por subtema ---");
  for (const [chave, q] of [...Object.entries(amostras)].sort()) {
    console.log(`\n### ${chave} (${q.nivel})`);
    console.log(q.enunciado);
    if (q.suporte) console.log(q.suporte.join("\n"));
    for (const a of q.alternativas) {
      console.log(`  ${a.id === q.correta ? ">" : " "} ${a.id}) ${a.texto ?? JSON.stringify(a.visual)}`);
    }
    console.log(`  -> ${q.explicacao}`);
  }
}

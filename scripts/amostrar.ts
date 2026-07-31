/** Imprime amostras de questões de um tema/nível para conferência manual. */
import { gerarQuestao } from "../src/lib/questoes";
import type { Dificuldade, TemaId } from "../src/lib/questoes/tipos";

const tema = (process.argv[2] ?? "sequencias") as TemaId;
const nivel = (process.argv[3] ?? "medio") as Dificuldade;
const quantidade = Number(process.argv[4] ?? 8);

for (let i = 0; i < quantidade; i++) {
  const q = gerarQuestao(tema, nivel, `amostra:${tema}:${nivel}:${Date.now()}:${i}`);
  console.log(`\n[${i + 1}] ${q.subtema} (${q.nivel})`);
  console.log(q.enunciado);
  if (q.suporte) console.log(q.suporte.map((s) => `    ${s}`).join("\n"));
  if (q.visual) console.log(`    VISUAL: ${JSON.stringify(q.visual)}`);
  for (const a of q.alternativas) {
    console.log(`  ${a.id === q.correta ? ">" : " "} ${a.id}) ${a.texto ?? JSON.stringify(a.visual)}`);
  }
  console.log(`  -> ${q.explicacao}`);
}

/**
 * Gera os ícones PNG do PWA sem depender de biblioteca de imagem.
 *
 * O desenho é o mesmo do favicon SVG: folha de papel pautada com margem
 * vermelha e um check verde de correção. Tudo em retângulos e linhas, o que
 * permite escrever o PNG na mão (zlib + chunks) e manter o repositório leve.
 *
 * Rode com: npm run icones
 */
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DESTINO = resolve(RAIZ, "public/icones");

const COR = {
  tinta: [28, 43, 74, 255],
  papel: [237, 230, 211, 255],
  caneta: [42, 77, 143, 255],
  vermelho: [178, 58, 46, 255],
  verde: [63, 125, 79, 255],
};

function criarTela(tamanho) {
  const dados = new Uint8Array(tamanho * tamanho * 4);
  return {
    tamanho,
    dados,
    pixel(x, y, cor, alpha = 1) {
      if (x < 0 || y < 0 || x >= tamanho || y >= tamanho) return;
      const i = (y * tamanho + x) * 4;
      const a = alpha * (cor[3] / 255);
      dados[i] = Math.round(dados[i] * (1 - a) + cor[0] * a);
      dados[i + 1] = Math.round(dados[i + 1] * (1 - a) + cor[1] * a);
      dados[i + 2] = Math.round(dados[i + 2] * (1 - a) + cor[2] * a);
      dados[i + 3] = Math.max(dados[i + 3], Math.round(255 * a));
    },
    retangulo(x0, y0, w, h, cor, raio = 0) {
      for (let y = Math.floor(y0); y < y0 + h; y++) {
        for (let x = Math.floor(x0); x < x0 + w; x++) {
          if (raio > 0) {
            const dx = Math.min(x - x0, x0 + w - 1 - x);
            const dy = Math.min(y - y0, y0 + h - 1 - y);
            if (dx < raio && dy < raio) {
              const d = Math.hypot(raio - dx, raio - dy);
              if (d > raio) continue;
            }
          }
          this.pixel(x, y, cor);
        }
      }
    },
    linha(x1, y1, x2, y2, cor, espessura) {
      const passos = Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 2);
      for (let i = 0; i <= passos; i++) {
        const t = i / passos;
        const cx = x1 + (x2 - x1) * t;
        const cy = y1 + (y2 - y1) * t;
        const r = espessura / 2;
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            if (dx * dx + dy * dy <= r * r) {
              this.pixel(Math.round(cx + dx), Math.round(cy + dy), cor);
            }
          }
        }
      }
    },
  };
}

function crc32(buf) {
  let c;
  const tabela = [];
  for (let n = 0; n < 256; n++) {
    c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    tabela[n] = c >>> 0;
  }
  let crc = 0xffffffff;
  for (const b of buf) crc = tabela[(crc ^ b) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(tipo, dados) {
  const comprimento = Buffer.alloc(4);
  comprimento.writeUInt32BE(dados.length, 0);
  const corpo = Buffer.concat([Buffer.from(tipo, "ascii"), dados]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(corpo), 0);
  return Buffer.concat([comprimento, corpo, crc]);
}

function paraPng(tela) {
  const { tamanho, dados } = tela;
  const linhas = Buffer.alloc((tamanho * 4 + 1) * tamanho);
  for (let y = 0; y < tamanho; y++) {
    linhas[y * (tamanho * 4 + 1)] = 0;
    Buffer.from(dados.buffer, y * tamanho * 4, tamanho * 4).copy(
      linhas,
      y * (tamanho * 4 + 1) + 1,
    );
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(tamanho, 0);
  ihdr.writeUInt32BE(tamanho, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(linhas, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function desenhar(tamanho, { maskable = false } = {}) {
  const tela = criarTela(tamanho);
  const u = tamanho / 100;
  const margem = maskable ? 14 * u : 0;
  const lado = tamanho - margem * 2;

  // Moldura de tinta + folha de papel.
  tela.retangulo(margem, margem, lado, lado, COR.tinta, maskable ? 0 : 16 * u);
  tela.retangulo(margem + 5 * u, margem + 5 * u, lado - 10 * u, lado - 10 * u, COR.papel, 9 * u);

  // Margem vermelha do caderno.
  tela.linha(
    margem + 22 * u,
    margem + 8 * u,
    margem + 22 * u,
    margem + lado - 8 * u,
    COR.vermelho,
    Math.max(2, 1.8 * u),
  );

  // Pauta azul.
  for (let i = 0; i < 4; i++) {
    const y = margem + (26 + i * 13) * u;
    tela.linha(
      margem + 30 * u,
      y,
      margem + lado - 14 * u,
      y,
      COR.caneta,
      Math.max(2, 1.6 * u),
    );
  }

  // Check verde de correção, por cima da pauta.
  const e = Math.max(3, 5.2 * u);
  tela.linha(margem + 30 * u, margem + 55 * u, margem + 44 * u, margem + 70 * u, COR.verde, e);
  tela.linha(margem + 44 * u, margem + 70 * u, margem + 74 * u, margem + 28 * u, COR.verde, e);

  return tela;
}

mkdirSync(DESTINO, { recursive: true });

const alvos = [
  { arquivo: "icone-192.png", tamanho: 192 },
  { arquivo: "icone-512.png", tamanho: 512 },
  { arquivo: "icone-180.png", tamanho: 180 },
  { arquivo: "icone-maskable-512.png", tamanho: 512, maskable: true },
];

for (const alvo of alvos) {
  const png = paraPng(desenhar(alvo.tamanho, { maskable: alvo.maskable }));
  writeFileSync(resolve(DESTINO, alvo.arquivo), png);
  console.log(`gerado public/icones/${alvo.arquivo} (${png.length} bytes)`);
}

// Versão vetorial usada como favicon.
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" rx="16" fill="#1C2B4A"/>
  <rect x="5" y="5" width="90" height="90" rx="9" fill="#EDE6D3"/>
  <line x1="22" y1="8" x2="22" y2="92" stroke="#B23A2E" stroke-width="1.8"/>
  <g stroke="#2A4D8F" stroke-width="1.6">
    <line x1="30" y1="26" x2="86" y2="26"/>
    <line x1="30" y1="39" x2="86" y2="39"/>
    <line x1="30" y1="52" x2="86" y2="52"/>
    <line x1="30" y1="65" x2="86" y2="65"/>
  </g>
  <path d="M30 55 L44 70 L74 28" fill="none" stroke="#3F7D4F" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`;
writeFileSync(resolve(DESTINO, "icone.svg"), svg, "utf8");
console.log("gerado public/icones/icone.svg");

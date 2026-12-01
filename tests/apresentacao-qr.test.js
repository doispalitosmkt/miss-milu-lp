import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const contexto = { window: {}, TextEncoder };
vm.runInNewContext(fs.readFileSync(new URL('../apresentacao/qr.js', import.meta.url), 'utf8'), contexto);
const QR = contexto.window.MissMiluQR;
const URL_EVENTO = 'https://missmilu.com.br/?utm_source=evento1';

// Avalia o polinômio das palavras em α^i: todas as síndromes zeradas = bloco Reed-Solomon válido.
function sindromesZeradas(palavras, grau) {
  const mult = (x, y) => {
    let z = 0;
    for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; }
    return z;
  };
  let alfa = 1;
  for (let i = 0; i < grau; i++) {
    let s = 0;
    for (const p of palavras) s = mult(s, alfa) ^ p;
    if (s !== 0) return false;
    alfa = mult(alfa, 2);
  }
  return true;
}

test('Reed-Solomon confere com o exemplo clássico "HELLO WORLD" 1-M', () => {
  const dados = [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17];
  assert.deepEqual([...QR.interno.restoRS(dados, QR.interno.divisorRS(10))], [196, 35, 39, 119, 235, 215, 231, 226, 93, 23]);
});

test('bits de formato do nível M conferem com a tabela da norma', () => {
  const tabela = ['101010000010010', '101000100100101', '101111001111100', '101101101001011',
    '100010111111001', '100000011001110', '100111110010111', '100101010100000'];
  tabela.forEach((esperado, mascara) => {
    assert.equal(QR.interno.bitsDeFormato(mascara).toString(2).padStart(15, '0'), esperado);
  });
});

test('o QR do evento decodifica de volta para a URL com UTM', () => {
  const qr = QR.codificar(URL_EVENTO);
  const n = qr.tamanho;
  assert.equal(qr.versao, 4);

  // Lê o formato na matriz (cópia ao redor do localizador superior esquerdo).
  const m = qr.modulos;
  let formato = 0;
  const posicoes = [[0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8], [7, 8], [8, 8], [8, 7], [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0]];
  posicoes.forEach(([y, x], i) => { if (m[y][x]) formato |= 1 << i; });
  const mascara = [...Array(8).keys()].find((k) => QR.interno.bitsDeFormato(k) === formato);
  assert.equal(mascara, qr.mascara);

  // Áreas fixas da versão 4 (localizadores, sincronismo, alinhamento, formato).
  const fixo = (x, y) => (x < 9 && y < 9) || (x >= n - 8 && y < 9) || (x < 9 && y >= n - 8) ||
    x === 6 || y === 6 || (Math.abs(x - (n - 7)) <= 2 && Math.abs(y - (n - 7)) <= 2);
  const condicao = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => (x * y) % 2 + (x * y) % 3 === 0,
    (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0][mascara];

  const bits = [];
  for (let col = n - 1, sobe = true; col > 0; col -= 2, sobe = !sobe) {
    if (col === 6) col = 5;
    for (let k = 0; k < n; k++) {
      const y = sobe ? n - 1 - k : k;
      for (const x of [col, col - 1]) if (!fixo(x, y)) bits.push(m[y][x] !== condicao(x, y) ? 1 : 0);
    }
  }
  const palavras = [];
  for (let i = 0; i + 8 <= bits.length && palavras.length < 100; i += 8) palavras.push(parseInt(bits.slice(i, i + 8).join(''), 2));

  // Versão 4-M: 2 blocos de 32 dados + 18 correção, intercalados.
  const blocos = [0, 1].map((b) => [...Array(32).keys()].map((i) => palavras[i * 2 + b])
    .concat([...Array(18).keys()].map((i) => palavras[64 + i * 2 + b])));
  blocos.forEach((bloco) => assert.ok(sindromesZeradas(bloco, 18), 'bloco com síndrome diferente de zero'));

  const dados = blocos[0].slice(0, 32).concat(blocos[1].slice(0, 32));
  const fluxo = dados.map((p) => p.toString(2).padStart(8, '0')).join('');
  assert.equal(fluxo.slice(0, 4), '0100');
  const tamanho = parseInt(fluxo.slice(4, 12), 2);
  const bytes = [...Array(tamanho).keys()].map((i) => parseInt(fluxo.slice(12 + i * 8, 20 + i * 8), 2));
  assert.equal(new TextDecoder().decode(new Uint8Array(bytes)), URL_EVENTO);
});

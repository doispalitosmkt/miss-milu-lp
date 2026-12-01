/* =============================================================
   Gerador de QR Code offline, sem dependências (ISO/IEC 18004).
   Modo byte (UTF-8), correção de erro nível M, versões 1 a 6
   (até ~100 caracteres, suficiente para um link com UTM).
   Uso: MissMiluQR.svg('https://...', { cor: '#1C2E43' })
   ============================================================= */
(function (global) {
  'use strict';

  var VERSAO_MAXIMA = 6;
  // Nível M: palavras de correção por bloco e número de blocos, por versão.
  var EC_POR_BLOCO = [0, 10, 16, 26, 18, 24, 16];
  var BLOCOS = [0, 1, 1, 1, 2, 2, 4];
  var NIVEL_M = 0; // bits de formato do nível M

  function bitsBrutos(versao) {
    var bits = (16 * versao + 128) * versao + 64;
    if (versao >= 2) {
      var alinhamentos = Math.floor(versao / 7) + 2;
      bits -= (25 * alinhamentos - 10) * alinhamentos - 55;
    }
    return bits;
  }

  function capacidadeDados(versao) {
    return Math.floor(bitsBrutos(versao) / 8) - EC_POR_BLOCO[versao] * BLOCOS[versao];
  }

  /* Reed-Solomon sobre GF(256), polinômio 0x11D */
  function multiplicar(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i -= 1) {
      z = (z << 1) ^ ((z >>> 7) * 0x11D);
      z ^= ((y >>> i) & 1) * x;
    }
    return z;
  }

  function divisorRS(grau) {
    var resultado = [];
    for (var i = 0; i < grau - 1; i += 1) resultado.push(0);
    resultado.push(1);
    var raiz = 1;
    for (i = 0; i < grau; i += 1) {
      for (var j = 0; j < resultado.length; j += 1) {
        resultado[j] = multiplicar(resultado[j], raiz);
        if (j + 1 < resultado.length) resultado[j] ^= resultado[j + 1];
      }
      raiz = multiplicar(raiz, 0x02);
    }
    return resultado;
  }

  function restoRS(dados, divisor) {
    var resultado = divisor.map(function () { return 0; });
    dados.forEach(function (byte) {
      var fator = byte ^ resultado.shift();
      resultado.push(0);
      divisor.forEach(function (coeficiente, i) {
        resultado[i] ^= multiplicar(coeficiente, fator);
      });
    });
    return resultado;
  }

  function bitsDeFormato(mascara) {
    var dados = (NIVEL_M << 3) | mascara;
    var resto = dados;
    for (var i = 0; i < 10; i += 1) resto = (resto << 1) ^ ((resto >>> 9) * 0x537);
    return ((dados << 10) | resto) ^ 0x5412;
  }

  function condicaoMascara(mascara, x, y) {
    switch (mascara) {
      case 0: return (x + y) % 2 === 0;
      case 1: return y % 2 === 0;
      case 2: return x % 3 === 0;
      case 3: return (x + y) % 3 === 0;
      case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
      case 5: return (x * y) % 2 + (x * y) % 3 === 0;
      case 6: return ((x * y) % 2 + (x * y) % 3) % 2 === 0;
      default: return ((x + y) % 2 + (x * y) % 3) % 2 === 0;
    }
  }

  /* Penalidade da norma, usada só para escolher a máscara mais legível. */
  function penalidade(m, n) {
    var pontos = 0;
    var x;
    var y;
    var padraoA = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
    var padraoB = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];

    function avaliarLinha(ler) {
      var total = 0;
      var corrida = 1;
      for (var i = 1; i <= n; i += 1) {
        if (i < n && ler(i) === ler(i - 1)) {
          corrida += 1;
        } else {
          if (corrida >= 5) total += corrida - 2;
          corrida = 1;
        }
      }
      for (i = 0; i + 11 <= n; i += 1) {
        var igualA = true;
        var igualB = true;
        for (var k = 0; k < 11; k += 1) {
          var valor = ler(i + k) ? 1 : 0;
          if (valor !== padraoA[k]) igualA = false;
          if (valor !== padraoB[k]) igualB = false;
        }
        if (igualA) total += 40;
        if (igualB) total += 40;
      }
      return total;
    }

    for (y = 0; y < n; y += 1) pontos += avaliarLinha(function (i) { return m[y][i]; });
    for (x = 0; x < n; x += 1) pontos += avaliarLinha(function (i) { return m[i][x]; });

    for (y = 0; y < n - 1; y += 1) {
      for (x = 0; x < n - 1; x += 1) {
        var cor = m[y][x];
        if (cor === m[y][x + 1] && cor === m[y + 1][x] && cor === m[y + 1][x + 1]) pontos += 3;
      }
    }

    var escuros = 0;
    for (y = 0; y < n; y += 1) for (x = 0; x < n; x += 1) if (m[y][x]) escuros += 1;
    var total = n * n;
    pontos += (Math.ceil(Math.abs(escuros * 20 - total * 10) / total) - 1) * 10;
    return pontos;
  }

  function codificar(texto) {
    var bytes = Array.from(new TextEncoder().encode(texto));
    var versao = 1;
    while (versao <= VERSAO_MAXIMA && 12 + bytes.length * 8 > capacidadeDados(versao) * 8) versao += 1;
    if (versao > VERSAO_MAXIMA) throw new Error('Texto longo demais para o QR Code.');

    /* 1. Fluxo de bits: modo byte, tamanho, dados, terminador e preenchimento */
    var capacidadeBits = capacidadeDados(versao) * 8;
    var bits = [];
    function anexar(valor, quantidade) {
      for (var i = quantidade - 1; i >= 0; i -= 1) bits.push((valor >>> i) & 1);
    }
    anexar(0x4, 4);
    anexar(bytes.length, 8);
    bytes.forEach(function (byte) { anexar(byte, 8); });
    anexar(0, Math.min(4, capacidadeBits - bits.length));
    anexar(0, (8 - (bits.length % 8)) % 8);
    for (var preenchimento = 0xEC; bits.length < capacidadeBits; preenchimento ^= 0xEC ^ 0x11) {
      anexar(preenchimento, 8);
    }

    var dados = [];
    for (var i = 0; i < bits.length; i += 8) {
      var byte = 0;
      for (var j = 0; j < 8; j += 1) byte = (byte << 1) | bits[i + j];
      dados.push(byte);
    }

    /* 2. Blocos com correção de erro, intercalados (no nível M, v1-6, os blocos têm o mesmo tamanho) */
    var numeroBlocos = BLOCOS[versao];
    var tamanhoBloco = dados.length / numeroBlocos;
    var divisor = divisorRS(EC_POR_BLOCO[versao]);
    var blocosDados = [];
    var blocosCorrecao = [];
    for (i = 0; i < numeroBlocos; i += 1) {
      var bloco = dados.slice(i * tamanhoBloco, (i + 1) * tamanhoBloco);
      blocosDados.push(bloco);
      blocosCorrecao.push(restoRS(bloco, divisor));
    }
    var palavras = [];
    for (i = 0; i < tamanhoBloco; i += 1) blocosDados.forEach(function (b) { palavras.push(b[i]); });
    for (i = 0; i < EC_POR_BLOCO[versao]; i += 1) blocosCorrecao.forEach(function (b) { palavras.push(b[i]); });

    /* 3. Matriz com os padrões fixos */
    var tamanho = versao * 4 + 17;
    var modulos = [];
    var funcao = [];
    for (i = 0; i < tamanho; i += 1) {
      modulos.push(new Array(tamanho).fill(false));
      funcao.push(new Array(tamanho).fill(false));
    }
    function fixar(x, y, escuro) {
      modulos[y][x] = escuro;
      funcao[y][x] = true;
    }

    for (i = 0; i < tamanho; i += 1) {
      fixar(6, i, i % 2 === 0);
      fixar(i, 6, i % 2 === 0);
    }

    function localizador(cx, cy) {
      for (var dy = -4; dy <= 4; dy += 1) {
        for (var dx = -4; dx <= 4; dx += 1) {
          var x = cx + dx;
          var y = cy + dy;
          var distancia = Math.max(Math.abs(dx), Math.abs(dy));
          if (x >= 0 && x < tamanho && y >= 0 && y < tamanho) fixar(x, y, distancia !== 2 && distancia !== 4);
        }
      }
    }
    localizador(3, 3);
    localizador(tamanho - 4, 3);
    localizador(3, tamanho - 4);

    if (versao >= 2) {
      var centro = tamanho - 7;
      for (var dy = -2; dy <= 2; dy += 1) {
        for (var dx = -2; dx <= 2; dx += 1) {
          fixar(centro + dx, centro + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      }
    }

    function desenharFormato(mascara) {
      var formato = bitsDeFormato(mascara);
      function bit(indice) { return ((formato >>> indice) & 1) !== 0; }
      for (var k = 0; k <= 5; k += 1) fixar(8, k, bit(k));
      fixar(8, 7, bit(6));
      fixar(8, 8, bit(7));
      fixar(7, 8, bit(8));
      for (k = 9; k < 15; k += 1) fixar(14 - k, 8, bit(k));
      for (k = 0; k < 8; k += 1) fixar(tamanho - 1 - k, 8, bit(k));
      for (k = 8; k < 15; k += 1) fixar(8, tamanho - 15 + k, bit(k));
      fixar(8, tamanho - 8, true); // módulo escuro fixo
    }
    desenharFormato(0); // reserva a área antes de posicionar os dados

    /* 4. Dados em zigue-zague, de baixo para cima, pulando a coluna de sincronismo */
    var indiceBit = 0;
    for (var direita = tamanho - 1; direita >= 1; direita -= 2) {
      if (direita === 6) direita = 5;
      for (var vertical = 0; vertical < tamanho; vertical += 1) {
        for (j = 0; j < 2; j += 1) {
          var x = direita - j;
          var subindo = ((direita + 1) & 2) === 0;
          var y = subindo ? tamanho - 1 - vertical : vertical;
          if (!funcao[y][x] && indiceBit < palavras.length * 8) {
            modulos[y][x] = ((palavras[indiceBit >>> 3] >>> (7 - (indiceBit & 7))) & 1) !== 0;
            indiceBit += 1;
          }
        }
      }
    }

    /* 5. Máscara com menor penalidade */
    function aplicarMascara(mascara) {
      for (var yy = 0; yy < tamanho; yy += 1) {
        for (var xx = 0; xx < tamanho; xx += 1) {
          if (!funcao[yy][xx] && condicaoMascara(mascara, xx, yy)) modulos[yy][xx] = !modulos[yy][xx];
        }
      }
    }

    var melhorMascara = 0;
    var menorPenalidade = Infinity;
    for (var mascara = 0; mascara < 8; mascara += 1) {
      aplicarMascara(mascara);
      desenharFormato(mascara);
      var pontos = penalidade(modulos, tamanho);
      if (pontos < menorPenalidade) {
        menorPenalidade = pontos;
        melhorMascara = mascara;
      }
      aplicarMascara(mascara); // desfaz
    }
    aplicarMascara(melhorMascara);
    desenharFormato(melhorMascara);

    return { versao: versao, tamanho: tamanho, mascara: melhorMascara, modulos: modulos };
  }

  function svg(texto, opcoes) {
    opcoes = opcoes || {};
    var qr = codificar(texto);
    var margem = opcoes.margem == null ? 4 : opcoes.margem;
    var lado = qr.tamanho + margem * 2;
    var caminho = '';
    for (var y = 0; y < qr.tamanho; y += 1) {
      for (var x = 0; x < qr.tamanho; x += 1) {
        if (qr.modulos[y][x]) caminho += 'M' + (x + margem) + ' ' + (y + margem) + 'h1v1h-1z';
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + lado + ' ' + lado + '" shape-rendering="crispEdges" aria-hidden="true">' +
      '<rect width="' + lado + '" height="' + lado + '" fill="' + (opcoes.fundo || '#FFFFFF') + '"/>' +
      '<path d="' + caminho + '" fill="' + (opcoes.cor || '#000000') + '"/></svg>';
  }

  global.MissMiluQR = {
    codificar: codificar,
    svg: svg,
    interno: { divisorRS: divisorRS, restoRS: restoRS, bitsDeFormato: bitsDeFormato }
  };
})(typeof window !== 'undefined' ? window : globalThis);

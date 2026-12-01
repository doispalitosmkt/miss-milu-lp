/* =============================================================
   MISS MILÚ — Apresentação offline
   Hero com todas as fotos + vitrine de produtos por segmento.
   Os dados vêm de fotos.js (gerado por scripts/gerar-apresentacao.mjs).
   ============================================================= */
(function () {
  'use strict';

  var HERO_INTERVALO = 2800; // tempo de cada foto no carrossel do hero (ms)
  var QR_URL = 'https://missmilu.com.br/?utm_source=evento1'; // link do QR Code (troque o UTM por evento)

  // QR Code gerado localmente (qr.js), sem internet.
  if (window.MissMiluQR) {
    var qrSvg = window.MissMiluQR.svg(QR_URL, { cor: '#1C2E43' });
    Array.prototype.forEach.call(document.querySelectorAll('[data-qr]'), function (alvo) {
      alvo.innerHTML = qrSvg;
      alvo.setAttribute('title', QR_URL);
    });
  }

  // A apresentação sempre abre no topo (o navegador não restaura a rolagem anterior).
  if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';

  var dados = window.MISS_MILU_FOTOS;
  if (!dados || !Array.isArray(dados.categorias)) {
    window.console && console.error('fotos.js não foi carregado. Rode "npm run apresentacao".');
    return;
  }

  var categorias = dados.categorias.filter(function (categoria) {
    return categoria.fotos && categoria.fotos.length;
  });
  if (!categorias.length) return;

  var totalFotos = categorias.reduce(function (soma, categoria) {
    return soma + categoria.fotos.length;
  }, 0);

  function $(id) { return document.getElementById(id); }
  function nada() {}
  function dois(n) { return n < 10 ? '0' + n : String(n); }
  function tres(n) { return n < 10 ? '00' + n : n < 100 ? '0' + n : String(n); }
  function textoAlt(categoria) { return 'Caixa personalizada Miss Milú: ' + categoria.label; }

  /* Troca suave entre duas <img> empilhadas. Só a chamada mais recente conclui. */
  function criarCrossfade(imagens) {
    var ativa = 0;
    var token = 0;

    return function trocar(src, alt) {
      var meu = ++token;
      var proxima = imagens[1 - ativa];
      proxima.src = src;
      proxima.alt = alt || '';

      var pronto = proxima.decode
        ? proxima.decode()
        : new Promise(function (resolve, reject) { proxima.onload = resolve; proxima.onerror = reject; });

      return pronto.catch(nada).then(function () {
        if (meu !== token) return false;
        if (!proxima.naturalWidth) return false;
        proxima.classList.add('active');
        imagens[ativa].classList.remove('active');
        ativa = 1 - ativa;
        return true;
      });
    };
  }

  function preCarregar(src) {
    var imagem = new Image();
    imagem.decoding = 'async';
    imagem.src = src;
  }

  /* ---------------- HERO: carrossel com todas as fotos ---------------- */
  var hero = $('hero');
  var heroCarrossel = $('hero-carrossel');
  var heroImagens = heroCarrossel.querySelectorAll('img');
  var heroSegmento = $('hero-segmento');
  var heroContador = $('hero-contador');
  var heroTrocar = criarCrossfade(heroImagens);
  var heroOrdem = [];
  var heroPosicao = 0;
  var heroTimer = null;
  var heroSobre = false;
  var heroPausadoManual = false;

  categorias.forEach(function (categoria, c) {
    categoria.fotos.forEach(function (foto, f) {
      heroOrdem.push({ c: c, f: f });
    });
  });

  // Embaralha a ordem a cada abertura, como no site.
  for (var i = heroOrdem.length - 1; i > 0; i -= 1) {
    var j = Math.floor(Math.random() * (i + 1));
    var temp = heroOrdem[i];
    heroOrdem[i] = heroOrdem[j];
    heroOrdem[j] = temp;
  }

  // A foto que já vem no HTML abre a sequência, para não haver troca no carregamento.
  var srcInicial = heroImagens[0].getAttribute('src');
  var indiceInicial = -1;
  heroOrdem.forEach(function (item, indice) {
    if (categorias[item.c].fotos[item.f].src === srcInicial) indiceInicial = indice;
  });
  if (indiceInicial > 0) {
    heroOrdem.unshift(heroOrdem.splice(indiceInicial, 1)[0]);
  }

  function heroItem(posicao) {
    var item = heroOrdem[posicao];
    return { categoria: categorias[item.c], foto: categorias[item.c].fotos[item.f], c: item.c, f: item.f };
  }

  function heroAtualizarLegenda() {
    var atual = heroItem(heroPosicao);
    heroSegmento.textContent = atual.categoria.label;
    heroContador.textContent = tres(heroPosicao + 1) + ' / ' + tres(totalFotos);
  }

  function heroMostrar(posicao) {
    heroPosicao = (posicao + heroOrdem.length) % heroOrdem.length;
    var atual = heroItem(heroPosicao);
    // A legenda só muda quando a foto nova aparece, para as duas ficarem em sincronia.
    heroTrocar(atual.foto.src, textoAlt(atual.categoria)).then(function (trocou) {
      if (trocou) heroAtualizarLegenda();
    });
    preCarregar(heroItem((heroPosicao + 1) % heroOrdem.length).foto.src);
  }

  function heroParar() {
    if (heroTimer) {
      window.clearInterval(heroTimer);
      heroTimer = null;
    }
  }

  function heroIniciar() {
    heroParar();
    var pausado = heroSobre || heroPausadoManual;
    heroCarrossel.classList.toggle('pausado', heroPausadoManual);
    if (!pausado && !document.hidden && heroOrdem.length > 1) {
      heroTimer = window.setInterval(function () {
        heroMostrar(heroPosicao + 1);
      }, HERO_INTERVALO);
    }
  }

  heroCarrossel.addEventListener('mouseenter', function () { heroSobre = true; heroIniciar(); });
  heroCarrossel.addEventListener('mouseleave', function () { heroSobre = false; heroIniciar(); });
  document.addEventListener('visibilitychange', heroIniciar);

  function heroAbrirNoPortfolio() {
    var atual = heroItem(heroPosicao);
    definirModo('vitrine');
    selecionarSegmento(atual.c, atual.f);
    rolarParaVitrine();
  }

  heroCarrossel.addEventListener('click', heroAbrirNoPortfolio);
  heroCarrossel.addEventListener('keydown', function (evento) {
    if (evento.key === 'Enter' || evento.key === ' ') {
      evento.preventDefault();
      heroAbrirNoPortfolio();
    }
  });

  if (indiceInicial === -1) {
    heroMostrar(0);
  } else {
    heroAtualizarLegenda();
    preCarregar(heroItem(1 % heroOrdem.length).foto.src);
  }
  heroIniciar();

  /* ---------------- VITRINE: produtos por segmento ---------------- */
  var segmentosNav = $('segmentos');
  var segmentosLista = $('segmentos-lista');
  var vitrine = $('vitrine');
  var kicker = $('vitrine-kicker');
  var titulo = $('vitrine-titulo');
  var descricao = $('vitrine-descricao');
  var contadorAtual = $('vitrine-atual');
  var contadorTotal = $('vitrine-total');
  var seguinteNome = $('vitrine-seguinte-nome');
  var palco = $('vitrine-palco');
  var palcoTrocar = criarCrossfade(palco.querySelectorAll('img'));
  var palcoEtiqueta = $('palco-etiqueta');
  var miniaturas = $('miniaturas');
  var grade = $('grade');
  var botoesModo = Array.prototype.slice.call(document.querySelectorAll('[data-modo]'));

  var lightbox = $('lightbox');
  var lightboxFoto = $('lightbox-foto');
  var lightboxSegmento = $('lightbox-segmento');
  var lightboxContador = $('lightbox-contador');
  var lightboxFechar = $('lightbox-fechar');

  var estado = { c: -1, f: 0, modo: 'vitrine' };
  var botoesSegmento = [];

  function categoriaAtual() { return categorias[estado.c]; }

  function rolarDentro(container, filho) {
    if (!filho) return;
    var esquerda = filho.offsetLeft - (container.clientWidth - filho.offsetWidth) / 2;
    container.scrollTo({ left: Math.max(0, esquerda), behavior: 'smooth' });
  }

  function renderSegmentos() {
    categorias.forEach(function (categoria, c) {
      var botao = document.createElement('button');
      botao.type = 'button';
      botao.className = 'segmento';
      botao.setAttribute('aria-pressed', 'false');
      botao.setAttribute('aria-label', categoria.label + ': ' + categoria.fotos.length + ' fotos');
      botao.innerHTML =
        '<span class="segmento-num" aria-hidden="true">' + dois(c + 1) + '</span>' +
        '<span></span>' +
        '<span class="segmento-qtd" aria-hidden="true">' + dois(categoria.fotos.length) + '</span>';
      botao.children[1].textContent = categoria.label;
      botao.addEventListener('click', function () {
        selecionarSegmento(c, 0);
        rolarParaVitrine();
      });
      segmentosLista.appendChild(botao);
      botoesSegmento.push(botao);
    });
  }

  function renderMiniaturas(categoria) {
    miniaturas.innerHTML = '';
    categoria.fotos.forEach(function (foto, f) {
      var botao = document.createElement('button');
      botao.type = 'button';
      botao.className = 'miniatura';
      botao.setAttribute('aria-label', 'Mostrar foto ' + (f + 1));
      var imagem = document.createElement('img');
      imagem.src = foto.src;
      imagem.alt = '';
      imagem.loading = 'lazy';
      imagem.decoding = 'async';
      botao.appendChild(imagem);
      botao.addEventListener('click', function () { mostrarFoto(f); });
      miniaturas.appendChild(botao);
    });
  }

  function renderGrade(categoria) {
    grade.innerHTML = '';
    categoria.fotos.forEach(function (foto, f) {
      var botao = document.createElement('button');
      botao.type = 'button';
      botao.className = 'grade-item';
      botao.setAttribute('aria-label', 'Ampliar foto ' + (f + 1) + ' de ' + categoria.label);
      var imagem = document.createElement('img');
      imagem.src = foto.src;
      imagem.alt = textoAlt(categoria);
      imagem.loading = 'lazy';
      imagem.decoding = 'async';
      var numero = document.createElement('span');
      numero.textContent = dois(f + 1);
      botao.appendChild(imagem);
      botao.appendChild(numero);
      botao.addEventListener('click', function () {
        mostrarFoto(f);
        abrirLightbox();
      });
      grade.appendChild(botao);
    });
  }

  function selecionarSegmento(c, f) {
    c = (c + categorias.length) % categorias.length;
    var categoria = categorias[c];

    if (c !== estado.c) {
      estado.c = c;
      kicker.textContent = 'Segmento ' + dois(c + 1) + ' de ' + dois(categorias.length);
      titulo.textContent = categoria.title;
      descricao.textContent = categoria.description;
      contadorTotal.textContent = dois(categoria.fotos.length);
      seguinteNome.textContent = categorias[(c + 1) % categorias.length].label;
      palcoEtiqueta.textContent = categoria.label;

      botoesSegmento.forEach(function (botao, indice) {
        var ativo = indice === c;
        botao.classList.toggle('active', ativo);
        botao.setAttribute('aria-pressed', ativo ? 'true' : 'false');
      });
      rolarDentro(segmentosLista, botoesSegmento[c]);

      renderMiniaturas(categoria);
      renderGrade(categoria);
    }

    mostrarFoto(f);
  }

  function mostrarFoto(f) {
    var categoria = categoriaAtual();
    var total = categoria.fotos.length;
    estado.f = (f + total) % total;
    var foto = categoria.fotos[estado.f];

    contadorAtual.textContent = dois(estado.f + 1);
    palcoTrocar(foto.src, textoAlt(categoria));

    Array.prototype.forEach.call(miniaturas.children, function (mini, indice) {
      var ativa = indice === estado.f;
      mini.classList.toggle('active', ativa);
      mini.setAttribute('aria-current', ativa ? 'true' : 'false');
    });
    rolarDentro(miniaturas, miniaturas.children[estado.f]);

    // Deixa as vizinhas prontas para a troca ser instantânea.
    if (total > 1) {
      preCarregar(categoria.fotos[(estado.f + 1) % total].src);
      preCarregar(categoria.fotos[(estado.f - 1 + total) % total].src);
    }

    if (!lightbox.hidden) atualizarLightbox();
  }

  // Avança foto a foto; no fim de um segmento, segue para o próximo.
  function passo(direcao) {
    var categoria = categoriaAtual();
    var destino = estado.f + direcao;
    if (destino >= categoria.fotos.length) {
      selecionarSegmento(estado.c + 1, 0);
    } else if (destino < 0) {
      var anterior = (estado.c - 1 + categorias.length) % categorias.length;
      selecionarSegmento(anterior, categorias[anterior].fotos.length - 1);
    } else {
      mostrarFoto(destino);
    }
  }

  function definirModo(modo) {
    estado.modo = modo;
    vitrine.classList.toggle('modo-grade', modo === 'grade');
    botoesModo.forEach(function (botao) {
      botao.setAttribute('aria-pressed', botao.getAttribute('data-modo') === modo ? 'true' : 'false');
    });
  }

  function rolarParaVitrine() {
    var topo = vitrine.getBoundingClientRect().top + window.pageYOffset - segmentosNav.offsetHeight;
    if (Math.abs(window.pageYOffset - topo) > 4) {
      window.scrollTo({ top: topo, behavior: 'smooth' });
    }
  }

  function emProdutos() {
    return vitrine.getBoundingClientRect().top < window.innerHeight * 0.6;
  }

  /* ---------------- Lightbox (foto em tela cheia) ---------------- */
  function atualizarLightbox() {
    var categoria = categoriaAtual();
    lightboxFoto.src = categoria.fotos[estado.f].src;
    lightboxFoto.alt = textoAlt(categoria);
    lightboxSegmento.textContent = categoria.label;
    lightboxContador.textContent = dois(estado.f + 1) + ' / ' + dois(categoria.fotos.length);
  }

  function abrirLightbox() {
    atualizarLightbox();
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    lightboxFechar.focus({ preventScroll: true });
  }

  function fecharLightbox() {
    lightbox.hidden = true;
    document.body.style.overflow = '';
  }

  lightboxFechar.addEventListener('click', fecharLightbox);
  $('lightbox-anterior').addEventListener('click', function () { passo(-1); });
  $('lightbox-proxima').addEventListener('click', function () { passo(1); });
  lightbox.addEventListener('click', function (evento) {
    if (evento.target === lightbox || evento.target.classList.contains('lightbox-palco')) fecharLightbox();
  });

  /* ---------------- Controles da vitrine ---------------- */
  $('vitrine-anterior').addEventListener('click', function () { passo(-1); });
  $('vitrine-proxima').addEventListener('click', function () { passo(1); });
  $('palco-anterior').addEventListener('click', function (evento) { evento.stopPropagation(); passo(-1); });
  $('palco-proxima').addEventListener('click', function (evento) { evento.stopPropagation(); passo(1); });
  $('vitrine-ampliar').addEventListener('click', abrirLightbox);
  palco.addEventListener('click', abrirLightbox);
  $('vitrine-seguinte').addEventListener('click', function () {
    selecionarSegmento(estado.c + 1, 0);
    rolarParaVitrine();
  });
  botoesModo.forEach(function (botao) {
    botao.addEventListener('click', function () { definirModo(botao.getAttribute('data-modo')); });
  });

  Array.prototype.forEach.call(document.querySelectorAll('[data-ir-produtos]'), function (link) {
    link.addEventListener('click', function (evento) {
      evento.preventDefault();
      rolarParaVitrine();
    });
  });

  // Arrastar com o dedo no palco e na foto ampliada.
  function ativarArraste(elemento) {
    var inicioX = 0;
    elemento.addEventListener('touchstart', function (evento) {
      inicioX = evento.changedTouches[0].clientX;
    }, { passive: true });
    elemento.addEventListener('touchend', function (evento) {
      var distancia = evento.changedTouches[0].clientX - inicioX;
      if (Math.abs(distancia) >= 45) passo(distancia > 0 ? -1 : 1);
    }, { passive: true });
  }
  ativarArraste(palco);
  ativarArraste(lightbox);

  /* ---------------- Tela cheia ---------------- */
  function alternarTelaCheia() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(nada);
    } else if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(nada);
    }
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-tela-cheia]'), function (botao) {
    botao.addEventListener('click', alternarTelaCheia);
  });
  document.addEventListener('fullscreenchange', function () {
    document.body.classList.toggle('em-tela-cheia', !!document.fullscreenElement);
  });

  /* ---------------- Teclado ---------------- */
  document.addEventListener('keydown', function (evento) {
    if (evento.altKey || evento.ctrlKey || evento.metaKey) return;
    var tecla = evento.key;

    if (tecla === 'f' || tecla === 'F') {
      evento.preventDefault();
      alternarTelaCheia();
      return;
    }

    if (!lightbox.hidden) {
      if (tecla === 'Escape') fecharLightbox();
      else if (tecla === 'ArrowRight') passo(1);
      else if (tecla === 'ArrowLeft') passo(-1);
      else return;
      evento.preventDefault();
      return;
    }

    if (/^[1-9]$/.test(tecla) && Number(tecla) <= categorias.length) {
      evento.preventDefault();
      selecionarSegmento(Number(tecla) - 1, 0);
      rolarParaVitrine();
      return;
    }

    if (tecla === 'g' || tecla === 'G') {
      definirModo(estado.modo === 'grade' ? 'vitrine' : 'grade');
      if (!emProdutos()) rolarParaVitrine();
      return;
    }

    if (tecla === 'p' || tecla === 'P') {
      heroPausadoManual = !heroPausadoManual;
      heroIniciar();
      return;
    }

    if (tecla === 'ArrowRight' || tecla === 'ArrowLeft') {
      var direcao = tecla === 'ArrowRight' ? 1 : -1;
      evento.preventDefault();
      if (!emProdutos()) {
        heroMostrar(heroPosicao + direcao);
        heroIniciar();
      } else if (estado.modo === 'grade') {
        selecionarSegmento(estado.c + direcao, 0);
      } else {
        passo(direcao);
      }
      return;
    }

    if (tecla === 'Enter' && emProdutos() && estado.modo === 'vitrine' &&
        (document.activeElement === document.body || document.activeElement === palco)) {
      evento.preventDefault();
      abrirLightbox();
    }
  });

  /* ---------------- Rolagem: esconde os botões flutuantes fora do hero ---------------- */
  var aguardandoQuadro = false;
  function aoRolar() {
    aguardandoQuadro = false;
    document.body.classList.toggle('fora-do-hero', hero.getBoundingClientRect().bottom < window.innerHeight * 0.5);
  }
  window.addEventListener('scroll', function () {
    if (!aguardandoQuadro) {
      aguardandoQuadro = true;
      window.requestAnimationFrame(aoRolar);
    }
  }, { passive: true });

  renderSegmentos();
  selecionarSegmento(0, 0);
  aoRolar();
})();

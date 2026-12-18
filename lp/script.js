/* =============================================================
   MISS MILÚ — Landing Page
   script.js
   ============================================================= */

/* === PORTFOLIO: catalogo automatico compartilhado === */
var missMiluPortfolio = (function () {
  var categoryMeta = {
    '01-corporativo': {
      label: 'Corporativo',
      title: 'Empresas e Corporativo',
      description: 'Brindes, press kits e gifts para RH, Marketing e Compras que representam a marca com qualidade.'
    },
    '02-arquitetos': {
      label: 'Arquitetos',
      title: 'Arquitetos',
      description: 'Caixas e kits de apresentação que valorizam projetos, materiais e entregas especiais de escritórios de arquitetura.'
    },
    '03-confeitaria': {
      label: 'Confeitaria',
      title: 'Chocolateria e Confeitaria Premium',
      description: 'Caixas que valorizam trufas, bombons e ovos de Páscoa de alta qualidade.'
    },
    '04-cestas-e-cafe': {
      label: 'Cestas e Café',
      title: 'Cestas e Café da Manhã',
      description: 'Caixas tipo maleta para delivery de presentes e cafés da manhã especiais.'
    },
    '05-fotografos': {
      label: 'Fotógrafos',
      title: 'Fotógrafos Profissionais',
      description: 'Box de entrega premium para álbuns, pendrive e material fotográfico de valor.'
    },
    '06-padrinhos': {
      label: 'Padrinhos',
      title: 'Padrinhos',
      description: 'Caixas personalizadas para convites, lembranças e presentes que tornam esse momento ainda mais especial.'
    },
    '07-velas-e-saboaria': {
      label: 'Velas e Saboaria',
      title: 'Saboaria e Velas',
      description: 'Caixas artesanais para velas aromáticas, difusores e cosméticos naturais.'
    },
    '08-casinhas': {
      label: 'Casinhas',
      title: 'Casinhas',
      description: 'Caixas em formato de casinha criadas para apresentar produtos de forma afetiva, original e memorável.'
    },
    '09-datas-sazonais': {
      label: 'Datas Sazonais',
      title: 'Datas Sazonais',
      description: 'Projetos especiais para Páscoa, Natal e outras datas que pedem uma apresentação marcante.'
    }
  };

  var categoryOrder = Object.keys(categoryMeta);
  var fallbackCatalog = window.MISS_MILU_PORTFOLIO_CATALOG;

  function normalizeCatalog(catalog) {
    if (!catalog || typeof catalog !== 'object' || !catalog.categories) {
      throw new Error('Catalogo do portfolio invalido.');
    }

    var normalizedCategories = {};
    var total = 0;

    categoryOrder.forEach(function (categoryId) {
      var images = Array.isArray(catalog.categories[categoryId])
        ? catalog.categories[categoryId]
        : [];

      normalizedCategories[categoryId] = images.filter(function (image) {
        return image && typeof image.src === 'string' && image.src.length > 0;
      });
      total += normalizedCategories[categoryId].length;
    });

    return {
      version: catalog.version || '',
      total: total,
      categories: normalizedCategories,
      errors: Array.isArray(catalog.errors) ? catalog.errors : []
    };
  }

  function loadCatalog() {
    return Promise.resolve().then(function () {
      return normalizeCatalog(fallbackCatalog);
    });
  }

  return {
    meta: categoryMeta,
    order: categoryOrder,
    ready: loadCatalog()
  };
})();

/* === HERO: ate cinco imagens aleatorias do portfolio === */
(function () {
  var carousel = document.querySelector('[data-hero-carousel]');
  if (!carousel) return;

  var fallbackSlide = carousel.querySelector('.hero-carousel-slide');
  var slides = fallbackSlide ? [fallbackSlide] : [];
  var activeIndex = 0;
  var timer = null;
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var heroLimit = 5;

  function randomUnit() {
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      var randomValue = new Uint32Array(1);
      window.crypto.getRandomValues(randomValue);
      return randomValue[0] / 4294967296;
    }
    return Math.random();
  }

  function shuffle(items) {
    var shuffled = items.slice();
    for (var index = shuffled.length - 1; index > 0; index -= 1) {
      var randomIndex = Math.floor(randomUnit() * (index + 1));
      var current = shuffled[index];
      shuffled[index] = shuffled[randomIndex];
      shuffled[randomIndex] = current;
    }
    return shuffled;
  }

  function activateSlide(index) {
    if (!slides.length) return;
    activeIndex = (index + slides.length) % slides.length;

    slides.forEach(function (slide, slideIndex) {
      var active = slideIndex === activeIndex;
      slide.classList.toggle('active', active);
      slide.setAttribute('aria-hidden', active ? 'false' : 'true');
    });
  }

  function showNext() {
    if (slides.length < 2) return;
    activateSlide(activeIndex + 1);
  }

  function stopCarousel() {
    if (timer) {
      window.clearInterval(timer);
      timer = null;
    }
  }

  function startCarousel() {
    stopCarousel();
    if (slides.length > 1 && !reducedMotion.matches && !document.hidden) {
      timer = window.setInterval(showNext, 2000);
    }
  }

  function removeBrokenSlide(image) {
    var failedIndex = slides.indexOf(image);
    if (failedIndex < 0) return;

    image.remove();
    slides.splice(failedIndex, 1);
    activateSlide(Math.min(activeIndex, slides.length - 1));
    startCarousel();
  }

  function createSlide(photo, index) {
    var category = missMiluPortfolio.meta[photo.category];
    var image = document.createElement('img');
    image.className = 'hero-carousel-slide';
    image.src = photo.src;
    image.alt = 'Projeto de ' + (category ? category.label.toLowerCase() : 'caixa personalizada') + ' produzido pela Miss Milú';
    image.width = photo.width || 1200;
    image.height = photo.height || 1500;
    image.loading = index === 0 ? 'eager' : 'lazy';
    image.decoding = 'async';
    image.setAttribute('aria-hidden', index === 0 ? 'false' : 'true');
    if (index === 0) {
      image.fetchPriority = 'high';
    }
    image.addEventListener('error', function () {
      removeBrokenSlide(image);
    });
    return image;
  }

  function waitForFirstImage(image) {
    if (image.complete) {
      return Promise.resolve(image.naturalWidth > 0);
    }

    return new Promise(function (resolve) {
      image.addEventListener('load', function () { resolve(true); }, { once: true });
      image.addEventListener('error', function () { resolve(false); }, { once: true });
    });
  }

  function buildHeroPool(catalog) {
    var pool = [];
    missMiluPortfolio.order.forEach(function (categoryId) {
      catalog.categories[categoryId].forEach(function (photo) {
        pool.push({
          category: categoryId,
          src: photo.src,
          width: photo.width,
          height: photo.height
        });
      });
    });
    return shuffle(pool);
  }

  function renderHero(pool) {
    var selection = pool.slice(0, Math.min(heroLimit, pool.length));
    if (!selection.length) {
      carousel.setAttribute('aria-busy', 'false');
      return;
    }

    var nextSlides = selection.map(createSlide);

    waitForFirstImage(nextSlides[0]).then(function (loaded) {
      if (!loaded) {
        renderHero(pool.slice(1));
        return;
      }

      stopCarousel();
      carousel.innerHTML = '';
      nextSlides.forEach(function (slide) {
        carousel.appendChild(slide);
      });
      slides = nextSlides;
      activeIndex = 0;
      activateSlide(0);
      carousel.setAttribute('aria-busy', 'false');
      startCarousel();
    });
  }

  carousel.setAttribute('aria-busy', 'true');
  missMiluPortfolio.ready.then(function (catalog) {
    renderHero(buildHeroPool(catalog));
  }).catch(function () {
    carousel.setAttribute('aria-busy', 'false');
  });

  document.addEventListener('visibilitychange', startCarousel);

  if (typeof reducedMotion.addEventListener === 'function') {
    reducedMotion.addEventListener('change', startCarousel);
  }
})();

/* === HEADER: sombra no scroll === */
(function () {
  const header = document.getElementById('header');
  if (!header) return;

  window.addEventListener('scroll', function () {
    if (window.scrollY > 30) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  }, { passive: true });
})();


/* === WHATSAPP FLUTUANTE NO MOBILE === */
(function () {
  const update = function () {
    const form = document.getElementById('formulario');
    const formRect = form ? form.getBoundingClientRect() : null;
    const formVisible = formRect ? formRect.top < window.innerHeight && formRect.bottom > 0 : false;
    const shouldShow = window.innerWidth > 768 || (window.scrollY > 640 && !formVisible);
    document.body.classList.toggle('show-floating-whatsapp', shouldShow);
  };

  update();
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
})();


/* === FAQ: accordion === */
(function () {
  const items = document.querySelectorAll('.faq-item');

  items.forEach(function (item) {
    const question = item.querySelector('.faq-question');
    if (!question) return;
    question.setAttribute('aria-expanded', 'false');

    question.addEventListener('click', function () {
      const isOpen = item.classList.contains('open');

      /* Fecha todos */
      items.forEach(function (i) {
        i.classList.remove('open');
        var trigger = i.querySelector('.faq-question');
        if (trigger) trigger.setAttribute('aria-expanded', 'false');
      });

      /* Abre o clicado (se estava fechado) */
      if (!isOpen) {
        item.classList.add('open');
        question.setAttribute('aria-expanded', 'true');
      }
    });
  });
})();


/* === MASCARA DE TELEFONE (WhatsApp) === */
(function () {
  const input = document.getElementById('whatsapp');
  if (!input) return;

  input.addEventListener('input', function () {
    let v = input.value.replace(/\D/g, '').substring(0, 11);
    if (v.length > 6) {
      v = '(' + v.substring(0, 2) + ') ' + v.substring(2, 7) + '-' + v.substring(7);
    } else if (v.length > 2) {
      v = '(' + v.substring(0, 2) + ') ' + v.substring(2);
    } else if (v.length > 0) {
      v = '(' + v;
    }
    input.value = v;
  });
})();


/* === ATRIBUICAO: de onde o visitante veio (o CRM da agência usa para saber a origem do lead) === */
/* Guarda só nesta aba (sessionStorage), sem dados pessoais: página de entrada, site de onde veio e horário.
   Primeiro toque = primeira página da visita. Último toque = última chegada com campanha ou vinda de outro site. */
(function () {
  var CHAVE = 'mm_atribuicao_v1';
  var CAMPANHA = /[?&](utm_[a-z]+|gclid|gbraid|wbraid|fbclid)=/i;

  function externo(ref) {
    try { return !!ref && new URL(ref).host !== window.location.host; } catch (e) { return false; }
  }
  function ler() {
    try { return JSON.parse(window.sessionStorage.getItem(CHAVE) || 'null'); } catch (e) { return null; }
  }

  var agora = {
    pagina: window.location.href,
    veioDe: externo(document.referrer) ? document.referrer : '',
    quando: new Date().toISOString(),
  };
  var dados = ler() || { primeiro: agora };
  if (!dados.ultimo || CAMPANHA.test(window.location.search) || agora.veioDe) dados.ultimo = agora;
  try { window.sessionStorage.setItem(CHAVE, JSON.stringify(dados)); } catch (e) { /* aba privada: segue sem guardar */ }

  window.mmAtribuicao = function () {
    var d = ler() || dados;
    return { primeiro: d.primeiro, ultimo: d.ultimo, referrerDaPagina: document.referrer || '' };
  };
})();


/* === FORMULARIO: registra no RD Station CRM e abre o WhatsApp === */
(function () {
  const form = document.getElementById('orcamento-form');
  if (!form) return;

  let submitting = false;

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    if (submitting) return;

    const nome      = (document.getElementById('nome').value      || '').trim();
    const email     = (document.getElementById('email').value     || '').trim();
    const empresa   = (document.getElementById('empresa').value   || '').trim();
    const whatsapp  = (document.getElementById('whatsapp').value  || '').trim();
    const segmento  = (document.getElementById('segmento').value  || '').trim();
    const quantidade= (document.getElementById('quantidade').value|| '').trim();
    const descricao = (document.getElementById('descricao').value || '').trim();

    /* Validacao basica */
    if (!nome || !email || !empresa || !whatsapp || !segmento || !quantidade) {
      alert('Por favor, preencha todos os campos obrigatorios.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      alert('Por favor, informe um e-mail válido.');
      return;
    }

    const linhas = [
      'Ola! Tenho interesse em um orcamento da Miss Milu.',
      '',
      'Nome: ' + nome,
      'E-mail: ' + email,
      'Empresa: ' + empresa,
      'WhatsApp: ' + whatsapp,
      'Segmento: ' + segmento,
      'Quantidade estimada: ' + quantidade,
    ];

    if (descricao) {
      linhas.push('');
      linhas.push('Sobre o projeto: ' + descricao);
    }

    const mensagem = linhas.join('\n');
    const url = 'https://wa.me/5511981628872?text=' + encodeURIComponent(mensagem);

    const params = new URLSearchParams(window.location.search);
    const submitButton = form.querySelector('button[type="submit"]');
    const lead = {
      nome: nome,
      email: email,
      empresa: empresa,
      whatsapp: whatsapp,
      segmento: segmento,
      quantidade: quantidade,
      descricao: descricao,
      website: (document.getElementById('website').value || '').trim(),
      atribuicao: typeof window.mmAtribuicao === 'function' ? window.mmAtribuicao() : null,
      pageUrl: window.location.href,
      utmSource: params.get('utm_source') || '',
      utmMedium: params.get('utm_medium') || '',
      utmCampaign: params.get('utm_campaign') || '',
      utmTerm: params.get('utm_term') || '',
    };

    submitting = true;
    submitButton.disabled = true;
    submitButton.setAttribute('aria-busy', 'true');

    fetch('/api/rd-crm-lead', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(lead),
      keepalive: true,
    })
      .then(function (response) {
        if (!response.ok) throw new Error('RD Station CRM: HTTP ' + response.status);

        // O honeypot responde 200 sem criar um lead; só 201 confirma a criação no CRM.
        if (response.status !== 201) return;

        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({
          event: 'generate_lead',
          lead_destination: 'rd_station_crm',
          conversion_identifier: 'orcamento-site-miss-milu',
        });
        form.reset();
      })
      .catch(function (error) {
        console.error('Não foi possível registrar o lead no RD Station CRM.', error);
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({
          event: 'lead_error',
          lead_destination: 'rd_station_crm',
        });
      })
      .finally(function () {
        submitting = false;
        submitButton.disabled = false;
        submitButton.removeAttribute('aria-busy');
      });

    window.open(url, '_blank', 'noopener');
  });
})();


/* === CAROUSEL: avaliacoes === */
(function () {
  var carousel = document.querySelector('[data-review-carousel]');
  if (!carousel) return;

  var cards = Array.prototype.slice.call(carousel.querySelectorAll('.review-card'));
  var buttonPrev = carousel.querySelector('[data-review-prev]');
  var buttonNext = carousel.querySelector('[data-review-next]');
  var currentLabel = carousel.querySelector('[data-review-current]');
  var totalLabel = carousel.querySelector('[data-review-total]');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var activeIndex = 0;
  var timer = null;
  var interval = 7000;

  if (!cards.length || !buttonPrev || !buttonNext) return;

  if (totalLabel) {
    totalLabel.textContent = String(cards.length).padStart(2, '0');
  }

  function show(index) {
    activeIndex = (index + cards.length) % cards.length;

    cards.forEach(function (card, cardIndex) {
      var isActive = cardIndex === activeIndex;
      card.classList.toggle('active', isActive);
      card.setAttribute('aria-hidden', isActive ? 'false' : 'true');
    });

    if (currentLabel) {
      currentLabel.textContent = String(activeIndex + 1).padStart(2, '0');
    }
  }

  function stop() {
    if (!timer) return;
    window.clearInterval(timer);
    timer = null;
  }

  function start() {
    stop();
    if (reduceMotion || document.hidden) return;

    timer = window.setInterval(function () {
      show(activeIndex + 1);
    }, interval);
  }

  function changeBy(step) {
    show(activeIndex + step);
    start();
  }

  buttonPrev.addEventListener('click', function () {
    changeBy(-1);
  });

  buttonNext.addEventListener('click', function () {
    changeBy(1);
  });

  carousel.addEventListener('mouseenter', stop);
  carousel.addEventListener('mouseleave', start);
  carousel.addEventListener('focusin', stop);
  carousel.addEventListener('focusout', function (event) {
    if (!carousel.contains(event.relatedTarget)) start();
  });

  carousel.addEventListener('keydown', function (event) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      changeBy(-1);
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      changeBy(1);
    }
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      stop();
    } else {
      start();
    }
  });

  show(0);
  start();
})();


/* === HERO: movimento dos cards === */
(function () {
  var cards = document.querySelectorAll('.hero-photo-card');
  if (!cards.length) return;

  cards.forEach(function (card) {
    function activate() {
      card.classList.add('is-hovered');
    }

    function deactivate() {
      card.classList.remove('is-hovered');
    }

    card.addEventListener('mouseenter', activate);
    card.addEventListener('pointerenter', activate);
    card.addEventListener('mouseleave', deactivate);
    card.addEventListener('pointerleave', deactivate);
  });
})();


/* === MODAL: AVALIAÇÕES === */
(function () {
  var overlay  = document.getElementById('modal-avaliacoes');
  var btnOpen  = document.getElementById('btn-avaliacoes');
  var btnClose = document.getElementById('modal-close');
  if (!overlay || !btnOpen) return;

  function open() {
    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function close() {
    overlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  btnOpen.addEventListener('click', open);
  btnClose.addEventListener('click', close);
  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) close();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && overlay.classList.contains('active')) close();
  });
})();


/* === ANIMACAO SUAVE AO ENTRAR NA VIEWPORT === */
(function () {
  if (!('IntersectionObserver' in window)) return;

  const style = document.createElement('style');
  style.textContent = [
    '.fade-in { opacity: 0; transform: translateY(28px); transition: opacity 0.72s ease, transform 0.72s ease, box-shadow 0.28s ease, border-color 0.28s ease; }',
    '.fade-in.visible { opacity: 1; transform: translateY(0); }',
  ].join('');
  document.head.appendChild(style);

  const targets = document.querySelectorAll(
    '.hero-content, .hero-editorial-visual, .hero-brands-heading, .hero-logo-item, .facilidade-item, .produto-visual, .produto-card, .autoria-visual, .autoria-conteudo, .portfolio-segment-copy, .portfolio-carousel, .step, .review-panel'
  );

  const sections = document.querySelectorAll(
    '.clientes, .facilidades, .produto, .autoria, .portfolio, .processo, .avaliacoes, .faq, .formulario'
  );

  targets.forEach(function (el, index) {
    el.classList.add('fade-in');
    el.style.transitionDelay = Math.min(index % 3, 2) * 70 + 'ms';
  });

  sections.forEach(function (section) {
    section.classList.add('section-reveal');
  });

  function revealVisible() {
    targets.forEach(function (el) {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 1.1 && rect.bottom > -80) {
        el.classList.add('visible');
        el.style.transitionDelay = '';
      }
    });

    sections.forEach(function (section) {
      const rect = section.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) {
        section.classList.add('section-visible');
      }
    });
  }

  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        if (entry.target.classList.contains('section-reveal')) {
          entry.target.classList.add('section-visible');
        } else {
          entry.target.classList.add('visible');
        }
        entry.target.style.transitionDelay = '';
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  targets.forEach(function (el) { observer.observe(el); });
  sections.forEach(function (section) { observer.observe(section); });
  revealVisible();
  window.addEventListener('scroll', revealVisible, { passive: true });
  window.addEventListener('resize', revealVisible);
  window.setTimeout(revealVisible, 450);
  window.setTimeout(function () {
    targets.forEach(function (el) {
      el.classList.add('visible');
      el.style.transitionDelay = '';
    });
    sections.forEach(function (section) {
      section.classList.add('section-visible');
    });
  }, 1000);
})();





/* === B-ROLL: parallax da foto de casinha entre segmentos e casinhas === */
/* A foto anda mais devagar que a página. O CSS deixa 18% de sobra em cima e
   embaixo; o deslocamento máximo (16% da altura do quadro) cabe nessa sobra. */
(function () {
  var frame = document.querySelector('[data-broll]');
  var image = frame && frame.querySelector('.broll-img');
  if (!frame || !image) return;

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var MAX_SHIFT = 0.16;
  var ticking = false;

  function update() {
    ticking = false;

    if (reducedMotion.matches) {
      image.style.transform = '';
      return;
    }

    var rect = frame.getBoundingClientRect();
    var viewport = window.innerHeight || document.documentElement.clientHeight;
    if (rect.bottom < 0 || rect.top > viewport) return;

    /* 1 quando o quadro entra por baixo, -1 quando sai por cima. */
    var progress = (rect.top + rect.height / 2 - viewport / 2) / ((viewport + rect.height) / 2);
    progress = Math.max(-1, Math.min(1, progress));

    var shift = -progress * rect.height * MAX_SHIFT;
    image.style.transform = 'translate3d(0, ' + shift.toFixed(1) + 'px, 0)';
  }

  function requestUpdate() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(update);
  }

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  if (reducedMotion.addEventListener) {
    reducedMotion.addEventListener('change', requestUpdate);
  }
  requestUpdate();
})();

/* Preserva o interesse pela casinha ao chegar ao formulário. */
(function () {
  var casinhasQuoteLink = document.querySelector('[data-orcamento-casinhas]');
  var projectDescription = document.getElementById('descricao');
  if (!casinhasQuoteLink || !projectDescription) return;

  casinhasQuoteLink.addEventListener('click', function () {
    if (!projectDescription.value.trim()) {
      projectDescription.value = 'Tenho interesse em uma casinha personalizada.';
    }
  });
})();

/* === PORTFOLIO EDITORIAL: segmentos, curadoria, carrossel e lightbox === */
(function () {
  var track = document.getElementById('portfolio-carousel-track');
  var dots = document.getElementById('portfolio-carousel-dots');
  var title = document.getElementById('portfolio-segment-title');
  var description = document.getElementById('portfolio-segment-description');
  var currentLabel = document.getElementById('portfolio-current');
  var totalLabel = document.getElementById('portfolio-total');
  var carousel = document.querySelector('.portfolio-carousel');
  var viewport = document.querySelector('.portfolio-carousel-viewport');
  var carouselPrev = document.querySelector('.portfolio-carousel-prev');
  var carouselNext = document.querySelector('.portfolio-carousel-next');
  var filters = Array.prototype.slice.call(document.querySelectorAll('[data-filtro]'));

  /* As casinhas saíram dos filtros do portfólio e ficam todas na seção #casinhas. */
  var casinhasCategory = '08-casinhas';
  var casinhasTrack = document.querySelector('[data-casinhas-trilho]');
  var casinhasTotal = document.querySelector('[data-casinhas-total]');
  var casinhasPrev = document.querySelector('[data-casinhas-prev]');
  var casinhasNext = document.querySelector('[data-casinhas-next]');
  var casinhasSlides = [];
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  var lightbox = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightbox-img');
  var lightboxCaption = document.getElementById('lightbox-legenda');
  var lightboxClose = document.getElementById('lightbox-fechar');
  var lightboxPrev = document.getElementById('lightbox-prev');
  var lightboxNext = document.getElementById('lightbox-next');

  if (!track || !carousel || !lightbox || !lightboxImg) return;

  var tones = ['#F4DDD1', '#F1D9CE', '#F6E1D5', '#EFD7CB', '#F3DCD0', '#F7E3D8'];
  var activeCategory = '01-corporativo';
  var activeIndex = 0;
  var lightboxIndex = 0;
  var activeSlides = [];
  var lightboxSlides = [];
  var touchStartX = 0;
  var catalogCategories = {};
  var failedSources = {};

  function formatNumber(value) {
    return value < 10 ? '0' + value : String(value);
  }

  function showSlide(index) {
    if (!activeSlides.length) return;
    activeIndex = (index + activeSlides.length) % activeSlides.length;
    track.style.transform = 'translate3d(-' + (activeIndex * 100) + '%, 0, 0)';
    currentLabel.textContent = formatNumber(activeIndex + 1);

    Array.prototype.forEach.call(dots.children, function (dot, dotIndex) {
      var active = dotIndex === activeIndex;
      dot.classList.toggle('active', active);
      dot.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    Array.prototype.forEach.call(track.children, function (slide, slideIndex) {
      slide.setAttribute('aria-hidden', slideIndex === activeIndex ? 'false' : 'true');
      slide.tabIndex = slideIndex === activeIndex ? 0 : -1;
    });
  }

  function openLightbox(slides, index) {
    lightboxSlides = slides;
    showLightbox(index);
    lightbox.classList.add('active');
    document.body.style.overflow = 'hidden';
    if (lightboxClose) lightboxClose.focus();
  }

  function updateFilterCounts() {
    filters.forEach(function (filter) {
      var categoryId = filter.getAttribute('data-filtro');
      var config = missMiluPortfolio.meta[categoryId];
      var count = (catalogCategories[categoryId] || []).filter(function (photo) {
        return !failedSources[photo.src];
      }).length;
      var countLabel = filter.querySelector('.portfolio-filtro-count');

      if (!countLabel) {
        countLabel = document.createElement('span');
        countLabel.className = 'portfolio-filtro-count';
        countLabel.setAttribute('aria-hidden', 'true');
        filter.appendChild(countLabel);
      }

      countLabel.textContent = formatNumber(count);
      if (config) {
        filter.setAttribute('aria-label', config.label + ': ' + count + ' projetos');
      }
    });
  }

  function renderEmptyState() {
    var empty = document.createElement('div');
    empty.className = 'portfolio-slide portfolio-slide-empty';
    empty.setAttribute('aria-hidden', 'false');
    empty.textContent = 'Nenhuma imagem disponível neste segmento.';
    track.appendChild(empty);
    currentLabel.textContent = '00';
    carouselPrev.hidden = true;
    carouselNext.hidden = true;
  }

  function buildSlides(category) {
    var defaultCategory = missMiluPortfolio.order[0];
    var config = missMiluPortfolio.meta[category] || missMiluPortfolio.meta[defaultCategory];
    activeCategory = missMiluPortfolio.meta[category] ? category : defaultCategory;
    activeIndex = 0;

    activeSlides = (catalogCategories[activeCategory] || []).filter(function (photo) {
      return !failedSources[photo.src];
    }).map(function (photo) {
      return {
        src: photo.src,
        width: photo.width,
        height: photo.height,
        alt: 'Caixa personalizada Miss Milú para ' + config.label.toLowerCase(),
        caption: config.label
      };
    });

    title.textContent = config.title;
    description.textContent = config.description;
    totalLabel.textContent = formatNumber(activeSlides.length);
    track.innerHTML = '';
    dots.innerHTML = '';
    track.style.transform = 'translate3d(0, 0, 0)';

    if (!activeSlides.length) {
      renderEmptyState();
      return;
    }

    activeSlides.forEach(function (slide, index) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'portfolio-slide';
      button.style.setProperty('--slide-tone', tones[index % tones.length]);
      button.setAttribute('aria-label', 'Ampliar projeto ' + slide.caption + ', imagem ' + (index + 1));

      var image = document.createElement('img');
      image.alt = slide.alt;
      image.width = slide.width || 1200;
      image.height = slide.height || 1500;
      image.loading = index === 0 ? 'eager' : 'lazy';
      image.decoding = 'async';
      image.addEventListener('error', function () {
        failedSources[slide.src] = true;
        updateFilterCounts();
        buildSlides(activeCategory);
      });
      image.src = slide.src;

      var label = document.createElement('span');
      label.className = 'portfolio-slide-label';
      label.textContent = slide.caption;

      button.appendChild(image);
      button.appendChild(label);
      button.addEventListener('click', function () {
        openLightbox(activeSlides, index);
      });
      track.appendChild(button);

      var dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'portfolio-carousel-dot';
      dot.setAttribute('aria-label', 'Mostrar imagem ' + (index + 1));
      dot.addEventListener('click', function () {
        showSlide(index);
      });
      dots.appendChild(dot);
    });

    carouselPrev.hidden = activeSlides.length < 2;
    carouselNext.hidden = activeSlides.length < 2;
    showSlide(0);
  }

  function showLightbox(index) {
    if (!lightboxSlides.length) return;
    lightboxIndex = (index + lightboxSlides.length) % lightboxSlides.length;
    var slide = lightboxSlides[lightboxIndex];

    lightboxImg.style.removeProperty('width');
    lightboxImg.src = slide.src;
    lightboxImg.alt = slide.alt;
    if (lightboxCaption) lightboxCaption.textContent = slide.caption;

    var single = lightboxSlides.length < 2;
    if (lightboxPrev) lightboxPrev.hidden = single;
    if (lightboxNext) lightboxNext.hidden = single;
  }

  function closeLightbox() {
    lightbox.classList.remove('active');
    document.body.style.overflow = '';
    lightboxImg.src = '';
  }

  filters.forEach(function (filter) {
    filter.disabled = true;
    filter.addEventListener('click', function () {
      var category = filter.getAttribute('data-filtro');
      filters.forEach(function (button) {
        var active = button === filter;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      buildSlides(category);
    });
  });

  function updateCasinhasArrows() {
    if (!casinhasTrack || !casinhasPrev || !casinhasNext) return;
    var maxScroll = casinhasTrack.scrollWidth - casinhasTrack.clientWidth;
    casinhasPrev.disabled = casinhasTrack.scrollLeft <= 2;
    casinhasNext.disabled = casinhasTrack.scrollLeft >= maxScroll - 2;
  }

  function scrollCasinhas(direction) {
    if (!casinhasTrack) return;
    casinhasTrack.scrollBy({
      left: direction * Math.max(casinhasTrack.clientWidth * 0.8, 240),
      behavior: reducedMotion.matches ? 'auto' : 'smooth'
    });
  }

  function buildCasinhas() {
    if (!casinhasTrack) return;

    casinhasSlides = (catalogCategories[casinhasCategory] || []).filter(function (photo) {
      return !failedSources[photo.src];
    }).map(function (photo) {
      return {
        src: photo.src,
        width: photo.width || 1448,
        height: photo.height || 1086,
        alt: 'Casinha personalizada Miss Milú',
        caption: 'Casinhas'
      };
    });

    casinhasTrack.innerHTML = '';
    casinhasTrack.scrollLeft = 0;

    casinhasSlides.forEach(function (slide, index) {
      var item = document.createElement('li');
      item.className = 'casinhas-modelo';
      item.style.setProperty('--modelo-ratio', slide.width + ' / ' + slide.height);

      var button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', 'Ampliar casinha, modelo ' + (index + 1) + ' de ' + casinhasSlides.length);

      var image = document.createElement('img');
      image.alt = '';
      image.width = slide.width;
      image.height = slide.height;
      image.loading = 'lazy';
      image.decoding = 'async';
      image.addEventListener('error', function () {
        failedSources[slide.src] = true;
        buildCasinhas();
      });
      image.src = slide.src;

      button.appendChild(image);
      button.addEventListener('click', function () {
        openLightbox(casinhasSlides, index);
      });
      item.appendChild(button);
      casinhasTrack.appendChild(item);
    });

    if (casinhasTotal) {
      casinhasTotal.textContent = casinhasSlides.length + (casinhasSlides.length === 1 ? ' modelo' : ' modelos');
      casinhasTotal.hidden = !casinhasSlides.length;
    }

    updateCasinhasArrows();
  }

  if (casinhasTrack) {
    casinhasTrack.addEventListener('scroll', updateCasinhasArrows, { passive: true });
    window.addEventListener('resize', updateCasinhasArrows);
  }
  if (casinhasPrev) casinhasPrev.addEventListener('click', function () { scrollCasinhas(-1); });
  if (casinhasNext) casinhasNext.addEventListener('click', function () { scrollCasinhas(1); });

  carouselPrev.addEventListener('click', function () {
    showSlide(activeIndex - 1);
  });

  carouselNext.addEventListener('click', function () {
    showSlide(activeIndex + 1);
  });

  viewport.addEventListener('touchstart', function (event) {
    touchStartX = event.changedTouches[0].clientX;
  }, { passive: true });

  viewport.addEventListener('touchend', function (event) {
    var distance = event.changedTouches[0].clientX - touchStartX;
    if (Math.abs(distance) < 45) return;
    showSlide(distance > 0 ? activeIndex - 1 : activeIndex + 1);
  }, { passive: true });

  if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
  if (lightboxPrev) lightboxPrev.addEventListener('click', function () { showLightbox(lightboxIndex - 1); });
  if (lightboxNext) lightboxNext.addEventListener('click', function () { showLightbox(lightboxIndex + 1); });

  lightbox.addEventListener('click', function (event) {
    if (event.target === lightbox) closeLightbox();
  });

  document.addEventListener('keydown', function (event) {
    if (!lightbox.classList.contains('active')) return;
    if (event.key === 'Escape') closeLightbox();
    if (event.key === 'ArrowLeft') showLightbox(lightboxIndex - 1);
    if (event.key === 'ArrowRight') showLightbox(lightboxIndex + 1);
  });

  carousel.setAttribute('aria-busy', 'true');
  missMiluPortfolio.ready.then(function (catalog) {
    catalogCategories = catalog.categories;
    updateFilterCounts();
    filters.forEach(function (filter) {
      filter.disabled = false;
    });
    buildSlides(activeCategory);
    buildCasinhas();
    carousel.setAttribute('aria-busy', 'false');

    if (catalog.errors.length && window.console && typeof window.console.warn === 'function') {
      window.console.warn('Avisos do catálogo do portfólio:', catalog.errors);
    }
  }).catch(function (error) {
    updateFilterCounts();
    filters.forEach(function (filter) {
      filter.disabled = false;
    });
    buildSlides(activeCategory);
    buildCasinhas();
    carousel.setAttribute('aria-busy', 'false');

    if (window.console && typeof window.console.error === 'function') {
      window.console.error(error);
    }
  });
})();

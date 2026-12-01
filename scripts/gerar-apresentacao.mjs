// Gera as fotos da apresentação offline (apresentacao/) a partir do catálogo do site.
//
// Uso: npm run apresentacao
//
// Lê lp/assets/portfolio/catalogo.js (a mesma curadoria publicada no site),
// copia cada foto para apresentacao/assets/fotos/<segmento>/NN.webp e escreve
// apresentacao/fotos.js, carregado por <script> para funcionar em file://.

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const lp = path.join(raiz, 'lp');
const destino = path.join(raiz, 'apresentacao');
const pastaFotos = path.join(destino, 'assets', 'fotos');

// Mesmos textos de lp/script.js (missMiluPortfolio.meta).
const segmentos = {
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

function lerCatalogo() {
  const codigo = fs.readFileSync(path.join(lp, 'assets', 'portfolio', 'catalogo.js'), 'utf8');
  const contexto = { window: {} };
  vm.runInNewContext(codigo, contexto);
  const catalogo = contexto.window.MISS_MILU_PORTFOLIO_CATALOG;
  if (!catalogo || !catalogo.categories) {
    throw new Error('catalogo.js não definiu window.MISS_MILU_PORTFOLIO_CATALOG.');
  }
  return catalogo;
}

const catalogo = lerCatalogo();
fs.rmSync(pastaFotos, { recursive: true, force: true });

let total = 0;
const categorias = Object.entries(segmentos).map(([id, meta]) => {
  const fotos = (catalogo.categories[id] || []).map((foto, indice) => {
    const origem = path.join(lp, 'assets', 'portfolio', 'carrossel', id, foto.file);
    const extensao = path.extname(foto.file).toLowerCase() || '.webp';
    const nome = String(indice + 1).padStart(2, '0') + extensao;
    fs.mkdirSync(path.join(pastaFotos, id), { recursive: true });
    fs.copyFileSync(origem, path.join(pastaFotos, id, nome));
    total += 1;
    return { src: `assets/fotos/${id}/${nome}`, w: foto.width, h: foto.height };
  });
  return { id, ...meta, fotos };
});

const dados = { geradoEm: new Date().toISOString(), versaoCatalogo: catalogo.version || '', total, categorias };
fs.writeFileSync(
  path.join(destino, 'fotos.js'),
  '// Gerado por scripts/gerar-apresentacao.mjs. Não edite à mão.\n' +
    'window.MISS_MILU_FOTOS = ' + JSON.stringify(dados, null, 2) + ';\n'
);

console.log(`Apresentação: ${total} fotos em ${categorias.length} segmentos copiadas para apresentacao/assets/fotos.`);

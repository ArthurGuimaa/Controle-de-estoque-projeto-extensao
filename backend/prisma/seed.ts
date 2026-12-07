/**
 * Popula o banco com dados FICTÍCIOS para testes e demonstração.
 * Atenção: apaga os dados existentes antes de inserir.
 *
 * Uso: npm run db:seed
 */
import 'dotenv/config';
import { PrismaClient, type TipoMovimentacao, type UnidadeMedida } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { criarOperacaoEstoque } from '../src/domain/estoque/OperacaoEstoque.js';

const prisma = new PrismaClient();
const DIA = 24 * 60 * 60 * 1000;

function variavel(nome: string): string {
  const valor = process.env[nome];
  if (!valor) throw new Error(`Defina ${nome} no arquivo .env antes de rodar o seed.`);
  return valor;
}

interface MaterialSeed {
  nome: string;
  categoria: string;
  unidade: UnidadeMedida;
  cor?: string;
  estoqueMinimo: number;
  custoUnitario: number;
  fornecedores: string[];
  /** movimentações: [tipo, quantidade, dias atrás, motivo] */
  historico: [TipoMovimentacao, number, number, string][];
}

const categorias = [
  { nome: 'Tecidos', descricao: 'Tecidos vendidos por metro' },
  { nome: 'Linhas', descricao: 'Linhas de costura e overloque' },
  { nome: 'Aviamentos', descricao: 'Botões, zíperes, colchetes e afins' },
  { nome: 'Elásticos e fitas', descricao: 'Elásticos, viés, fitas e rendas' },
  { nome: 'Embalagens', descricao: 'Sacolas, etiquetas e papel de seda' },
];

const fornecedores = [
  {
    nome: 'Armarinho Agulha de Ouro (fictício)',
    telefone: '(62) 3000-0001',
    email: 'contato@exemplo.com',
  },
  { nome: 'Tecidos Bom Corte (fictício)', telefone: '(62) 3000-0002', email: 'vendas@exemplo.com' },
  { nome: 'Distribuidora Fio & Cia (fictício)', telefone: '(62) 3000-0003', email: null },
];

const materiais: MaterialSeed[] = [
  {
    nome: 'Tricoline lisa',
    categoria: 'Tecidos',
    unidade: 'METRO',
    cor: 'Branco',
    estoqueMinimo: 5,
    custoUnitario: 18.9,
    fornecedores: ['Tecidos Bom Corte (fictício)'],
    historico: [
      ['ENTRADA', 20, 28, 'Compra mensal'],
      ['SAIDA', 4.5, 20, 'Camisas sob medida'],
      ['SAIDA', 3, 9, 'Ajustes de clientes'],
    ],
  },
  {
    nome: 'Tricoline estampada floral',
    categoria: 'Tecidos',
    unidade: 'METRO',
    cor: 'Floral azul',
    estoqueMinimo: 4,
    custoUnitario: 24.5,
    fornecedores: ['Tecidos Bom Corte (fictício)'],
    historico: [
      ['ENTRADA', 15, 27, 'Compra mensal'],
      ['SAIDA', 6, 15, 'Vestidos'],
      ['SAIDA', 6.5, 4, 'Vestidos'],
    ],
  },
  {
    nome: 'Linho misto',
    categoria: 'Tecidos',
    unidade: 'METRO',
    cor: 'Areia',
    estoqueMinimo: 3,
    custoUnitario: 39.9,
    fornecedores: ['Tecidos Bom Corte (fictício)'],
    historico: [
      ['ENTRADA', 10, 25, 'Compra'],
      ['SAIDA', 2.4, 12, 'Calça de linho'],
    ],
  },
  {
    nome: 'Jeans 12 oz',
    categoria: 'Tecidos',
    unidade: 'METRO',
    cor: 'Azul escuro',
    estoqueMinimo: 4,
    custoUnitario: 32,
    fornecedores: ['Tecidos Bom Corte (fictício)'],
    historico: [
      ['ENTRADA', 8, 26, 'Compra'],
      ['SAIDA', 1.2, 18, 'Barra e reforço'],
    ],
  },
  {
    nome: 'Tecido para forro (cetim)',
    categoria: 'Tecidos',
    unidade: 'METRO',
    cor: 'Preto',
    estoqueMinimo: 3,
    custoUnitario: 12.5,
    fornecedores: ['Tecidos Bom Corte (fictício)', 'Armarinho Agulha de Ouro (fictício)'],
    historico: [
      ['ENTRADA', 6, 22, 'Compra'],
      ['SAIDA', 3.5, 10, 'Forro de vestido'],
    ],
  },
  {
    nome: 'Linha de costura 100% poliéster',
    categoria: 'Linhas',
    unidade: 'CARRETEL',
    cor: 'Branca',
    estoqueMinimo: 4,
    custoUnitario: 6.5,
    fornecedores: ['Distribuidora Fio & Cia (fictício)', 'Armarinho Agulha de Ouro (fictício)'],
    historico: [
      ['ENTRADA', 12, 28, 'Compra'],
      ['SAIDA', 3, 14, 'Uso geral'],
      ['SAIDA', 2, 3, 'Uso geral'],
    ],
  },
  {
    nome: 'Linha de costura 100% poliéster',
    categoria: 'Linhas',
    unidade: 'CARRETEL',
    cor: 'Preta',
    estoqueMinimo: 4,
    custoUnitario: 6.5,
    fornecedores: ['Distribuidora Fio & Cia (fictício)'],
    historico: [
      ['ENTRADA', 6, 28, 'Compra'],
      ['SAIDA', 3, 13, 'Uso geral'],
    ],
  },
  {
    nome: 'Linha para overloque',
    categoria: 'Linhas',
    unidade: 'CARRETEL',
    cor: 'Cru',
    estoqueMinimo: 4,
    custoUnitario: 9.9,
    fornecedores: ['Distribuidora Fio & Cia (fictício)'],
    historico: [
      ['ENTRADA', 8, 24, 'Compra'],
      ['SAIDA', 2, 7, 'Acabamentos'],
    ],
  },
  {
    nome: 'Botão de madeira 15 mm',
    categoria: 'Aviamentos',
    unidade: 'UNIDADE',
    estoqueMinimo: 30,
    custoUnitario: 0.6,
    fornecedores: ['Armarinho Agulha de Ouro (fictício)'],
    historico: [
      ['ENTRADA', 100, 27, 'Compra'],
      ['SAIDA', 24, 20, 'Camisas'],
      ['SAIDA', 16, 6, 'Camisas'],
    ],
  },
  {
    nome: 'Zíper invisível 40 cm',
    categoria: 'Aviamentos',
    unidade: 'UNIDADE',
    cor: 'Preto',
    estoqueMinimo: 5,
    custoUnitario: 3.2,
    fornecedores: ['Armarinho Agulha de Ouro (fictício)'],
    historico: [
      ['ENTRADA', 15, 26, 'Compra'],
      ['SAIDA', 4, 15, 'Vestidos'],
      ['SAIDA', 3, 4, 'Vestidos'],
    ],
  },
  {
    nome: 'Zíper metal 18 cm',
    categoria: 'Aviamentos',
    unidade: 'UNIDADE',
    cor: 'Ouro velho',
    estoqueMinimo: 5,
    custoUnitario: 4.5,
    fornecedores: ['Armarinho Agulha de Ouro (fictício)'],
    historico: [
      ['ENTRADA', 5, 25, 'Compra'],
      ['SAIDA', 2, 17, 'Calças jeans'],
    ],
  },
  {
    nome: 'Elástico chato 30 mm',
    categoria: 'Elásticos e fitas',
    unidade: 'METRO',
    cor: 'Branco',
    estoqueMinimo: 5,
    custoUnitario: 2.8,
    fornecedores: ['Distribuidora Fio & Cia (fictício)'],
    historico: [
      ['ENTRADA', 25, 23, 'Compra'],
      ['SAIDA', 6, 11, 'Cós de saias'],
    ],
  },
  {
    nome: 'Viés de algodão',
    categoria: 'Elásticos e fitas',
    unidade: 'ROLO',
    cor: 'Azul marinho',
    estoqueMinimo: 2,
    custoUnitario: 14,
    fornecedores: ['Armarinho Agulha de Ouro (fictício)'],
    historico: [['ENTRADA', 4, 21, 'Compra']],
  },
  {
    nome: 'Etiqueta bordada com a marca',
    categoria: 'Embalagens',
    unidade: 'PACOTE',
    estoqueMinimo: 1,
    custoUnitario: 45,
    fornecedores: [],
    historico: [['ENTRADA', 3, 30, 'Compra']],
  },
  {
    nome: 'Sacola kraft média',
    categoria: 'Embalagens',
    unidade: 'UNIDADE',
    estoqueMinimo: 10,
    custoUnitario: 1.2,
    fornecedores: [],
    historico: [
      ['ENTRADA', 50, 29, 'Compra'],
      ['SAIDA', 18, 8, 'Entregas'],
      ['SAIDA', 25, 2, 'Entregas'],
    ],
  },
];

const produtos = [
  {
    nome: 'Vestido midi floral',
    descricao: 'Vestido midi com zíper invisível nas costas, feito sob medida.',
    preco: 189.9,
    visivelPublico: true,
    ficha: [
      ['Tricoline estampada floral', 'Floral azul', 2.5],
      ['Zíper invisível 40 cm', 'Preto', 1],
      ['Linha de costura 100% poliéster', 'Branca', 0.5],
      ['Sacola kraft média', undefined, 1],
    ],
  },
  {
    nome: 'Camisa de tricoline sob medida',
    descricao: 'Camisa social ou casual com botões de madeira.',
    preco: 149.9,
    visivelPublico: true,
    ficha: [
      ['Tricoline lisa', 'Branco', 1.8],
      ['Botão de madeira 15 mm', undefined, 8],
      ['Linha de costura 100% poliéster', 'Branca', 0.5],
      ['Sacola kraft média', undefined, 1],
    ],
  },
  {
    nome: 'Saia com cós de elástico',
    descricao: 'Saia confortável em linho misto, com cós de elástico.',
    preco: 119.9,
    visivelPublico: true,
    ficha: [
      ['Linho misto', 'Areia', 1.2],
      ['Elástico chato 30 mm', 'Branco', 0.8],
      ['Linha para overloque', 'Cru', 0.3],
    ],
  },
  {
    nome: 'Calça jeans sob medida',
    descricao: 'Calça jeans reta ou skinny, com zíper de metal e acabamento em overloque.',
    preco: 179.9,
    visivelPublico: true,
    ficha: [
      ['Jeans 12 oz', 'Azul escuro', 1.3],
      ['Zíper metal 18 cm', 'Ouro velho', 1],
      ['Linha de costura 100% poliéster', 'Preta', 0.5],
      ['Linha para overloque', 'Cru', 0.3],
      ['Sacola kraft média', undefined, 1],
    ],
  },
  {
    nome: 'Calça pantalona de linho',
    descricao: 'Calça ampla e fresca em linho misto, com cós de elástico.',
    preco: 169.9,
    visivelPublico: true,
    ficha: [
      ['Linho misto', 'Areia', 1.8],
      ['Elástico chato 30 mm', 'Branco', 0.8],
      ['Linha para overloque', 'Cru', 0.3],
      ['Sacola kraft média', undefined, 1],
    ],
  },
  {
    nome: 'Vestido de festa com forro',
    descricao: 'Vestido longo ou midi com forro de cetim, feito a partir das suas medidas.',
    preco: 289.9,
    visivelPublico: true,
    ficha: [
      ['Tricoline estampada floral', 'Floral azul', 3],
      ['Tecido para forro (cetim)', 'Preto', 2.5],
      ['Zíper invisível 40 cm', 'Preto', 1],
      ['Linha de costura 100% poliéster', 'Preta', 0.5],
      ['Sacola kraft média', undefined, 1],
    ],
  },
  {
    nome: 'Blusa de tricoline com viés',
    descricao: 'Blusa leve de tricoline com acabamento em viés de algodão.',
    preco: 99.9,
    visivelPublico: true,
    ficha: [
      ['Tricoline lisa', 'Branco', 1.2],
      ['Viés de algodão', 'Azul marinho', 0.2],
      ['Linha de costura 100% poliéster', 'Branca', 0.3],
      ['Sacola kraft média', undefined, 1],
    ],
  },
  {
    nome: 'Shorts de linho',
    descricao: 'Shorts confortável em linho misto, com elástico no cós.',
    preco: 89.9,
    visivelPublico: true,
    ficha: [
      ['Linho misto', 'Areia', 0.8],
      ['Elástico chato 30 mm', 'Branco', 0.7],
      ['Linha para overloque', 'Cru', 0.2],
    ],
  },
  {
    nome: 'Jaleco profissional',
    descricao: 'Jaleco de tricoline com bolsos e botões, ideal para saúde e estética.',
    preco: 159.9,
    visivelPublico: true,
    ficha: [
      ['Tricoline lisa', 'Branco', 1.8],
      ['Botão de madeira 15 mm', undefined, 5],
      ['Linha de costura 100% poliéster', 'Branca', 0.5],
      ['Sacola kraft média', undefined, 1],
    ],
  },
  {
    nome: 'Avental de cozinha',
    descricao: 'Avental estampado com bolso frontal e amarração em viés.',
    preco: 59.9,
    visivelPublico: true,
    ficha: [
      ['Tricoline estampada floral', 'Floral azul', 0.9],
      ['Viés de algodão', 'Azul marinho', 0.25],
      ['Linha de costura 100% poliéster', 'Branca', 0.2],
    ],
  },
  {
    nome: 'Ecobag de tecido',
    descricao: 'Sacola reutilizável estampada, com alças reforçadas.',
    preco: 39.9,
    visivelPublico: true,
    ficha: [
      ['Tricoline estampada floral', 'Floral azul', 0.6],
      ['Viés de algodão', 'Azul marinho', 0.1],
      ['Linha de costura 100% poliéster', 'Branca', 0.2],
    ],
  },
  {
    nome: 'Barra de calça',
    descricao: 'Barra simples ou italiana, com ou sem a barra original do jeans.',
    preco: 20,
    visivelPublico: true,
    ficha: [],
  },
  {
    nome: 'Troca de zíper',
    descricao: 'Troca de zíper em calças, saias, vestidos e jaquetas.',
    preco: 30,
    visivelPublico: true,
    ficha: [],
  },
  {
    nome: 'Ajuste de roupa',
    descricao: 'Apertar ou soltar cintura, laterais, mangas e comprimento.',
    preco: 30,
    visivelPublico: true,
    ficha: [],
  },
  {
    nome: 'Ajustes e consertos',
    descricao: 'Outros reparos: rasgos, botões, forros e remendos. Orçamento na hora.',
    preco: null,
    visivelPublico: true,
    ficha: [],
  },
  {
    nome: 'Peça exclusiva (modelo próprio)',
    descricao: 'Traga uma foto ou ideia e criamos a peça do seu jeito. Sob orçamento.',
    preco: null,
    visivelPublico: true,
    ficha: [],
  },
] as const;

/** Pedidos fictícios espalhados nos últimos meses (para o relatório de pedidos por mês). */
const encomendas = [
  {
    nomeCliente: 'Cliente Exemplo F',
    telefone: '(62) 90000-0006',
    descricao: 'Jaleco branco tamanho G com bordado do nome.',
    status: 'ENTREGUE',
    produto: 'Jaleco profissional',
    diasAtras: 95,
  },
  {
    nomeCliente: 'Cliente Exemplo G',
    telefone: '(62) 90000-0007',
    descricao: 'Três aventais para presente.',
    status: 'ENTREGUE',
    produto: 'Avental de cozinha',
    diasAtras: 70,
  },
  {
    nomeCliente: 'Cliente Exemplo H',
    telefone: '(62) 90000-0008',
    descricao: 'Ajustar a cintura de um vestido de festa.',
    status: 'ENTREGUE',
    produto: 'Ajuste de roupa',
    diasAtras: 52,
  },
  {
    nomeCliente: 'Cliente Exemplo D',
    telefone: '(62) 90000-0004',
    descricao: 'Saia de linho tamanho P.',
    status: 'ENTREGUE',
    produto: 'Saia com cós de elástico',
    diasAtras: 34,
  },
  {
    nomeCliente: 'Cliente Exemplo E',
    telefone: '(62) 90000-0005',
    descricao: 'Troca de zíper de jaqueta.',
    status: 'CANCELADA',
    produto: 'Troca de zíper',
    diasAtras: 20,
  },
  {
    nomeCliente: 'Cliente Exemplo C',
    telefone: '(62) 90000-0003',
    descricao: 'Barra de duas calças jeans.',
    status: 'PRONTA',
    produto: 'Barra de calça',
    diasAtras: 9,
  },
  {
    nomeCliente: 'Cliente Exemplo A',
    telefone: '(62) 90000-0001',
    descricao: 'Vestido midi floral, tamanho M, para o fim do mês.',
    status: 'EM_PRODUCAO',
    produto: 'Vestido midi floral',
    diasAtras: 6,
  },
  {
    nomeCliente: 'Cliente Exemplo B',
    telefone: '(62) 90000-0002',
    descricao: 'Duas camisas brancas de manga longa.',
    status: 'RECEBIDA',
    produto: 'Camisa de tricoline sob medida',
    diasAtras: 1,
  },
] as const;

/** Pedidos que ficam na conta do cliente de exemplo (aparecem em "Meus pedidos"). */
const PEDIDOS_DO_CLIENTE = new Set(['Cliente Exemplo A', 'Cliente Exemplo C']);

async function main() {
  console.log('Limpando dados antigos...');
  await prisma.$transaction([
    prisma.movimentacao.deleteMany(),
    prisma.encomenda.deleteMany(),
    prisma.produtoMaterial.deleteMany(),
    prisma.produto.deleteMany(),
    prisma.material.deleteMany(),
    prisma.fornecedor.deleteMany(),
    prisma.categoria.deleteMany(),
    prisma.usuario.deleteMany(),
  ]);

  console.log('Criando usuários...');
  const admin = await prisma.usuario.create({
    data: {
      nome: 'Administradora do Ateliê',
      email: variavel('SEED_ADMIN_EMAIL').toLowerCase(),
      senhaHash: await bcrypt.hash(variavel('SEED_ADMIN_SENHA'), 10),
      perfil: 'ADMIN',
    },
  });
  const operador = await prisma.usuario.create({
    data: {
      nome: 'Auxiliar de Costura',
      email: variavel('SEED_OPERADOR_EMAIL').toLowerCase(),
      senhaHash: await bcrypt.hash(variavel('SEED_OPERADOR_SENHA'), 10),
      perfil: 'OPERADOR',
    },
  });

  // cliente de exemplo (conta da vitrine). Se o .env for antigo e não tiver SEED_CLIENTE_*,
  // usa cliente@atelie.local com a mesma senha provisória do operador.
  const cliente = await prisma.usuario.create({
    data: {
      nome: 'Cliente de Exemplo',
      email: (process.env.SEED_CLIENTE_EMAIL || 'cliente@atelie.local').toLowerCase(),
      telefone: '(62) 90000-0001',
      senhaHash: await bcrypt.hash(
        process.env.SEED_CLIENTE_SENHA || variavel('SEED_OPERADOR_SENHA'),
        10,
      ),
      perfil: 'CLIENTE',
    },
  });

  console.log('Criando categorias e fornecedores...');
  const idCategoria = new Map<string, number>();
  for (const c of categorias)
    idCategoria.set(c.nome, (await prisma.categoria.create({ data: c })).id);
  const idFornecedor = new Map<string, number>();
  for (const f of fornecedores)
    idFornecedor.set(f.nome, (await prisma.fornecedor.create({ data: f })).id);

  console.log('Criando materiais e histórico de movimentações...');
  const idMaterial = new Map<string, number>();
  for (const m of materiais) {
    let saldo = 0;
    const material = await prisma.material.create({
      data: {
        nome: m.nome,
        cor: m.cor,
        unidade: m.unidade,
        estoqueMinimo: m.estoqueMinimo,
        custoUnitario: m.custoUnitario,
        categoriaId: idCategoria.get(m.categoria)!,
        fornecedores: { connect: m.fornecedores.map((nome) => ({ id: idFornecedor.get(nome)! })) },
      },
    });
    idMaterial.set(`${m.nome}|${m.cor ?? ''}`, material.id);
    for (const [tipo, quantidade, diasAtras, motivo] of m.historico) {
      // usa as mesmas classes de domínio da API para calcular o saldo
      const novoSaldo = criarOperacaoEstoque(tipo, quantidade, motivo).aplicar({
        nome: m.nome,
        quantidade: saldo,
      });
      await prisma.movimentacao.create({
        data: {
          tipo,
          quantidade,
          saldoAnterior: saldo,
          saldoPosterior: novoSaldo,
          motivo,
          materialId: material.id,
          usuarioId: tipo === 'ENTRADA' ? admin.id : operador.id,
          criadoEm: new Date(Date.now() - diasAtras * DIA),
        },
      });
      saldo = novoSaldo;
    }
    await prisma.material.update({ where: { id: material.id }, data: { quantidade: saldo } });
  }

  console.log('Criando produtos (fichas técnicas) e encomendas...');
  const idProduto = new Map<string, number>();
  for (const p of produtos) {
    const produto = await prisma.produto.create({
      data: {
        nome: p.nome,
        descricao: p.descricao,
        preco: p.preco,
        visivelPublico: p.visivelPublico,
        materiais: {
          create: p.ficha.map(([nome, cor, quantidade]) => ({
            materialId: idMaterial.get(`${nome}|${cor ?? ''}`)!,
            quantidade,
          })),
        },
      },
    });
    idProduto.set(p.nome, produto.id);
  }
  for (const e of encomendas) {
    const doCliente = PEDIDOS_DO_CLIENTE.has(e.nomeCliente);
    await prisma.encomenda.create({
      data: {
        nomeCliente: doCliente ? cliente.nome : e.nomeCliente,
        telefone: doCliente && cliente.telefone ? cliente.telefone : e.telefone,
        clienteId: doCliente ? cliente.id : null,
        descricao: e.descricao,
        status: e.status,
        consentimento: true,
        produtoId: e.produto ? idProduto.get(e.produto) : null,
        criadoEm: new Date(Date.now() - e.diasAtras * DIA),
      },
    });
  }

  console.log('Seed concluído!');
  console.log(`  Admin:    ${admin.email}`);
  console.log(`  Operador: ${operador.email}`);
  console.log(`  Cliente:  ${cliente.email}`);
  console.log('  (senhas: as definidas no .env — troque-as no primeiro acesso)');
}

main()
  .catch((erro) => {
    console.error(erro);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

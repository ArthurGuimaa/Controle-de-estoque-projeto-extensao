/**
 * Restaura um backup .json gerado por "npm run db:backup".
 * ATENÇÃO: apaga os dados atuais do banco antes de restaurar.
 *
 * Uso: npm run db:restaurar -- backups/backup-AAAA-MM-DD-HH-MM-SS.json
 * (backups .sql são restaurados com: psql "<DATABASE_URL>" -f arquivo.sql)
 */
import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { PrismaClient } from '@prisma/client';

const arquivo = process.argv[2];
if (!arquivo?.endsWith('.json')) {
  console.error(
    'Informe o arquivo .json do backup. Ex.: npm run db:restaurar -- backups/backup-xxx.json',
  );
  process.exit(1);
}

const tabelas = [
  'Usuario',
  'Categoria',
  'Fornecedor',
  'Material',
  'Produto',
  'Encomenda',
  'Movimentacao',
];

async function main() {
  const dados = JSON.parse(readFileSync(arquivo, 'utf8'));
  const prisma = new PrismaClient();
  try {
    await prisma.$transaction(
      async (tx) => {
        await tx.movimentacao.deleteMany();
        await tx.encomenda.deleteMany();
        await tx.produtoMaterial.deleteMany();
        await tx.produto.deleteMany();
        await tx.material.deleteMany();
        await tx.fornecedor.deleteMany();
        await tx.categoria.deleteMany();
        await tx.usuario.deleteMany();

        await tx.usuario.createMany({ data: dados.usuarios });
        await tx.categoria.createMany({ data: dados.categorias });
        await tx.fornecedor.createMany({ data: dados.fornecedores });
        for (const { fornecedores, ...material } of dados.materiais) {
          await tx.material.create({
            data: { ...material, fornecedores: { connect: fornecedores } },
          });
        }
        await tx.produto.createMany({ data: dados.produtos });
        await tx.produtoMaterial.createMany({ data: dados.produtoMateriais });
        await tx.encomenda.createMany({ data: dados.encomendas });
        await tx.movimentacao.createMany({ data: dados.movimentacoes });

        // ajusta os contadores de id para continuar depois do maior id restaurado
        for (const tabela of tabelas) {
          await tx.$executeRawUnsafe(
            `SELECT setval(pg_get_serial_sequence('"${tabela}"', 'id'), COALESCE((SELECT MAX(id) FROM "${tabela}"), 0) + 1, false)`,
          );
        }
      },
      { timeout: 120_000 },
    );
    console.log('Backup restaurado com sucesso.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((erro) => {
  console.error('Falha ao restaurar:', erro);
  process.exit(1);
});

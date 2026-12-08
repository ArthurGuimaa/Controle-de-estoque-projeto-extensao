-- Exclusão de usuários pela Chefe: contas com histórico de estoque são arquivadas (não apagadas).

-- AlterTable
ALTER TABLE "Usuario" ADD COLUMN     "excluidoEm" TIMESTAMP(3);

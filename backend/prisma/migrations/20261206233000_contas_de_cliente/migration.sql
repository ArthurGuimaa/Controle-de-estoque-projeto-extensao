-- Contas de cliente: o cliente cria a própria conta na vitrine para fazer e acompanhar pedidos.

-- AlterEnum
ALTER TYPE "Perfil" ADD VALUE 'CLIENTE';

-- AlterTable
ALTER TABLE "Usuario" ADD COLUMN     "telefone" TEXT;

-- AlterTable
ALTER TABLE "Encomenda" ADD COLUMN     "clienteId" INTEGER;

-- CreateIndex
CREATE INDEX "Encomenda_clienteId_idx" ON "Encomenda"("clienteId");

-- AddForeignKey
ALTER TABLE "Encomenda" ADD CONSTRAINT "Encomenda_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

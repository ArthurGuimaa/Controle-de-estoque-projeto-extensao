import { Prisma, PrismaClient } from '@prisma/client';

/** Aceita tanto o cliente normal quanto o cliente de dentro de uma transação. */
export type DbClient = Prisma.TransactionClient;

export const prisma = new PrismaClient();

export function paraNumero(valor: Prisma.Decimal | number | null | undefined): number {
  if (valor === null || valor === undefined) return 0;
  return typeof valor === 'number' ? valor : valor.toNumber();
}

export function textoContem(busca?: string) {
  const termo = busca?.trim();
  return termo ? { contains: termo, mode: 'insensitive' as const } : undefined;
}

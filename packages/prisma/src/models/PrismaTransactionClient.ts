import type { PrismaClient } from './PrismaClient.js';

/**
 * Client a Prisma client passes to its `transaction` callback.
 */
export type PrismaTransactionClient<TClient extends PrismaClient> = Parameters<
  Parameters<TClient['transaction']>[0]
>[0];

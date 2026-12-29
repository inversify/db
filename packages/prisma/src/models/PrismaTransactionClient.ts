import type { PrismaClient } from './PrismaClient.js';

/**
 * Client a Prisma client passes to its `transaction` callback.
 */
export type PrismaTransactionClient<TClient extends PrismaClient> =
  TClient extends PrismaClient<infer TTransactionClient>
    ? TTransactionClient
    : never;

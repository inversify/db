import type { PrismaClient } from './PrismaClient.js';

/**
 * Options of the `transaction` method of a Prisma client, `undefined` if the
 * method has none, as it happens with nested transactions.
 */
export type PrismaClientTransactionOptions<TClient extends PrismaClient> =
  // oxlint-disable-next-line typescript/no-explicit-any
  TClient extends PrismaClient<any, infer TOptions>
    ? unknown extends TOptions
      ? undefined
      : TOptions
    : never;

import type { PrismaTransactionCallback } from './PrismaTransactionCallback.js';
import type { PrismaTransactionOptions } from './PrismaTransactionOptions.js';

export interface PrismaClient<
  // oxlint-disable-next-line typescript/no-explicit-any
  TTransactionClient = any,
  TOptions = PrismaTransactionOptions,
> {
  transaction<TResult>(
    callback: PrismaTransactionCallback<TTransactionClient, TResult>,
    options?: TOptions,
  ): Promise<TResult>;
}

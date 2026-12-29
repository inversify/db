export type PrismaTransactionCallback<TTransactionClient, TResult> = (
  transactionClient: TTransactionClient,
) => PromiseLike<TResult>;

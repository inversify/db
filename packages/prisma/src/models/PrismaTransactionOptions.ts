export interface PrismaTransactionOptions {
  // oxlint-disable-next-line typescript/no-explicit-any
  readonly isolationLevel?: any;
  readonly timeout?: number | null | undefined;
}

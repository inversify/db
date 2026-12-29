export interface PrismaClient {
  transaction<T>(
    // oxlint-disable-next-line typescript/no-explicit-any
    fn: (transaction: any) => PromiseLike<T>,
    options?: {
      // oxlint-disable-next-line typescript/no-explicit-any
      isolationLevel?: any;
      timeout?: number | null | undefined;
    },
  ): Promise<T>;
}

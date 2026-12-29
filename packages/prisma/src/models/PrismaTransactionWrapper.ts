import { InversifyPrismaError } from './InversifyPrismaError.js';
import { InversifyPrismaErrorKind } from './InversifyPrismaErrorKind.js';
import type { PrismaClient } from './PrismaClient.js';
import type { PrismaClientTransactionOptions } from './PrismaClientTransactionOptions.js';
import type { PrismaTransactionClient } from './PrismaTransactionClient.js';
import type { TransactionWrapper } from './TransactionWrapper.js';

type Properties<TTransactionClient> = [
  Promise<void>,
  TTransactionClient,
  () => void,
  (reason: unknown) => void,
];

const isPrismaTransactionWrapperSymbol: unique symbol = Symbol.for(
  '@academyjs/backend-db/PrismaTransactionWrapper',
);

export class PrismaTransactionWrapper<
  TClient extends PrismaClient,
  TTransactionClient = PrismaTransactionClient<TClient>,
> implements TransactionWrapper<Promise<TTransactionClient>> {
  public readonly [isPrismaTransactionWrapperSymbol]: true;
  #isCommitted: boolean;
  readonly #propertiesPromise: Promise<Properties<TTransactionClient>>;

  constructor(
    client: TClient,
    options?: PrismaClientTransactionOptions<TClient>,
  ) {
    this[isPrismaTransactionWrapperSymbol] = true;
    this.#isCommitted = false;
    this.#propertiesPromise = this.#getProperties(client, options);
    // Errors are reported by the methods awaiting this promise. Without this
    // handler, an error raised before any of them is called is unhandled.
    this.#propertiesPromise.catch(() => undefined);
  }

  public static is<TTransactionClient>(
    value: unknown,
    // oxlint-disable-next-line typescript/no-explicit-any
  ): value is PrismaTransactionWrapper<any, TTransactionClient> {
    return (
      typeof value === 'object' &&
      value !== null &&
      // oxlint-disable-next-line typescript/no-explicit-any
      (value as Partial<PrismaTransactionWrapper<any, TTransactionClient>>)[
        isPrismaTransactionWrapperSymbol
      ] === true
    );
  }

  public async tryCommit(): Promise<void> {
    const [transactionPromise, , resolve]: Properties<TTransactionClient> =
      await this.#propertiesPromise;

    resolve();
    this.#isCommitted = true;

    await transactionPromise;
  }

  public async rollback(): Promise<void> {
    const [transactionPromise, , , reject]: Properties<TTransactionClient> =
      await this.#propertiesPromise;

    reject(
      new InversifyPrismaError(
        InversifyPrismaErrorKind.transactionRollback,
        'Transaction rolled back',
      ),
    );

    await transactionPromise;
  }

  public async unwrap(): Promise<TTransactionClient> {
    const [, txClient]: Properties<TTransactionClient> =
      await this.#propertiesPromise;

    return txClient;
  }

  public async [Symbol.asyncDispose](): Promise<void> {
    if (!this.#isCommitted) {
      await this.rollback();
    }
  }

  async #getProperties(
    client: TClient,
    options: PrismaClientTransactionOptions<TClient> | undefined,
  ): Promise<
    [Promise<void>, TTransactionClient, () => void, (reason: unknown) => void]
  > {
    return new Promise(
      (
        resolve: (
          value: [
            Promise<void>,
            TTransactionClient,
            () => void,
            (reason: unknown) => void,
          ],
        ) => void,
        reject: (reason: unknown) => void,
      ) => {
        const transactionPromise: Promise<void> = client.transaction(
          async (transaction: TTransactionClient): Promise<void> => {
            const innerPromise: Promise<void> = new Promise(
              (
                innerResolve: () => void,
                innerReject: (reason: unknown) => void,
              ) => {
                resolve([
                  transactionPromise,
                  transaction,
                  innerResolve,
                  innerReject,
                ]);
              },
            );

            return innerPromise;
          },
          options,
        );

        // The transaction might be rejected before its callback is called (the
        // connection fails) or while the callback is pending (it times out).
        transactionPromise.catch(reject);
      },
    );
  }
}

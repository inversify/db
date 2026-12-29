import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { execSync } from 'node:child_process';

import { faker } from '@faker-js/faker';
import type { SqliteClient } from '@prisma/orm-sqlite/runtime';

import { buildSqliteClient } from '../sqlite/buildSqliteClient.js';
import type { Contract } from '../sqlite/generated/contract.d.js';
import { InversifyPrismaError } from './InversifyPrismaError.js';
import { InversifyPrismaErrorKind } from './InversifyPrismaErrorKind.js';
import type { PrismaTransactionClient } from './PrismaTransactionClient.js';
import { PrismaTransactionWrapper } from './PrismaTransactionWrapper.js';

type Client = SqliteClient<Contract>;

interface UserData {
  email: string;
  name: string;
}

function buildUserData(): UserData {
  return {
    email: faker.string.uuid(),
    name: faker.person.fullName(),
  };
}

async function captureError(fn: () => Promise<unknown>): Promise<unknown> {
  try {
    await fn();
  } catch (error: unknown) {
    return error;
  }

  return undefined;
}

describe(PrismaTransactionWrapper, () => {
  let client: Client;

  beforeAll(() => {
    execSync(
      'pnpm exec prisma db init --no-advance-ref --config=./src/sqlite/prisma.config.ts',
      {
        stdio: 'inherit',
      },
    );

    client = buildSqliteClient('./src/sqlite/dev.db');
  });

  afterAll(async () => {
    await client.close();
  });

  describe('.tryCommit', () => {
    describe('having a transaction with a created user', () => {
      describe('when called', () => {
        let userData: UserData;

        let userInTransaction: unknown;
        let userBeforeCommit: unknown;
        let userAfterCommit: unknown;

        beforeAll(async () => {
          userData = buildUserData();

          await using transactionWrapper: PrismaTransactionWrapper<Client> =
            new PrismaTransactionWrapper(client);
          const transaction: PrismaTransactionClient<Client> =
            await transactionWrapper.unwrap();

          await transaction.orm.User.create(userData);

          userInTransaction = await transaction.orm.User.where({
            email: userData.email,
          }).first();
          userBeforeCommit = await client.orm.User.where({
            email: userData.email,
          }).first();

          await transactionWrapper.tryCommit();

          userAfterCommit = await client.orm.User.where({
            email: userData.email,
          }).first();
        });

        it('should find the user in the transaction', () => {
          expect(userInTransaction).toStrictEqual(
            expect.objectContaining(userData),
          );
        });

        it('should not find the user out of the transaction before the commit', () => {
          expect(userBeforeCommit).toBeNull();
        });

        it('should find the user after the commit', () => {
          expect(userAfterCommit).toStrictEqual(
            expect.objectContaining(userData),
          );
        });
      });
    });

    describe('having a transaction with an exceeded timeout', () => {
      describe('when called', () => {
        let userData: UserData;

        let result: unknown;
        let user: unknown;

        beforeAll(async () => {
          userData = buildUserData();

          const timeoutMs: number = 50;

          const transactionWrapper: PrismaTransactionWrapper<Client> =
            new PrismaTransactionWrapper(client, { timeout: timeoutMs });
          const transaction: PrismaTransactionClient<Client> =
            await transactionWrapper.unwrap();

          await transaction.orm.User.create(userData);

          await new Promise((resolve: (value: unknown) => void) =>
            setTimeout(resolve, timeoutMs * 4),
          );

          result = await captureError(async () =>
            transactionWrapper.tryCommit(),
          );

          user = await client.orm.User.where({
            email: userData.email,
          }).first();
        });

        it('should throw an Error', () => {
          expect(result).toStrictEqual(
            expect.objectContaining({ code: 'RUNTIME.TRANSACTION_TIMEOUT' }),
          );
        });

        it('should not persist the user', () => {
          expect(user).toBeNull();
        });
      });
    });

    describe('having a nested transaction', () => {
      describe('when called, and the outer transaction is rolled back', () => {
        let userData: UserData;

        let userInOuterTransaction: unknown;
        let userAfterRollback: unknown;

        beforeAll(async () => {
          userData = buildUserData();

          const outerWrapper: PrismaTransactionWrapper<Client> =
            new PrismaTransactionWrapper(client);
          const outerTransaction: PrismaTransactionClient<Client> =
            await outerWrapper.unwrap();

          const innerWrapper: PrismaTransactionWrapper<
            PrismaTransactionClient<Client>
          > = new PrismaTransactionWrapper(outerTransaction);

          await (await innerWrapper.unwrap()).orm.User.create(userData);
          await innerWrapper.tryCommit();

          userInOuterTransaction = await outerTransaction.orm.User.where({
            email: userData.email,
          }).first();

          await captureError(async () => outerWrapper.rollback());

          userAfterRollback = await client.orm.User.where({
            email: userData.email,
          }).first();
        });

        it('should find the user in the outer transaction', () => {
          expect(userInOuterTransaction).toStrictEqual(
            expect.objectContaining(userData),
          );
        });

        it('should not persist the user', () => {
          expect(userAfterRollback).toBeNull();
        });
      });
    });
  });

  describe.each<
    [string, (wrapper: PrismaTransactionWrapper<Client>) => Promise<void>]
  >([
    [
      '.rollback',
      async (wrapper: PrismaTransactionWrapper<Client>): Promise<void> =>
        wrapper.rollback(),
    ],
    [
      '[Symbol.asyncDispose]',
      async (wrapper: PrismaTransactionWrapper<Client>): Promise<void> =>
        wrapper[Symbol.asyncDispose](),
    ],
  ])(
    '%s',
    (
      _: string,
      settle: (wrapper: PrismaTransactionWrapper<Client>) => Promise<void>,
    ) => {
      describe('having a non committed transaction with a created user', () => {
        describe('when called', () => {
          let result: unknown;
          let user: unknown;

          beforeAll(async () => {
            const userData: UserData = buildUserData();

            const transactionWrapper: PrismaTransactionWrapper<Client> =
              new PrismaTransactionWrapper(client);

            await (await transactionWrapper.unwrap()).orm.User.create(userData);

            result = await captureError(async () => settle(transactionWrapper));

            user = await client.orm.User.where({
              email: userData.email,
            }).first();
          });

          it('should throw an InversifyPrismaError', () => {
            expect(
              InversifyPrismaError.isErrorOfKind(
                result,
                InversifyPrismaErrorKind.transactionRollback,
              ),
            ).toBe(true);
          });

          it('should not persist the user', () => {
            expect(user).toBeNull();
          });
        });
      });
    },
  );

  describe('.unwrap', () => {
    describe('having a client unable to connect', () => {
      describe('when called', () => {
        let result: unknown;

        beforeAll(async () => {
          const transactionWrapper: PrismaTransactionWrapper<Client> =
            new PrismaTransactionWrapper(
              buildSqliteClient('./src/sqlite/missing/dev.db'),
            );

          result = await captureError(async () => transactionWrapper.unwrap());
        });

        it('should throw an Error', () => {
          expect(result).toBeInstanceOf(Error);
        });
      });
    });
  });
});

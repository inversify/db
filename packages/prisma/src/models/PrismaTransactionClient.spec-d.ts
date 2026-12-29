import { describe, expectTypeOf, it } from 'vitest';

import type {
  SqliteClient,
  SqliteTransactionContext,
} from '@prisma/orm-sqlite/runtime';

import type { Contract } from '../sqlite/generated/contract.d.js';
import type { PrismaTransactionClient } from './PrismaTransactionClient.js';

describe('PrismaTransactionClient type', () => {
  describe('having a client', () => {
    it('should be the client of its transactions', () => {
      expectTypeOf<
        PrismaTransactionClient<SqliteClient<Contract>>
      >().toEqualTypeOf<SqliteTransactionContext<Contract>>();
    });
  });

  describe('having a transaction client', () => {
    it('should be the client of its nested transactions', () => {
      expectTypeOf<
        PrismaTransactionClient<SqliteTransactionContext<Contract>>
      >().toEqualTypeOf<SqliteTransactionContext<Contract>>();
    });
  });
});

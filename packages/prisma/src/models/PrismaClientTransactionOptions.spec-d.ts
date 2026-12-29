import { describe, expectTypeOf, it } from 'vitest';

import type {
  SqliteClient,
  SqliteTransactionContext,
  SqliteTransactionOptions,
} from '@prisma/orm-sqlite/runtime';

import type { Contract } from '../sqlite/generated/contract.d.js';
import type { PrismaClientTransactionOptions } from './PrismaClientTransactionOptions.js';

describe('PrismaClientTransactionOptions type', () => {
  describe('having a client', () => {
    it('should be the options of its transactions', () => {
      expectTypeOf<
        PrismaClientTransactionOptions<SqliteClient<Contract>>
      >().toEqualTypeOf<SqliteTransactionOptions>();
    });
  });

  describe('having a transaction client', () => {
    it('should be undefined', () => {
      expectTypeOf<
        PrismaClientTransactionOptions<SqliteTransactionContext<Contract>>
      >().toEqualTypeOf<undefined>();
    });
  });
});

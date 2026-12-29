import sqlite, { type SqliteClient } from '@prisma/orm-sqlite/runtime';
import { contractFromJson } from '@prisma/orm-sqlite/static';

import type { Contract } from './generated/contract.d.js';
import contractJson from './generated/contract.json' with { type: 'json' };

export function buildSqliteClient(path: string): SqliteClient<Contract> {
  return sqlite({
    contract: contractFromJson<Contract>(contractJson),
    path,
  });
}

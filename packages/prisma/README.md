# @inversifyjs/prisma

Inversify modules for [Prisma](https://www.prisma.io).

| `@inversifyjs/prisma` | Prisma |
| --------------------- | ------ |
| `2.x`                 | 8      |
| `1.x`                 | 7      |

## Getting started

```ts
import {
  injectPrismaClient,
  PrismaContainerModule,
} from '@inversifyjs/prisma';
import postgres, { type PostgresClient } from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import { Container, injectable } from 'inversify';

import type { Contract } from './prisma/contract.d.js';
import contractJson from './prisma/contract.json' with { type: 'json' };

@injectable()
class UserService {
  constructor(
    @injectPrismaClient
    private readonly client: PostgresClient<Contract>,
  ) {}

  public async countUsers(): Promise<number> {
    const { total } = await this.client.orm.public.User.aggregate(
      (aggregate) => ({ total: aggregate.count() }),
    );

    return total;
  }
}

const container: Container = new Container();

container.load(
  new PrismaContainerModule({
    client: {
      build: (options: { url: string }) =>
        postgres({
          contract: contractFromJson<Contract>(contractJson),
          url: options.url,
        }),
    },
    options: {
      value: { url: process.env['DATABASE_URL'] as string },
    },
  }),
);
```

## Transactions

`PrismaTransactionWrapper` holds a transaction open until it is committed or rolled back, so it can be shared among several services:

```ts
await using transactionWrapper = new PrismaTransactionWrapper(client, {
  timeout: 5000,
});

const transaction = await transactionWrapper.unwrap();

await transaction.orm.public.User.create({ email: 'jane@inversify.io' });

await transactionWrapper.tryCommit();
```

A transaction which is not committed is rolled back once disposed. Rolling back a transaction throws an `InversifyPrismaError` of kind `InversifyPrismaErrorKind.transactionRollback`.

Use `PrismaTransactionClient<typeof client>` as the type of the unwrapped transaction.

### Timeouts

Prisma 8 transactions have no default timeout. A transaction which is never committed, rolled back or disposed keeps its connection and its locks until the process ends. Always settle your transactions, and set a `timeout` in milliseconds as a safety net, either in the wrapper options, as in the example above, or for every transaction of a client:

```ts
const client = postgres({
  contract,
  transactionOptions: { timeout: 5000 },
  url: process.env['DATABASE_URL'] as string,
});
```

Nested transactions, the ones created from a transaction client, have no options of their own. The timeout of the outer transaction applies to them.

## Migrating from v1

Replace `adapter` and `PrismaClient` with `client.build`:

```diff
 new PrismaContainerModule({
-  adapter: {
-    build: (options: { connectionString: string }) => new PrismaPg(options),
-  },
+  client: {
+    build: (options: { connectionString: string }) =>
+      postgres({ contract, url: options.connectionString }),
+  },
   options: {
     value: { connectionString: process.env['DATABASE_URL'] as string },
   },
-  PrismaClient,
 })
```

`PrismaTransactionWrapper` keeps its API. Its options are the ones of the Prisma 8 `transaction` method: `isolationLevel` and `timeout`. There is no `maxWait` option.

Prisma 7 rolled back transactions after 5 seconds by default. Prisma 8 does not, so set `timeout` to `5000` to keep that behavior. See [Timeouts](#timeouts).

# @inversifyjs/apollo-core

## 2.0.0

### Major Changes

- Updated package to support Prisma 8. Prisma 7 is no longer supported, keep using `@inversifyjs/prisma@1` with it.
- Updated `PrismaContainerModuleOptions` with `client.build`, a function that builds the Prisma client. It replaces `adapter` and `PrismaClient`, since Prisma 8 has neither driver adapters nor a `PrismaClient` class.
- Updated `PrismaTransactionWrapper` to rely on the Prisma 8 `transaction` method instead of `$transaction`. The `maxWait` option is no longer available.
- Updated `PrismaTransactionWrapper` transactions to have no default timeout, since Prisma 8 does not provide one. Prisma 7 rolled them back after 5 seconds. Set the `timeout` option, or `transactionOptions.timeout` in the Prisma client, to keep that behavior.
- Updated `PrismaTransactionWrapper` with a default `TTransactionClient`, inferred from `TClient`.
- Updated `PrismaTransactionWrapper` to report transaction errors raised before the transaction is settled, such as connection errors and timeouts, when any of its methods is called.
- Added `PrismaTransactionClient`.

## 1.1.0

### Minor Changes

- Updated `PrismaContainerModule` to bind the PrismaClient to the `injectPrismaClient` service identifier when `options.value` is provided. It was bound to the `PrismaClient` class instead, so `injectPrismaClient` could not resolve it.
- Updated `PrismaContainerModuleOptions` with an optional `options.clientServiceIdentifier`, so the PrismaClient can be bound to a custom service identifier. Use it to register several clients, one per database, in the same container.

### Patch Changes

- Updated npm config with trusted publisher

## 1.0.0

### Major Changes

- Added `injectPrismaClient`
- Added `PrismaContainerModule`
- Added `PrismaContainerModuleOptions`
- Added `InversifyPrismaError`
- Added `InversifyPrismaErrorKind`
- Added `PrismaTransactionWrapper`

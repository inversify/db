# @inversifyjs/apollo-core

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

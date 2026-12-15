---
"@inversifyjs/prisma": minor
---

- Updated `PrismaContainerModule` to bind the PrismaClient to the `injectPrismaClient` service identifier when `options.value` is provided. It was bound to the `PrismaClient` class instead, so `injectPrismaClient` could not resolve it.
- Updated `PrismaContainerModuleOptions` with an optional `options.clientServiceIdentifier`, so the PrismaClient can be bound to a custom service identifier. Use it to register several clients, one per database, in the same container.

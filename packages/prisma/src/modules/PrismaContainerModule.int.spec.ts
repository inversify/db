import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { SqliteClient } from '@prisma/orm-sqlite/runtime';
import {
  Container,
  type ContainerModule,
  injectable,
  type ServiceIdentifier,
} from 'inversify';

import { injectPrismaClient } from '../decorators/injectPrismaClient.js';
import { buildSqliteClient } from '../sqlite/buildSqliteClient.js';
import type { Contract } from '../sqlite/generated/contract.d.js';
import { PrismaContainerModule } from './PrismaContainerModule.js';

interface ClientOptions {
  path: string;
}

const pathServiceIdentifier: ServiceIdentifier<string> = Symbol.for('path');

@injectable()
class ClientConsumer {
  constructor(
    @injectPrismaClient
    public readonly client: SqliteClient<Contract>,
  ) {}
}

describe(PrismaContainerModule, () => {
  describe.each<[string, () => ContainerModule]>([
    [
      'value options',
      () =>
        new PrismaContainerModule({
          client: {
            build: ({ path }: ClientOptions) => buildSqliteClient(path),
          },
          options: { value: { path: ':memory:' } },
        }),
    ],
    [
      'factory options',
      () =>
        new PrismaContainerModule({
          client: {
            build: ({ path }: ClientOptions) => buildSqliteClient(path),
          },
          options: {
            factory: async (path: string): Promise<ClientOptions> => ({ path }),
            params: [pathServiceIdentifier],
          },
        }),
    ],
  ])(
    'having a container with a module with %s',
    (_: string, buildModule: () => ContainerModule) => {
      describe('when a service with an injected client is resolved', () => {
        let result: ClientConsumer;

        beforeAll(async () => {
          const container: Container = new Container();

          container.bind(pathServiceIdentifier).toConstantValue(':memory:');
          container.load(buildModule());
          container.bind(ClientConsumer).toSelf();

          result = await container.getAsync(ClientConsumer);
        });

        afterAll(async () => {
          await result.client.close();
        });

        it('should inject a connectable client', async () => {
          await expect(result.client.connect()).resolves.toBeDefined();
        });
      });
    },
  );
});

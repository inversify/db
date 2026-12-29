import {
  ContainerModule,
  type ContainerModuleLoadOptions,
  type MapToResolvedValueInjectOptions,
  type ServiceIdentifier,
} from 'inversify';

import { prismaClientServiceIdentifier } from '../models/prismaClientServiceIdentifier.js';

interface BasePrismaContainerModuleClientOptions {
  /**
   * Service identifier the Prisma client is bound to.
   * Defaults to the identifier used by `injectPrismaClient`.
   */
  readonly clientServiceIdentifier?: ServiceIdentifier | undefined;
}

interface PrismaContainerModuleValueClientOptions<
  TOptions,
> extends BasePrismaContainerModuleClientOptions {
  readonly value: TOptions;
}

interface PrismaContainerModuleFactoryClientOptions<
  TOptions,
  TFactory extends (
    // oxlint-disable-next-line typescript/no-explicit-any
    ...args: any[]
  ) => TOptions | Promise<TOptions>,
> extends BasePrismaContainerModuleClientOptions {
  readonly factory: TFactory;
  readonly params: MapToResolvedValueInjectOptions<Parameters<TFactory>>;
}

export interface PrismaContainerModuleOptions<
  TOptions,
  TFactory extends (
    // oxlint-disable-next-line typescript/no-explicit-any
    ...args: any[]
  ) => TOptions | Promise<TOptions>,
> {
  readonly client: {
    /**
     * Builds the Prisma client, such as the one returned by the default export
     * of `@prisma/orm-postgres/runtime`.
     */
    build: (options: TOptions) => object;
  };
  readonly options:
    | PrismaContainerModuleValueClientOptions<TOptions>
    | PrismaContainerModuleFactoryClientOptions<TOptions, TFactory>;
}

function bindPrismaClientAsResolvedValue<
  TOptions,
  // oxlint-disable-next-line typescript/no-explicit-any
  TFactory extends (...args: any[]) => TOptions | Promise<TOptions>,
>(
  options: ContainerModuleLoadOptions,
  serviceIdentifier: ServiceIdentifier,
  buildClient: (options: TOptions) => object,
  factory: TFactory,
  params: MapToResolvedValueInjectOptions<Parameters<TFactory>>,
): void {
  options
    .bind(serviceIdentifier)
    .toResolvedValue(
      async (...args: Parameters<TFactory>) =>
        buildClient(await factory(...args)),
      params,
    );
}

export class PrismaContainerModule<
  TOptions,
  // oxlint-disable-next-line typescript/no-explicit-any
  TFactory extends (...args: any[]) => TOptions | Promise<TOptions>,
> extends ContainerModule {
  constructor(
    prismaContainerModuleOptions: PrismaContainerModuleOptions<
      TOptions,
      TFactory
    >,
  ) {
    super((options: ContainerModuleLoadOptions) => {
      const clientOptions:
        | PrismaContainerModuleValueClientOptions<TOptions>
        | PrismaContainerModuleFactoryClientOptions<TOptions, TFactory> =
        prismaContainerModuleOptions.options;

      const serviceIdentifier: ServiceIdentifier =
        clientOptions.clientServiceIdentifier ?? prismaClientServiceIdentifier;

      if ('value' in clientOptions) {
        options
          .bind(serviceIdentifier)
          .toConstantValue(
            prismaContainerModuleOptions.client.build(clientOptions.value),
          );
      } else {
        bindPrismaClientAsResolvedValue(
          options,
          serviceIdentifier,
          prismaContainerModuleOptions.client.build,
          clientOptions.factory,
          clientOptions.params,
        );
      }
    });
  }
}

import type { SqlDriverAdapterFactory } from '@prisma/driver-adapter-utils';
import {
  ContainerModule,
  type ContainerModuleLoadOptions,
  type MapToResolvedValueInjectOptions,
  type Newable,
  type ServiceIdentifier,
} from 'inversify';

import { prismaClientServiceIdentifier } from '../models/prismaClientServiceIdentifier.js';

// oxlint-disable-next-line typescript/no-explicit-any
type PrismaClientType = Newable<any, any[]>;

interface BasePrismaContainerModuleClientOptions {
  /**
   * Service identifier the PrismaClient is bound to.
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
  readonly adapter: {
    build: (options: TOptions) => SqlDriverAdapterFactory;
  };
  readonly options:
    | PrismaContainerModuleValueClientOptions<TOptions>
    | PrismaContainerModuleFactoryClientOptions<TOptions, TFactory>;
  readonly PrismaClient: PrismaClientType;
}

function bindPrismaClientAsResolvedValue<
  TOptions,
  // oxlint-disable-next-line typescript/no-explicit-any
  TFactory extends (...args: any[]) => TOptions | Promise<TOptions>,
>(
  options: ContainerModuleLoadOptions,
  serviceIdentifier: ServiceIdentifier,
  buildAdapter: (options: TOptions) => SqlDriverAdapterFactory,
  factory: TFactory,
  params: MapToResolvedValueInjectOptions<Parameters<TFactory>>,
  prismaClientType: PrismaClientType,
): void {
  options
    .bind(serviceIdentifier)
    .toResolvedValue(async (...args: Parameters<TFactory>) => {
      const options: TOptions = await factory(...args);

      return new prismaClientType({
        adapter: buildAdapter(options),
      });
    }, params);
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
        options.bind(serviceIdentifier).toConstantValue(
          new prismaContainerModuleOptions.PrismaClient({
            adapter: prismaContainerModuleOptions.adapter.build(
              clientOptions.value,
            ),
          }),
        );
      } else {
        bindPrismaClientAsResolvedValue(
          options,
          serviceIdentifier,
          prismaContainerModuleOptions.adapter.build,
          clientOptions.factory,
          clientOptions.params,
          prismaContainerModuleOptions.PrismaClient,
        );
      }
    });
  }
}

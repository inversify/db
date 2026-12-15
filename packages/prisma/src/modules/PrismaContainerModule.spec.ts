import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
  type Mock,
  type Mocked,
  vitest,
} from 'vitest';

import type { SqlDriverAdapterFactory } from '@prisma/driver-adapter-utils';
import type {
  BindToFluentSyntax,
  ContainerModuleLoadOptions,
  ServiceIdentifier,
} from 'inversify';

import { prismaClientServiceIdentifier } from '../models/prismaClientServiceIdentifier.js';
import { PrismaContainerModule } from './PrismaContainerModule.js';

interface OptionsFixture {
  url: string;
}

class PrismaClientFixture {
  constructor(public readonly clientOptions: unknown) {}
}

describe(PrismaContainerModule, () => {
  let adapterFixture: SqlDriverAdapterFactory;
  let buildAdapterMock: Mock<
    (options: OptionsFixture) => SqlDriverAdapterFactory
  >;
  let bindToFluentSyntaxMock: Mocked<BindToFluentSyntax<unknown>>;
  let containerModuleLoadOptionsMock: Mocked<ContainerModuleLoadOptions>;

  beforeAll(() => {
    adapterFixture = Symbol() as unknown as SqlDriverAdapterFactory;
    buildAdapterMock = vitest.fn();
    bindToFluentSyntaxMock = {
      toConstantValue: vitest.fn(),
      toResolvedValue: vitest.fn(),
    } as unknown as Mocked<BindToFluentSyntax<unknown>>;
    containerModuleLoadOptionsMock = {
      bind: vitest.fn(),
    } as Partial<
      Mocked<ContainerModuleLoadOptions>
    > as Mocked<ContainerModuleLoadOptions>;
  });

  describe('.load', () => {
    describe.each<[string, ServiceIdentifier | undefined, ServiceIdentifier]>([
      [
        'value options without clientServiceIdentifier',
        undefined,
        prismaClientServiceIdentifier,
      ],
      [
        'value options with clientServiceIdentifier',
        Symbol.for('custom-client'),
        Symbol.for('custom-client'),
      ],
    ])(
      'having %s',
      (
        _: string,
        clientServiceIdentifierFixture: ServiceIdentifier | undefined,
        expectedServiceIdentifier: ServiceIdentifier,
      ) => {
        let optionsFixture: OptionsFixture;
        let prismaContainerModule: PrismaContainerModule<
          OptionsFixture,
          () => OptionsFixture
        >;

        beforeAll(() => {
          optionsFixture = { url: 'file:./dev.db' };

          prismaContainerModule = new PrismaContainerModule({
            adapter: { build: buildAdapterMock },
            options: {
              clientServiceIdentifier: clientServiceIdentifierFixture,
              value: optionsFixture,
            },
            PrismaClient: PrismaClientFixture,
          });
        });

        describe('when called', () => {
          let result: unknown;

          beforeAll(async () => {
            buildAdapterMock.mockReturnValueOnce(adapterFixture);
            containerModuleLoadOptionsMock.bind.mockReturnValueOnce(
              bindToFluentSyntaxMock,
            );

            result = await prismaContainerModule.load(
              containerModuleLoadOptionsMock,
            );
          });

          afterAll(() => {
            vitest.clearAllMocks();
          });

          it('should call adapter.build()', () => {
            expect(buildAdapterMock).toHaveBeenCalledTimes(1);
            expect(buildAdapterMock).toHaveBeenCalledWith(optionsFixture);
          });

          it('should call options.bind()', () => {
            expect(containerModuleLoadOptionsMock.bind).toHaveBeenCalledTimes(
              1,
            );
            expect(containerModuleLoadOptionsMock.bind).toHaveBeenCalledWith(
              expectedServiceIdentifier,
            );
          });

          it('should call bindToFluentSyntax.toConstantValue()', () => {
            expect(
              bindToFluentSyntaxMock.toConstantValue,
            ).toHaveBeenCalledTimes(1);
            expect(bindToFluentSyntaxMock.toConstantValue).toHaveBeenCalledWith(
              new PrismaClientFixture({ adapter: adapterFixture }),
            );
          });

          it('should return undefined', () => {
            expect(result).toBeUndefined();
          });
        });
      },
    );

    describe.each<[string, ServiceIdentifier | undefined, ServiceIdentifier]>([
      [
        'factory options without clientServiceIdentifier',
        undefined,
        prismaClientServiceIdentifier,
      ],
      [
        'factory options with clientServiceIdentifier',
        Symbol.for('custom-client'),
        Symbol.for('custom-client'),
      ],
    ])(
      'having %s',
      (
        _: string,
        clientServiceIdentifierFixture: ServiceIdentifier | undefined,
        expectedServiceIdentifier: ServiceIdentifier,
      ) => {
        let factoryMock: Mock<(url: string) => Promise<OptionsFixture>>;
        let paramsFixture: [ServiceIdentifier<string>];
        let prismaContainerModule: PrismaContainerModule<
          OptionsFixture,
          (url: string) => Promise<OptionsFixture>
        >;

        beforeAll(() => {
          factoryMock = vitest.fn();
          paramsFixture = [Symbol.for('url')];

          prismaContainerModule = new PrismaContainerModule({
            adapter: { build: buildAdapterMock },
            options: {
              clientServiceIdentifier: clientServiceIdentifierFixture,
              factory: factoryMock,
              params: paramsFixture,
            },
            PrismaClient: PrismaClientFixture,
          });
        });

        describe('when called', () => {
          let result: unknown;

          beforeAll(async () => {
            containerModuleLoadOptionsMock.bind.mockReturnValueOnce(
              bindToFluentSyntaxMock,
            );

            result = await prismaContainerModule.load(
              containerModuleLoadOptionsMock,
            );
          });

          afterAll(() => {
            vitest.clearAllMocks();
          });

          it('should call options.bind()', () => {
            expect(containerModuleLoadOptionsMock.bind).toHaveBeenCalledTimes(
              1,
            );
            expect(containerModuleLoadOptionsMock.bind).toHaveBeenCalledWith(
              expectedServiceIdentifier,
            );
          });

          it('should call bindToFluentSyntax.toResolvedValue()', () => {
            expect(
              bindToFluentSyntaxMock.toResolvedValue,
            ).toHaveBeenCalledTimes(1);
            expect(bindToFluentSyntaxMock.toResolvedValue).toHaveBeenCalledWith(
              expect.any(Function),
              paramsFixture,
            );
          });

          it('should return undefined', () => {
            expect(result).toBeUndefined();
          });
        });

        describe('when called, and the resolved value factory is called', () => {
          let urlFixture: string;
          let optionsFixture: OptionsFixture;

          let result: unknown;

          beforeAll(async () => {
            urlFixture = 'file:./dev.db';
            optionsFixture = { url: urlFixture };

            buildAdapterMock.mockReturnValueOnce(adapterFixture);
            containerModuleLoadOptionsMock.bind.mockReturnValueOnce(
              bindToFluentSyntaxMock,
            );
            factoryMock.mockResolvedValueOnce(optionsFixture);

            await prismaContainerModule.load(containerModuleLoadOptionsMock);

            const resolvedValueFactory: (url: string) => Promise<unknown> =
              bindToFluentSyntaxMock.toResolvedValue.mock.calls[0]?.[0] as (
                url: string,
              ) => Promise<unknown>;

            result = await resolvedValueFactory(urlFixture);
          });

          afterAll(() => {
            vitest.clearAllMocks();
          });

          it('should call factory()', () => {
            expect(factoryMock).toHaveBeenCalledTimes(1);
            expect(factoryMock).toHaveBeenCalledWith(urlFixture);
          });

          it('should call adapter.build()', () => {
            expect(buildAdapterMock).toHaveBeenCalledTimes(1);
            expect(buildAdapterMock).toHaveBeenCalledWith(optionsFixture);
          });

          it('should return a PrismaClient', () => {
            expect(result).toStrictEqual(
              new PrismaClientFixture({ adapter: adapterFixture }),
            );
          });
        });
      },
    );
  });
});

import { defineConfig } from '@prisma/orm-sqlite/config';
import { definePrismaConfig } from 'prisma/config';

const config: ReturnType<typeof definePrismaConfig> = definePrismaConfig({
  orm: defineConfig({
    contract: './contract.prisma',
    db: {
      connection: './src/sqlite/dev.db',
    },
    output: './generated',
  }),
});

export default config;

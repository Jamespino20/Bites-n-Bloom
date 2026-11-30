import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './contract.d.js';
import contractJson from './contract.json' with { type: 'json' };

export const contract = contractFromJson<Contract>(contractJson);

// NOTE: requires DATABASE_URL at import time. Vercel provides env at build;
// local dev reads sibol/.env. Never commit .env.
export const db = postgres({
  contract,
  url: process.env['DATABASE_URL']!,
});

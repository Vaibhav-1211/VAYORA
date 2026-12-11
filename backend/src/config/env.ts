import dotenv from 'dotenv';

dotenv.config();

export interface EnvConfig {
  PORT: number;
  MONGO_URI: string;
  JWT_SECRET: string;
  CORS_ORIGINS: string[];
  NODE_ENV: string;
  isProduction: boolean;
  isTest: boolean;
}

const REQUIRED_ENV_VARS = [
  'PORT',
  'MONGO_URI',
  'JWT_SECRET',
  'CORS_ORIGIN',
  'NODE_ENV',
] as const;

export function getEnvConfig(): EnvConfig {
  const missing = REQUIRED_ENV_VARS.filter((key) => {
    const val = process.env[key];
    return val === undefined || val.trim() === '';
  });

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(', ')}. ` +
        'Set them in backend/.env (see backend/.env.example) or in your hosting environment.'
    );
  }

  const port = Number(process.env.PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT "${process.env.PORT}". Expected an integer between 1 and 65535.`);
  }

  const corsOrigins = process.env.CORS_ORIGIN!
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (corsOrigins.length === 0) {
    throw new Error('CORS_ORIGIN must contain at least one valid origin (comma-separated).');
  }

  const nodeEnv = process.env.NODE_ENV!.trim();

  return {
    PORT: port,
    MONGO_URI: process.env.MONGO_URI!.trim(),
    JWT_SECRET: process.env.JWT_SECRET!.trim(),
    CORS_ORIGINS: corsOrigins,
    NODE_ENV: nodeEnv,
    isProduction: nodeEnv === 'production',
    isTest: nodeEnv === 'test',
  };
}

import dotenv from 'dotenv';

dotenv.config({ quiet: true });

export function allowedOrigins(env) {
  const configured = env.CORS_ORIGIN ?? (env.NODE_ENV === 'production' ? '' : 'http://localhost:5173');
  const origins = configured.split(',').map(value => value.trim());
  for (const origin of origins) {
    if (!URL.canParse(origin) || !/^https?:\/\//.test(origin) ||
        origin.includes('*') || new URL(origin).origin !== origin) {
      throw new Error('CORS_ORIGIN must list explicit HTTP(S) origins.');
    }
  }
  return origins;
}

export function validateEnvironment(env) {
  if (!/^mongodb(?:\+srv)?:\/\/\S+/.test(env.MONGODB_URI ?? '')) throw new Error('Configure MONGODB_URI.');
  if (Buffer.byteLength(env.JWT_SECRET?.trim() ?? '') < 32) throw new Error('Configure JWT_SECRET with at least 32 bytes.');
  const expiresIn = env.JWT_EXPIRES_IN || '7d';
  if (!/^[1-9]\d*[smhd]$/.test(expiresIn)) throw new Error('Use a positive JWT_EXPIRES_IN with s, m, h or d.');
  const port = Number(env.PORT ?? 5000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT.');
  allowedOrigins(env);
  return port;
}

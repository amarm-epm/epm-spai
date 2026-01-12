import { createClient, RedisClientType } from 'redis';
import { logger } from './logger';

let redisClient: RedisClientType | null = null;

// In-memory store as default fallback
class MemoryStore {
  private store = new Map<string, any>();
  private ttl = new Map<string, number>();

  async set(key: string, value: any, ttlSeconds?: number): Promise<void> {
    this.store.set(key, value);
    if (ttlSeconds) {
      this.ttl.set(key, Date.now() + ttlSeconds * 1000);
    }
  }

  async get(key: string): Promise<any> {
    const ttlTime = this.ttl.get(key);
    if (ttlTime && Date.now() > ttlTime) {
      this.store.delete(key);
      this.ttl.delete(key);
      return null;
    }
    return this.store.get(key) || null;
  }

  async del(key: string): Promise<void> {
    this.store.delete(key);
    this.ttl.delete(key);
  }

  async exists(key: string): Promise<boolean> {
    return this.store.has(key);
  }
}

const memoryStore = new MemoryStore();

// Default to in-memory store unless REDIS_URL is explicitly provided
const useMemoryStore = process.env.USE_MEMORY_STORE === 'true' || !process.env.REDIS_URL;

export const connectRedis = async (): Promise<RedisClientType | null> => {
  if (useMemoryStore) {
    logger.info('Using in-memory store instead of Redis (default)');
    return null;
  }

  if (redisClient) {
    return redisClient;
  }

  const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

  redisClient = createClient({
    url: redisUrl,
  });

  redisClient.on('error', (err) => {
    logger.error('Redis Client Error:', err);
  });

  redisClient.on('connect', () => {
    logger.info('Redis client connected');
  });

  redisClient.on('ready', () => {
    logger.info('Redis client ready');
  });

  await redisClient.connect();

  return redisClient;
};

export const getRedisClient = (): RedisClientType | MemoryStore => {
  if (useMemoryStore) {
    return memoryStore;
  }
  
  if (!redisClient) {
    throw new Error('Redis not initialized. Call connectRedis() first.');
  }
  return redisClient;
};
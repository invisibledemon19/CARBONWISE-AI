import { createClient } from 'redis';
import { logger } from '../utils/logger.js';

class CacheService {
  private client: ReturnType<typeof createClient> | null = null;
  private fallbackCache = new Map<string, { value: string; expiresAt: number }>();
  private isRedisConnected = false;

  constructor() {
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
    try {
      this.client = createClient({ url: redisUrl });
      
      this.client.on('error', (err) => {
        if (this.isRedisConnected) {
          logger.warn(`Redis Client Error: ${err.message}. Falling back to memory cache.`);
        }
        this.isRedisConnected = false;
      });

      this.client.on('connect', () => {
        logger.info('Connecting to Redis...');
      });

      this.client.on('ready', () => {
        this.isRedisConnected = true;
        logger.info('Redis Client connected and ready.');
      });

      this.client.connect().catch((err) => {
        logger.warn(`Could not connect to Redis: ${err.message}. Using in-memory fallback cache.`);
        this.client = null;
      });
    } catch (e) {
      logger.warn(`Redis initialization error. Using in-memory fallback cache.`);
      this.client = null;
    }
  }

  async get(key: string): Promise<string | null> {
    if (this.isRedisConnected && this.client) {
      try {
        return await this.client.get(key);
      } catch (e) {
        logger.error(`Redis get error: ${e}. Using memory fallback.`);
      }
    }
    
    // Fallback cache logic
    const cached = this.fallbackCache.get(key);
    if (!cached) return null;
    
    if (Date.now() > cached.expiresAt) {
      this.fallbackCache.delete(key);
      return null;
    }
    
    return cached.value;
  }

  async set(key: string, value: string, ttlSeconds: number = 3600): Promise<void> {
    if (this.isRedisConnected && this.client) {
      try {
        await this.client.set(key, value, { EX: ttlSeconds });
        return;
      } catch (e) {
        logger.error(`Redis set error: ${e}. Using memory fallback.`);
      }
    }
    
    // Fallback cache logic
    this.fallbackCache.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  async del(key: string): Promise<void> {
    if (this.isRedisConnected && this.client) {
      try {
        await this.client.del(key);
        return;
      } catch (e) {
        logger.error(`Redis del error: ${e}. Using memory fallback.`);
      }
    }
    this.fallbackCache.delete(key);
  }

  async incr(key: string): Promise<number> {
    if (this.isRedisConnected && this.client) {
      try {
        return await this.client.incr(key);
      } catch (e) {
        logger.error(`Redis incr error: ${e}. Using memory fallback.`);
      }
    }
    
    // Simple memory implementation for counters
    const cached = this.fallbackCache.get(key);
    let count = 0;
    if (cached) {
      count = parseInt(cached.value, 10) || 0;
    }
    count++;
    // Default rate limit TTL is 1 minute (60s)
    this.fallbackCache.set(key, {
      value: count.toString(),
      expiresAt: cached ? cached.expiresAt : Date.now() + 60 * 1000,
    });
    return count;
  }

  async expire(key: string, seconds: number): Promise<void> {
    if (this.isRedisConnected && this.client) {
      try {
        await this.client.expire(key, seconds);
        return;
      } catch (e) {
        logger.error(`Redis expire error: ${e}.`);
      }
    }
    
    const cached = this.fallbackCache.get(key);
    if (cached) {
      cached.expiresAt = Date.now() + seconds * 1000;
      this.fallbackCache.set(key, cached);
    }
  }
}

export const cache = new CacheService();

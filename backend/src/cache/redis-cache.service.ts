import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common'
import { Redis } from 'ioredis'

export type RedisConnectionStatus = 'CONNECTED' | 'FALLBACK'

interface MemoryCacheEntry {
  raw: string
  expiresAt?: number
}

@Injectable()
export class RedisCacheService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisCacheService.name)
  private client: Redis | null = null
  private isConnected = false
  private readonly memoryFallback = new Map<string, MemoryCacheEntry>()

  async onModuleInit(): Promise<void> {
    const redisUrl = process.env.REDIS_URL?.trim()
    if (!redisUrl) {
      this.logger.warn(
        'Redis Cache-Aside: REDIS_URL not configured. Operating in RAM FALLBACK mode.',
      )
      return
    }

    try {
      this.client = new Redis(redisUrl, {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        connectTimeout: 4000,
        commandTimeout: 3000,
        retryStrategy: (times: number) => Math.min(times * 1000, 15000),
      })

      this.client.on('ready', () => {
        if (!this.isConnected) {
          this.logger.log('🚀 Redis Cache-Aside layer CONNECTED.')
        }
        this.isConnected = true
      })

      this.client.on('error', (err: Error) => {
        if (this.isConnected) {
          this.logger.warn(
            `Redis connection degraded (${err.message}). Switching to RAM FALLBACK.`,
          )
        }
        this.isConnected = false
      })

      this.client.on('close', () => {
        this.isConnected = false
      })

      await this.client.connect()
    } catch (err) {
      this.isConnected = false
      this.logger.warn(
        `Redis initial connect failed (${(err as Error).message}). Operating in RAM FALLBACK mode.`,
      )
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.client) {
      await this.client.quit().catch(() => undefined)
    }
  }

  getStatus(): RedisConnectionStatus {
    return this.isConnected && this.client ? 'CONNECTED' : 'FALLBACK'
  }

  private readFromMemory(key: string): string | null {
    const entry = this.memoryFallback.get(key)
    if (!entry) return null
    if (entry.expiresAt && Date.now() > entry.expiresAt) {
      this.memoryFallback.delete(key)
      return null
    }
    return entry.raw
  }

  private writeToMemory(key: string, raw: string, ttlSeconds?: number): void {
    this.memoryFallback.set(key, {
      raw,
      expiresAt: ttlSeconds ? Date.now() + ttlSeconds * 1000 : undefined,
    })
  }

  async getJson<T>(key: string): Promise<T | null> {
    let raw: string | null = null

    if (this.client && this.isConnected) {
      try {
        raw = await this.client.get(key)
      } catch (err) {
        this.isConnected = false
        this.logger.warn(`Redis GET failed for "${key}": ${(err as Error).message}`)
      }
    }

    if (raw === null) {
      raw = this.readFromMemory(key)
    }

    if (!raw) return null

    try {
      return JSON.parse(raw) as T
    } catch {
      return null
    }
  }

  async setJson<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
    const raw = JSON.stringify(value)
    this.writeToMemory(key, raw, ttlSeconds)

    if (this.client && this.isConnected) {
      try {
        if (ttlSeconds && ttlSeconds > 0) {
          await this.client.set(key, raw, 'EX', ttlSeconds)
        } else {
          await this.client.set(key, raw)
        }
      } catch (err) {
        this.isConnected = false
        this.logger.warn(`Redis SET failed for "${key}": ${(err as Error).message}`)
      }
    }
  }

  async del(key: string): Promise<void> {
    this.memoryFallback.delete(key)

    if (this.client && this.isConnected) {
      try {
        await this.client.del(key)
      } catch (err) {
        this.isConnected = false
        this.logger.warn(`Redis DEL failed for "${key}": ${(err as Error).message}`)
      }
    }
  }

  async delByPrefix(prefix: string): Promise<void> {
    for (const key of this.memoryFallback.keys()) {
      if (key.startsWith(prefix)) {
        this.memoryFallback.delete(key)
      }
    }

    if (this.client && this.isConnected) {
      try {
        const keys = await this.client.keys(`${prefix}*`)
        if (keys.length > 0) {
          await this.client.del(...keys)
        }
      } catch (err) {
        this.isConnected = false
        this.logger.warn(
          `Redis DEL prefix failed for "${prefix}": ${(err as Error).message}`,
        )
      }
    }
  }

  async getNumber(key: string): Promise<number> {
    if (this.client && this.isConnected) {
      try {
        const val = await this.client.get(key)
        return val ? Number(val) || 0 : 0
      } catch (err) {
        this.isConnected = false
        this.logger.warn(`Redis GET number failed for "${key}": ${(err as Error).message}`)
      }
    }

    const fallbackRaw = this.readFromMemory(key)
    return fallbackRaw ? Number(fallbackRaw) || 0 : 0
  }

  async incrWithTtl(key: string, ttlSeconds: number): Promise<number> {
    if (this.client && this.isConnected) {
      try {
        const nextVal = await this.client.incr(key)
        if (nextVal === 1 && ttlSeconds > 0) {
          await this.client.expire(key, ttlSeconds)
        }
        this.writeToMemory(key, String(nextVal), ttlSeconds)
        return nextVal
      } catch (err) {
        this.isConnected = false
        this.logger.warn(`Redis INCR failed for "${key}": ${(err as Error).message}`)
      }
    }

    const current = Number(this.readFromMemory(key) || '0') || 0
    const nextVal = current + 1
    const existing = this.memoryFallback.get(key)
    this.memoryFallback.set(key, {
      raw: String(nextVal),
      expiresAt: existing?.expiresAt ?? Date.now() + ttlSeconds * 1000,
    })
    return nextVal
  }
}

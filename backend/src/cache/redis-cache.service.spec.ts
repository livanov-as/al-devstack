import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { RedisCacheService } from './redis-cache.service.js'

describe('RedisCacheService (Cache-Aside & Graceful Fallback)', () => {
  let cacheService: RedisCacheService

  beforeEach(async () => {
    delete process.env.REDIS_URL
    cacheService = new RedisCacheService()
    await cacheService.onModuleInit()
  })

  afterEach(async () => {
    vi.useRealTimers()
    await cacheService.onModuleDestroy()
  })

  it('operates in FALLBACK mode cleanly when REDIS_URL is not configured', () => {
    expect(cacheService.getStatus()).toBe('FALLBACK')
  })

  it('stores, retrieves, and expires JSON values in RAM fallback', async () => {
    vi.useFakeTimers()
    const baseTime = new Date('2026-12-07T12:00:00.000Z')
    vi.setSystemTime(baseTime)

    await cacheService.setJson('geo:stats:alice', { percentage: 85 }, 60)
    expect(await cacheService.getJson<{ percentage: number }>('geo:stats:alice')).toEqual({
      percentage: 85,
    })

    // Advance clock past 60s TTL
    vi.setSystemTime(new Date(baseTime.getTime() + 65 * 1000))
    expect(await cacheService.getJson('geo:stats:alice')).toBeNull()
  })

  it('deletes keys matching a prefix without affecting other namespaces', async () => {
    await cacheService.setJson('geo:stats:user1', { ok: true })
    await cacheService.setJson('geo:stats:user2', { ok: true })
    await cacheService.setJson('demo:snapshot:geo', { preserved: true })

    await cacheService.delByPrefix('geo:stats:')

    expect(await cacheService.getJson('geo:stats:user1')).toBeNull()
    expect(await cacheService.getJson('geo:stats:user2')).toBeNull()
    expect(await cacheService.getJson('demo:snapshot:geo')).toEqual({ preserved: true })
  })

  it('increments numeric quota counters atomically with TTL', async () => {
    const first = await cacheService.incrWithTtl('quota:ai:demo:guest1', 86400)
    const second = await cacheService.incrWithTtl('quota:ai:demo:guest1', 86400)

    expect(first).toBe(1)
    expect(second).toBe(2)
    expect(await cacheService.getNumber('quota:ai:demo:guest1')).toBe(2)
  })

  it('uses active Redis client when CONNECTED and degrades gracefully to FALLBACK on socket error', async () => {
    const mockRedisClient = {
      get: vi.fn().mockResolvedValueOnce(JSON.stringify({ percentage: 100 })),
      set: vi.fn().mockResolvedValue('OK'),
      quit: vi.fn().mockResolvedValue('OK'),
    }

    const internalService = cacheService as unknown as {
      client: typeof mockRedisClient
      isConnected: boolean
    }
    internalService.client = mockRedisClient
    internalService.isConnected = true

    expect(cacheService.getStatus()).toBe('CONNECTED')

    await cacheService.setJson('geo:stats:livanov-as', { percentage: 100 }, 3600)
    expect(mockRedisClient.set).toHaveBeenCalledWith(
      'geo:stats:livanov-as',
      JSON.stringify({ percentage: 100 }),
      'EX',
      3600,
    )

    const hit = await cacheService.getJson<{ percentage: number }>('geo:stats:livanov-as')
    expect(hit).toEqual({ percentage: 100 })
    expect(mockRedisClient.get).toHaveBeenCalledWith('geo:stats:livanov-as')

    // Simulate sudden Redis connection drop on next read -> graceful fallback to RAM
    mockRedisClient.get.mockRejectedValueOnce(new Error('ECONNRESET'))
    const fallbackHit = await cacheService.getJson<{ percentage: number }>('geo:stats:livanov-as')
    expect(fallbackHit).toEqual({ percentage: 100 })
    expect(cacheService.getStatus()).toBe('FALLBACK')
  })
})

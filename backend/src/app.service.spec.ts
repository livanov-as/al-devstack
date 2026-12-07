import { describe, it, expect, beforeEach, vi, type Mock } from 'vitest'
import type { Model } from 'mongoose'
import { AppService } from './app.service.js'
import { DemoTelemetryService } from './demo/demo-telemetry.service.js'
import type { ProgressGateway } from './progress/progress.gateway.js'
import type { AiService } from './ai/ai.service.js'
import type { CertificateDocument } from './schemas/certificate.schema.js'
import type { ProgressDocument } from './schemas/progress.schema.js'
import { UserRole, type UserDocument } from './schemas/user.schema.js'
import { RedisCacheService } from './cache/redis-cache.service.js'

interface MockCertModel {
  find: Mock
}

interface MockProgressModel {
  ensureIndexes: Mock
  aggregate: Mock
  deleteMany: Mock
}

interface MockUserModel {
  findOne: Mock
  updateOne: Mock
}

describe('AppService', () => {
  let appService: AppService
  let redisCache: RedisCacheService
  let demoTelemetryService: DemoTelemetryService
  let mockCertModel: MockCertModel
  let mockProgressModel: MockProgressModel
  let mockUserModel: MockUserModel
  let mockGateway: { notifyTelemetryUpdated: Mock }

  beforeEach(() => {
    redisCache = new RedisCacheService()
    demoTelemetryService = new DemoTelemetryService(redisCache)

    mockCertModel = {
      find: vi.fn().mockReturnValue({
        sort: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([]) }),
        lean: vi.fn().mockResolvedValue([]),
      }),
    }

    mockProgressModel = {
      ensureIndexes: vi.fn().mockResolvedValue(undefined),
      aggregate: vi.fn().mockResolvedValue([{}]),
      deleteMany: vi.fn().mockResolvedValue({ deletedCount: 15 }),
    }

    mockUserModel = {
      findOne: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          lean: vi.fn().mockResolvedValue({
            strictLessonProgress: false,
            isInitialSyncCompleted: true,
          }),
        }),
      }),
      updateOne: vi.fn().mockResolvedValue({ modifiedCount: 1 }),
    }

    mockGateway = {
      notifyTelemetryUpdated: vi.fn(),
    }

    const mockAiService = {
      enrichTaskMetadata: vi.fn().mockResolvedValue({ tags: ['JS'], difficulty: 3 }),
    }

    appService = new AppService(
      mockCertModel as unknown as Model<CertificateDocument>,
      mockProgressModel as unknown as Model<ProgressDocument>,
      mockUserModel as unknown as Model<UserDocument>,
      mockGateway as unknown as ProgressGateway,
      demoTelemetryService,
      redisCache,
      mockAiService as unknown as AiService,
    )
  })

  it('isolates DEMO_USER requests in RAM without querying MongoDB models', async () => {
    const result = await appService.getGeoStats('recruiter-tech-lead', UserRole.DEMO_USER)

    expect(result.data.regions.europe.percentage).toBe(100)
    expect(result.data.regions.africa.percentage).toBe(71)
    expect(mockProgressModel.aggregate).not.toHaveBeenCalled()
    expect(mockCertModel.find).not.toHaveBeenCalled()
  })

  it('calculates 100% for certified region when strictLessonProgress is false, and exact % when true', async () => {
    mockCertModel.find.mockReturnValue({
      lean: vi.fn().mockResolvedValue([{ slug: 'responsive-web-design-v9' }]),
    })
    mockProgressModel.aggregate.mockResolvedValue([
      { europe: [{ count: 155 }] },
    ])

    // 1. Default mode (strictLessonProgress = false): certificate locks Europe at 100%
    const normalRes = await appService.getGeoStats('alice-dev', UserRole.USER)
    expect(normalRes.cacheHit).toBe(false)
    expect(normalRes.data.regions.europe.percentage).toBe(100)
    expect(normalRes.data.regions.europe.hasCertificate).toBe(true)

    // Second call hits isolated RAM cache
    const cachedRes = await appService.getGeoStats('alice-dev', UserRole.USER)
    expect(cachedRes.cacheHit).toBe(true)

    // 2. Strict mode (strictLessonProgress = true): calculates 155 / 1552 = 10%
   await appService.evictUserGeoCache('alice-dev')
    mockUserModel.findOne.mockReturnValue({
      select: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue({
          strictLessonProgress: true,
          isInitialSyncCompleted: true,
        }),
      }),
    })

    const strictRes = await appService.getGeoStats('alice-dev', UserRole.USER)
    expect(strictRes.data.regions.europe.percentage).toBe(10)
    expect(strictRes.data.regions.europe.hasCertificate).toBe(true)
  })

  it('isolates resetUserProgress by username and sector while invalidating user cache', async () => {
    const res = await appService.resetUserProgress('bob-coder', 'europe')

    expect(mockProgressModel.deleteMany).toHaveBeenCalledWith({
      username: 'bob-coder',
      category: 'responsive-web-design-v9',
    })
    expect(res).toEqual({
      success: true,
      deletedCount: 15,
      regionId: 'europe',
    })
  })
})

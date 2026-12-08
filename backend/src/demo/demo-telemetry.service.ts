import { Injectable } from '@nestjs/common'
import { UserRole } from '../schemas/user.schema.js'
import {
  GEO_MAPPING,
  GeoStatsPayload,
  RegionProgressStats,
} from '../config/constants.js'
import { RedisCacheService } from '../cache/redis-cache.service.js'

const DEMO_SNAPSHOT_KEYS = {
  GEO: 'demo:snapshot:geo',
  TASKS: 'demo:snapshot:tasks',
  CERTS: 'demo:snapshot:certs',
} as const

export interface CachedTaskSnapshot {
  _id: string
  task_name: string
  category: string
  date: Date
  url: string
  tags?: string[]
  difficulty?: number
}

export interface CachedCertificateSnapshot {
  slug: string
  title: string
  url: string
}

@Injectable()
export class DemoTelemetryService {
  constructor(private readonly redisCache: RedisCacheService) {}

  // Initialize with actual production snapshot verified from freeCodeCamp
  private geoCache: GeoStatsPayload = (() => {
    const demoProgress: Record<string, { completed: number; percentage: number; hasCertificate: boolean }> = {
      europe: { completed: 154, percentage: 100, hasCertificate: true },
      asia: { completed: 223, percentage: 100, hasCertificate: true },
      africa: { completed: 372, percentage: 71, hasCertificate: false },
      north_america: { completed: 0, percentage: 0, hasCertificate: false },
      south_america: { completed: 5, percentage: 8, hasCertificate: false },
      australia_oceania: { completed: 0, percentage: 0, hasCertificate: false },
    }

    const regions: Record<string, RegionProgressStats> = {}
    for (const [key, config] of Object.entries(GEO_MAPPING)) {
      const progress = demoProgress[key]
      regions[key] = {
        id: config.id,
        name: config.name,
        sectionSlug: config.sectionSlug,
        certSlug: config.certSlug,
        completed: progress.completed,
        total: config.maxLessons,
        percentage: progress.percentage,
        hasCertificate: progress.hasCertificate,
      }
    }

    return {
      regions,
      globalFullStack: false,
      isSyncing: false,
      strictLessonProgress: false,
    }
  })()

  private certCache: CachedCertificateSnapshot[] = [
    {
      slug: 'javascript-algorithms-and-data-structures',
      title: 'View Legacy JavaScript Algorithms and Data Structures V7 Certification',
      url: 'freecodecamp.org/certification/livanov-as/javascript-algorithms-and-data-structures',
    },
    {
      slug: 'javascript-v9',
      title: 'View JavaScript Certification',
      url: 'freecodecamp.org/certification/livanov-as/javascript-v9',
    },
    {
      slug: 'responsive-web-design',
      title: 'View Legacy Responsive Web Design V8 Certification',
      url: 'freecodecamp.org/certification/livanov-as/responsive-web-design',
    },
    {
      slug: 'responsive-web-design-v9',
      title: 'View Responsive Web Design Certification',
      url: 'freecodecamp.org/certification/livanov-as/responsive-web-design-v9',
    },
  ]

  // Seed tasks initialized with historical timestamps (triggers adaptive time-shifting until live sync occurs)
  private tasksCache: CachedTaskSnapshot[] = [
    81, 80, 79, 78, 77, 76, 75, 74, 73, 72,
  ].map((step) => ({
    _id: `seed-node-envelope-v9-${step}`,
    task_name: `Build an Envelope Budget App - Step ${step}`,
    category: 'javascript-v9',
    date: new Date('2025-01-01T00:00:00.000Z'),
    url: `freecodecamp.org/learn/javascript-v9/workshop-envelope-budget-app/step-${step}`,
    tags: ['JavaScript', 'Arrays', 'State Management'],
    difficulty: 5,
  }))

  /**
   * Resolves demo timeline and calendar telemetry from RAM cache.
   * Preserves authentic timestamps if tasks occurred within the last 31 days;
   * otherwise dynamically shifts dates in realistic waves (5 + 3 + 2) for varied heatmap intensity.
   */
  private async resolveTelemetryPipeline() {
    const cachedTasks =
      (await this.redisCache.getJson<CachedTaskSnapshot[]>(
        DEMO_SNAPSHOT_KEYS.TASKS,
      )) || this.tasksCache

    const calendarStats: Record<string, number> = {}
    const currentRuntimeClock = new Date()
    const thirtyOneDaysMs = 31 * 24 * 60 * 60 * 1000

    const latestTaskTimestamp = cachedTasks.reduce((maxTime, task) => {
      const taskTime = new Date(task.date).getTime()
      return taskTime > maxTime ? taskTime : maxTime
    }, 0)

    const isFreshWithin31Days =
      latestTaskTimestamp > 0 &&
      currentRuntimeClock.getTime() - latestTaskTimestamp <= thirtyOneDaysMs

    if (isFreshWithin31Days) {
      const timelineTasksList = cachedTasks.map((task) => {
        const taskDate = new Date(task.date)
        const calendarKey = taskDate.toISOString().split('T')[0]
        calendarStats[calendarKey] = (calendarStats[calendarKey] || 0) + 1

        return {
          ...task,
          date: taskDate,
        }
      })

      return { calendarStats, timelineTasks: { tasks: timelineTasksList } }
    }

    const waveOffsets = [0, 0, 0, 0, 0, 3, 3, 3, 9, 9]

    const shiftedTasksList = cachedTasks.map((task, idx) => {
      const offsetDays = waveOffsets[idx] ?? idx
      const calculatedDate = new Date(currentRuntimeClock.getTime())
      calculatedDate.setDate(currentRuntimeClock.getDate() - offsetDays)
      calculatedDate.setMinutes(currentRuntimeClock.getMinutes() - idx * 15)

      const calendarKey = calculatedDate.toISOString().split('T')[0]
      calendarStats[calendarKey] = (calendarStats[calendarKey] || 0) + 1

      return {
        ...task,
        date: calculatedDate,
      }
    })

    return { calendarStats, timelineTasks: { tasks: shiftedTasksList } }
  }

  async getCalendarStats(): Promise<Record<string, number>> {
    return (await this.resolveTelemetryPipeline()).calendarStats
  }

  async getTimelineTasks() {
    return (await this.resolveTelemetryPipeline()).timelineTasks
  }

  async getCertificates(): Promise<CachedCertificateSnapshot[]> {
    const cachedCerts = await this.redisCache.getJson<
      CachedCertificateSnapshot[]
    >(DEMO_SNAPSHOT_KEYS.CERTS)
    return cachedCerts && cachedCerts.length > 0 ? cachedCerts : this.certCache
  }

  async getGeoStats(): Promise<{
    data: GeoStatsPayload
    cacheHit: boolean
  }> {
    const persistedSnapshot = await this.redisCache.getJson<GeoStatsPayload>(
      DEMO_SNAPSHOT_KEYS.GEO,
    )
    const baseSnapshot = persistedSnapshot || this.geoCache
    return {
      data: {
        ...baseSnapshot,
        isSyncing: false,
        strictLessonProgress: false,
      },
      cacheHit: Boolean(persistedSnapshot),
    }
  }

  async syncAdminTasksSnapshot(tasks: CachedTaskSnapshot[]): Promise<void> {
    if (tasks && tasks.length > 0) {
      this.tasksCache = tasks
      await this.redisCache.setJson(DEMO_SNAPSHOT_KEYS.TASKS, tasks)
    }
  }

  async syncAdminCertificatesSnapshot(
    certs: CachedCertificateSnapshot[],
  ): Promise<void> {
    if (certs && certs.length > 0) {
      this.certCache = certs
      await this.redisCache.setJson(DEMO_SNAPSHOT_KEYS.CERTS, certs)
    }
  }

  async syncAdminGeoSnapshot(geoPayload: GeoStatsPayload): Promise<void> {
    if (geoPayload) {
      this.geoCache = geoPayload
      await this.redisCache.setJson(DEMO_SNAPSHOT_KEYS.GEO, geoPayload)
    }
  }

  /**
   * Returns an isolated in-memory FinOps & cluster user snapshot for DEMO_USER admin preview.
   */
  getAdminUsersTelemetry() {
    const now = Date.now()
    const dayMs = 24 * 60 * 60 * 1000

    const buildDemoSparkline = (counts: number[]) =>
      counts.map((count, idx) => {
        const d = new Date(now - (6 - idx) * dayMs)
        return {
          date: d.toISOString().split('T')[0],
          count,
        }
      })

    const sandboxUsers = [
      {
        username: 'core-architect',
        role: UserRole.ADMIN,
        taskCount: 754,
        dailyActivity7d: buildDemoSparkline([4, 7, 0, 5, 9, 3, 6]),
        createdAt: new Date(now - 45 * dayMs).toISOString(),
        lastActiveAt: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
      },
      {
        username: 'alex-frontend',
        role: UserRole.USER,
        taskCount: 412,
        dailyActivity7d: buildDemoSparkline([0, 2, 5, 4, 0, 3, 1]),
        createdAt: new Date(now - 28 * dayMs).toISOString(),
        lastActiveAt: new Date(now - 5 * 60 * 60 * 1000).toISOString(),
      },
      {
        username: 'maria-fullstack',
        role: UserRole.USER,
        taskCount: 618,
        dailyActivity7d: buildDemoSparkline([6, 8, 5, 2, 7, 9, 4]),
        createdAt: new Date(now - 21 * dayMs).toISOString(),
        lastActiveAt: new Date(now - 1 * dayMs).toISOString(),
      },
      {
        username: 'dev-navigator',
        role: UserRole.USER,
        taskCount: 195,
        dailyActivity7d: buildDemoSparkline([0, 0, 3, 1, 0, 0, 2]),
        createdAt: new Date(now - 16 * dayMs).toISOString(),
        lastActiveAt: new Date(now - 2 * dayMs).toISOString(),
      },
      {
        username: 'elena-ts-coder',
        role: UserRole.USER,
        taskCount: 340,
        dailyActivity7d: buildDemoSparkline([2, 4, 6, 0, 3, 5, 0]),
        createdAt: new Date(now - 11 * dayMs).toISOString(),
        lastActiveAt: new Date(now - 3 * dayMs).toISOString(),
      },
      {
        username: 'max-backend-pro',
        role: UserRole.USER,
        taskCount: 529,
        dailyActivity7d: buildDemoSparkline([5, 3, 8, 6, 4, 0, 7]),
        createdAt: new Date(now - 7 * dayMs).toISOString(),
        lastActiveAt: new Date(now - 4 * dayMs).toISOString(),
      },
      {
        username: 'kate-ui-craft',
        role: UserRole.USER,
        taskCount: 88,
        dailyActivity7d: buildDemoSparkline([0, 0, 0, 4, 2, 1, 3]),
        createdAt: new Date(now - 3 * dayMs).toISOString(),
        lastActiveAt: new Date(now - 12 * 60 * 60 * 1000).toISOString(),
      },
      {
        username: 'ivan-cloud-ops',
        role: UserRole.USER,
        taskCount: 147,
        dailyActivity7d: buildDemoSparkline([1, 0, 2, 0, 4, 6, 8]),
        createdAt: new Date(now - 1 * dayMs).toISOString(),
        lastActiveAt: new Date(now - 30 * 60 * 1000).toISOString(),
      },
    ]

    return {
      isSandbox: true,
      finops: {
        activeUserSlots: 7,
        maxUserSlots: 10,
        totalUsers: sandboxUsers.length,
        totalProgressDocs: 3083,
        totalCertificateDocs: 14,
        clusterStatus: 'HEALTHY (RAM MOCK)',
      },
      users: sandboxUsers,
    }
  }

  /**
   * Returns lightweight preset step metadata for zero-cost demo exploration.
   * Localized preset copy is resolved on the frontend via translations.ts.
   */
  getDemoInterviewPreset(
    step: 'start' | 'answer',
    turnNumber = 1,
    userAnswer?: string,
  ): {
    presetTurn: number
    score?: number
    isCompleted: boolean
  } {
    if (step === 'start') {
      return {
        presetTurn: 1,
        isCompleted: false,
      }
    }

    const isLastTurn = turnNumber >= 2
    const isShortAnswer = (userAnswer?.trim().length ?? 0) < 15

    return {
      presetTurn: turnNumber,
      score: isShortAnswer ? 6 : 9,
      isCompleted: isLastTurn,
    }
  }
}

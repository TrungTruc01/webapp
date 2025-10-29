// Simple in-memory cache for AI to reference system-wide, non-user data

export type SystemDataset = {
  meditations: any[]
  exercises: any[]
  workouts: any[]
  challenges: any[]
  guides: any[]
  mediaLibrary: any[]
  nutritionPlans: any[]
  achievements: any[]
  aiQuickActions: any[]
  lastUpdatedAt: string | null
}

const state: SystemDataset = {
  meditations: [],
  exercises: [],
  workouts: [],
  challenges: [],
  guides: [],
  mediaLibrary: [],
  nutritionPlans: [],
  achievements: [],
  aiQuickActions: [],
  lastUpdatedAt: null,
}

export const aiSystemContext = {
  get(): SystemDataset { return state },
  set<K extends keyof SystemDataset>(key: K, value: SystemDataset[K]) {
    ;(state as any)[key] = value
    state.lastUpdatedAt = new Date().toISOString()
  }
}



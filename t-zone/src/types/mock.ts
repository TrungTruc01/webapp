export type StatItem = { label: string; value: string }
export type FeatureItem = { title: string; icon?: string }
export type WorkoutSummary = {
  steps: number
  distanceKm: number
  calories: number
  lastDurationMin: number
}

export const mockWorkout: WorkoutSummary = {
  steps: 6532,
  distanceKm: 4.2,
  calories: 312,
  lastDurationMin: 38,
}



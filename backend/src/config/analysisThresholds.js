/**
 * Centralized heuristic thresholds for CloudWaste historical utilization analysis,
 * resource classification, and recommendation generation.
 * These are project-specific defaults (not universal cloud industry standards).
 */
export const ANALYSIS_THRESHOLDS = Object.freeze({
  // Historical analysis window & completeness
  ANALYSIS_WINDOW_DAYS: 30,
  MIN_REQUIRED_DAYS: 7,
  LOW_CPU_THRESHOLD_PERCENT: 20,
  LOW_MEMORY_THRESHOLD_PERCENT: 30,
  HIGH_CPU_THRESHOLD_PERCENT: 80,
  HIGH_MEMORY_THRESHOLD_PERCENT: 85,
  MIN_COMPLETENESS_PERCENT: 70,

  // IDLE classification thresholds
  IDLE_MAX_MEAN_CPU: 5,
  IDLE_MAX_MEAN_MEMORY: 10,
  IDLE_MAX_P95_CPU: 10,
  IDLE_MAX_P95_MEMORY: 20,
  IDLE_MIN_JOINT_LOW_DAYS_PERCENT: 90,

  // UNDERUTILIZED classification thresholds
  UNDERUTILIZED_MAX_MEAN_CPU: 20,
  UNDERUTILIZED_MAX_MEAN_MEMORY: 30,
  UNDERUTILIZED_MAX_P95_CPU: 40,
  UNDERUTILIZED_MAX_P95_MEMORY: 50,

  // OVERLOADED classification thresholds (sustained pressure)
  OVERLOADED_MIN_MEAN_CPU: 75,
  OVERLOADED_MIN_MEAN_MEMORY: 80,
  OVERLOADED_MIN_HIGH_DAYS_PERCENT: 50,

  // BURSTY classification thresholds (spikes / high variance without sustained overload)
  BURSTY_MIN_SPIKE_CPU: 80,
  BURSTY_MIN_SPIKE_MEMORY: 85,
  BURSTY_MIN_STDDEV_CPU: 20,
  BURSTY_MIN_STDDEV_MEMORY: 20,

  // Rightsizing projected utilization safety limits
  MAX_PROJECTED_P95_CPU_PERCENT: 70,
  MAX_PROJECTED_P95_MEMORY_PERCENT: 75,
  MAX_PROJECTED_MAX_CPU_PERCENT: 90,
  MAX_PROJECTED_MAX_MEMORY_PERCENT: 90,
});

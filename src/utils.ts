import { PythonRandom, type ReducedTrialRow } from "psyflow-web";

function toKind(value: number): "win" | "neutral" | "loss" {
  if (value > 0) {
    return "win";
  }
  if (value < 0) {
    return "loss";
  }
  return "neutral";
}

export class ScoreTracker {
  total_score: number;

  constructor(initial_score = 0) {
    this.total_score = Number(initial_score);
  }

  update(outcome_value: number): number {
    this.total_score += Number(outcome_value);
    return this.total_score;
  }
}

export interface LotteryProfileSpec {
  label: string;
  prob_a: number;
  outcome_a: number;
  outcome_b: number;
}

export interface ConditionGenerationConfig {
  seed?: number;
  enable_logging?: boolean;
  lottery_profiles?: Record<string, Partial<LotteryProfileSpec>>;
}

export interface PassiveLotteryConditionSpec {
  condition: string;
  condition_label: string;
  prob_a: number;
  outcome_a: number;
  outcome_b: number;
  outcome_value: number;
  outcome_kind: "win" | "neutral" | "loss";
  condition_id: string;
  trial_index: number;
  schedule_seed: number;
}

function buildProfiles(config: ConditionGenerationConfig | undefined): Record<string, LotteryProfileSpec> {
  const raw = config?.lottery_profiles;
  if (!raw || Object.keys(raw).length === 0) {
    throw new Error("Missing lottery profiles");
  }
  const profiles: Record<string, LotteryProfileSpec> = {};
  for (const [key, profile] of Object.entries(raw)) {
    const { label, prob_a, outcome_a, outcome_b } = profile;
    if (typeof prob_a !== "number" || prob_a < 0 || prob_a > 1 || Math.round(prob_a * 100) / 100 !== prob_a) {
      throw new Error(`${key}.prob_a must be expressible as a whole percent from 0 to 100`);
    }
    if (typeof label !== "string" || !label.trim()) {
      throw new Error(`Missing participant label for ${key}`);
    }
    if (typeof outcome_a !== "number" || typeof outcome_b !== "number" ||
        !Number.isSafeInteger(outcome_a) || !Number.isSafeInteger(outcome_b)) {
      throw new Error(`Both outcomes for ${key} must be integer scores`);
    }
    profiles[key] = { label, prob_a, outcome_a, outcome_b };
  }
  return profiles;
}

export function generate_passive_lottery_conditions(
  n_trials: number,
  condition_labels: string[],
  block_idx: number,
  config: ConditionGenerationConfig | undefined,
  seed: number
): string[] {
  const nTrials = Math.max(0, Math.trunc(n_trials));
  if (nTrials <= 0) {
    return [];
  }
  const profiles = buildProfiles(config);
  const labels = condition_labels;
  if (!labels.length || new Set(labels).size !== labels.length ||
      labels.some((key) => !Object.prototype.hasOwnProperty.call(profiles, key))) {
    throw new Error("task.conditions must name unique configured lottery profiles");
  }
  const scheduleSeed = seed + Number(config?.seed) + block_idx * 1009;
  if (!Number.isSafeInteger(scheduleSeed)) throw new Error("Missing or invalid lottery seed");
  const rng = new PythonRandom(scheduleSeed);

  const schedule: string[] = [];
  for (let index = 0; index < nTrials; index += 1) {
    schedule.push(labels[index % labels.length]);
  }
  rng.shuffle(schedule);

  const planned: PassiveLotteryConditionSpec[] = [];
  schedule.forEach((condition, idx) => {
    const trialIndex = idx + 1;
    const profile = profiles[condition];
    const drawA = rng.random() < profile.prob_a;
    const outcomeValue = drawA ? profile.outcome_a : profile.outcome_b;
    const conditionId = `${condition}_p${Math.round(profile.prob_a * 100)}_t${String(trialIndex).padStart(3, "0")}`;
    planned.push({
      condition,
      condition_label: profile.label,
      prob_a: profile.prob_a,
      outcome_a: profile.outcome_a,
      outcome_b: profile.outcome_b,
      outcome_value: outcomeValue,
      outcome_kind: toKind(outcomeValue),
      condition_id: conditionId,
      schedule_seed: scheduleSeed,
      trial_index: trialIndex
    });
  });
  return planned.map((item) => JSON.stringify(item));
}

export function parse_passive_lottery_condition(condition: string): PassiveLotteryConditionSpec {
  return JSON.parse(condition) as PassiveLotteryConditionSpec;
}

export function summarizeBlock(rows: ReducedTrialRow[], blockId: string): {
  win_rate: number;
  block_score: number;
  total_score: number;
} {
  const blockRows = rows.filter((row) => String(row.block_id ?? "") === blockId);
  const n = Math.max(1, blockRows.length);
  const wins = blockRows.filter((row) => String(row.outcome_kind ?? "") === "win").length;
  const blockScore = blockRows.reduce((sum, row) => sum + Number(row.outcome_value ?? 0), 0);
  const totalScore = rows.length > 0 ? Number(rows[rows.length - 1].total_score ?? 0) : 0;
  return {
    win_rate: wins / n,
    block_score: blockScore,
    total_score: totalScore
  };
}

export function summarizeOverall(rows: ReducedTrialRow[]): {
  total_score: number;
} {
  return {
    total_score: rows.length > 0 ? Number(rows[rows.length - 1].total_score ?? 0) : 0
  };
}

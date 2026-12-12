import { parsePsyflowConfig, TaskSettings, StimBank } from "psyflow-web";
import { buildTrials } from "../main";
import type { ConditionGenerationConfig } from "../src/utils";
import configText from "../config/config.yaml?raw";

it("binds passive feedback to each cumulative score across all 72 trials", () => {
  const cfg = parsePsyflowConfig(configText);
  const settings = TaskSettings.from_dict(cfg.task_config);
  settings.triggers = cfg.trigger_config;
  settings.add_subinfo({subject_id: 122, preview_mode: "demo"});
  const plan = cfg.raw.condition_generation as ConditionGenerationConfig;
  const trials = buildTrials(settings, new StimBank(cfg.stim_config), plan);
  const rows = trials.filter(t => !t.exclude_from_reduced);
  expect(rows).toHaveLength(72);
  let total = 0;
  rows.forEach((t, i) => {
    const state = t.trial_state;
    expect(t.units.map(u => u.op)).toEqual(Array(5).fill("show"));
    expect(state.run_mode).toBe("demo");
    expect(state.schedule_seed).toBe([95127, 33870, 108692][Math.floor(i / 24)]);
    total += Number(state.outcome_value);
    expect(state.total_score).toBe(total);
    expect(t.units[3].state_patch?.total_score).toBe(total);
    expect((t.units[3].stim_refs[0] as {text:string}).text).toContain(`当前累计：${total} 分`);
    expect((t.units[2].stim_refs[0] as {text:string}).text).not.toMatch(/[{}]/);
    if ((i + 1) % 24 === 0) expect(total).toBe([-90, -130, -110][Math.floor(i / 24)]);
  });
  expect(() => buildTrials(settings, new StimBank(cfg.stim_config), {})).toThrow();
});

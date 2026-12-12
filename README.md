# H000022 Passive Lottery

HTML/browser preview of the Passive Lottery task built with `psyflow-web`.
Condition cue -> fixation -> lottery reveal -> outcome feedback -> ITI flow, preplanned outcome sampling, and cumulative score logic are aligned to local `T000022-passive-lottery`.

The full plan contains three blocks of 24 trials. Each block has eight gain, eight loss and eight mixed lotteries. Outcomes are sampled independently after the condition order is shuffled. Their counts are not constrained. The shared seed (2025) gives effective block seeds 95127, 33870 and 108692 after adding 22022 and 1009 times the zero-based block index. The three block scores are −90, −40 and +20. All participants see this same schedule. For analyses involving realized frequencies, inspect the sampled outcomes before collection.

Each trial records `subject_id`, `run_mode`, `schedule_seed`, the scalar `condition`, zero-based `trial_index`, one-based `planned_trial_index`, offer values, outcome and cumulative score. A win is any strictly positive outcome. Win rate uses every lottery in the block. No trial requires a response.

Demo data carry `run_mode=demo`. The reduced table excludes instructions, countdowns, summaries and goodbye.

## Layout

- `main.ts`: task orchestration
- `config/config.yaml`: declarative config
- `src/run_trial.ts`: trial logic
- `src/utils.ts`: lottery condition generation, score tracker, and summary helpers

## Run

Run these commands in the adjacent `psyflow-web` checkout. The local audit used `psyflow-web-ui-release`.

```powershell
npm install
npm run dev
```

Open the task in a browser.

```text
http://127.0.0.1:4173/?task=H000022-passive-lottery
```

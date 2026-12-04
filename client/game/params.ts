import { DEBUG_PACES, type DebugPace } from "../../data/pace";
import { DIFFICULTY_IDS, type DifficultyId } from "../../data/schema";

export interface GameParams {
  seed: number;
  speed: number;
  debug: boolean;
  durationSeconds?: number;
  renderer: "webgpu" | "webgl2";
  fps: boolean;
  /** ?shadows=0 switches the shadow map off. */
  shadows: boolean;
  lang?: "en" | "cs";
  /** ?hero=<id>; the caller checks it against the data. */
  hero?: string;
  /** ?phase=N, only with debug=1: start at phase N (1 to 21, the last is the finale). The session checks it against the data. */
  startPhase?: number;
  /** ?world=N (1 to 5) and ?difficulty=normal|insane|hell; main.ts keeps them only when unlocked (or with debug=1). */
  world?: number;
  difficulty?: DifficultyId;
  /**
   * ?mate=<hero id>[,<hero id>...], only with debug=1: a co-op run in this window with up to three more heroes steered
   * by the autopilot (no network), to see and test the co-op HUD and cards. The caller checks the ids against the data.
   */
  mates: string[];
  /** ?companion=0|1: the solo companion off or on (2026-12-05); missing: the stored choice (a debug run: off). */
  companion?: boolean;
  /** ?pace=0.85|0.75|0.65, only with debug=1: the game's pace instead of rules.pace (solo runs only; co-op keeps rules.pace). */
  pace?: DebugPace;
}

/** Worlds of the ladder (design/worlds.yaml). */
const MAX_WORLD = 5;

/** 20 phases and the finale. */
const MAX_START_PHASE = 21;

function readInt(value: string | null): number | undefined {
  if (value === null || !/^-?\d+$/.test(value.trim())) return undefined;
  return Number.parseInt(value, 10);
}

function readPace(value: string | null): DebugPace | undefined {
  const n = value === null || value.trim() === "" ? Number.NaN : Number(value);
  return DEBUG_PACES.find((p) => p === n);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** seed: ?seed or randomSeed(); speed 1..16 (default 1); duration 5..1200; phase 1..21 only with debug; debug and fps only "1"; shadows on unless "0". */
export function readGameParams(search: string, randomSeed: () => number): GameParams {
  const params = new URLSearchParams(search);
  const speed = readInt(params.get("speed"));
  const duration = readInt(params.get("duration"));
  const lang = params.get("lang");
  const hero = params.get("hero")?.trim();
  const debug = params.get("debug") === "1";
  const phase = readInt(params.get("phase"));
  const world = readInt(params.get("world"));
  const difficulty = params.get("difficulty");
  const mates = (params.get("mate") ?? "").split(",").map((id) => id.trim()).filter((id) => id.length > 0).slice(0, 3);
  return {
    seed: readInt(params.get("seed")) ?? randomSeed(),
    speed: speed === undefined ? 1 : clamp(speed, 1, 16),
    debug,
    durationSeconds: duration === undefined ? undefined : clamp(duration, 5, 1200),
    renderer: params.get("renderer") === "webgl2" ? "webgl2" : "webgpu",
    fps: params.get("fps") === "1",
    shadows: params.get("shadows") !== "0",
    lang: lang === "en" || lang === "cs" ? lang : undefined,
    hero: hero ? hero : undefined,
    startPhase: debug && phase !== undefined && phase >= 1 && phase <= MAX_START_PHASE ? phase : undefined,
    world: world !== undefined && world >= 1 && world <= MAX_WORLD ? world : undefined,
    difficulty: (DIFFICULTY_IDS as readonly string[]).includes(difficulty ?? "") ? (difficulty as DifficultyId) : undefined,
    mates: debug ? mates : [],
    pace: debug ? readPace(params.get("pace")) : undefined,
    companion: params.get("companion") === "1" ? true : params.get("companion") === "0" ? false : undefined,
  };
}

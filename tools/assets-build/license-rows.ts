const GENERATED_DIRS = ["models/heroes/", "models/enemies/", "models/env/"];

/**
 * Replaces the generated model rows of the license table; the robot, audio and icon rows stay, and so do the rows of
 * `keep` (paths relative to `assets/`: the Blender models, whose rows `npm run blender:build` writes).
 */
export function mergeModelRows(table: string, rows: string[], keep: readonly string[] = []): string {
  return mergeRows(table, GENERATED_DIRS, rows, keep);
}

/**
 * Replaces the rows of files under `dirs` (paths relative to `assets/`; a whole file path names one row) with `rows`;
 * every other row and the rows of the files in `keep` stay.
 */
export function mergeRows(
  table: string,
  dirs: readonly string[],
  rows: string[],
  keep: readonly string[] = [],
): string {
  const kept = table
    .split("\n")
    .filter((l) => !dirs.some((d) => l.includes(`\`${d}`)) || keep.some((k) => l.includes(`(\`${k}\`)`)));
  while (kept.length > 0 && kept[kept.length - 1] === "") kept.pop();
  return `${[...kept, ...rows].join("\n")}\n`;
}

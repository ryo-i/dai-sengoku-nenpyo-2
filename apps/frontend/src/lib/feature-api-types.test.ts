import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const featuresDir = join(
  dirname(fileURLToPath(import.meta.url)),
  "../features",
);

function typeFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return typeFiles(path);
    }
    return entry.name.endsWith(".ts") && path.includes("/types/") ? [path] : [];
  });
}

describe("feature API types", () => {
  it("OpenAPI の生成型から再エクスポートする", () => {
    const files = typeFiles(featuresDir);
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const source = readFileSync(file, "utf8");
      expect(source, file).toContain('from "@/lib/openapi"');
      expect(source, file).not.toMatch(/export type \w+ = \{/);
    }
  });
});

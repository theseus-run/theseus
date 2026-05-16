import { describe, expect, test } from "bun:test";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ConfigProvider, Effect, Layer, Redacted } from "effect";
import { GitHubLiveConfig, GitHubLiveConfigLive } from "./config.ts";

const envLayer = (env: Readonly<Record<string, string>>) =>
  ConfigProvider.layer(ConfigProvider.fromEnv({ env }));

const writeJson = async (name: string, value: unknown): Promise<string> => {
  const dir = await mkdtemp(join(tmpdir(), "theseus-github-config-"));
  const path = join(dir, name);
  await writeFile(path, JSON.stringify(value), "utf8");
  return path;
};

describe("GitHubLiveConfigLive", () => {
  test("loads redacted token, repo file, and actor file", async () => {
    const reposFile = await writeJson("repos.json", [
      { sourceId: "github:acme/dashboard", owner: "acme", repo: "dashboard" },
    ]);
    const actorsFile = await writeJson("actors.json", [
      {
        actorId: "actor:mara",
        displayName: "Mara",
        githubLogin: "mara-ui",
        identityStrength: "explicit",
      },
    ]);

    const config = await Effect.runPromise(
      Effect.service(GitHubLiveConfig).pipe(
        Effect.provide(
          Layer.provide(
            GitHubLiveConfigLive,
            envLayer({
              THESEUS_GITHUB_TOKEN: "secret-token",
              THESEUS_GITHUB_REPOS_FILE: reposFile,
              THESEUS_GITHUB_ACTORS_FILE: actorsFile,
            }),
          ),
        ),
      ),
    );

    expect(Redacted.value(config.token)).toBe("secret-token");
    expect(config.apiVersion).toBe("2026-03-10");
    expect(config.windowDays).toBe(7);
    expect(config.repos).toEqual([
      { sourceId: "github:acme/dashboard", owner: "acme", repo: "dashboard" },
    ]);
    expect(config.actors).toEqual([
      {
        actorId: "actor:mara",
        displayName: "Mara",
        githubLogin: "mara-ui",
        identityStrength: "explicit",
      },
    ]);
  });

  test("fails malformed actor file with a provider failure", async () => {
    const reposFile = await writeJson("repos.json", [
      { sourceId: "github:acme/dashboard", owner: "acme", repo: "dashboard" },
    ]);
    const actorsFile = await writeJson("actors.json", [{ actorId: "actor:mara" }]);

    const failure = await Effect.runPromise(
      Effect.service(GitHubLiveConfig).pipe(
        Effect.provide(
          Layer.provide(
            GitHubLiveConfigLive,
            envLayer({
              THESEUS_GITHUB_TOKEN: "secret-token",
              THESEUS_GITHUB_REPOS_FILE: reposFile,
              THESEUS_GITHUB_ACTORS_FILE: actorsFile,
            }),
          ),
        ),
        Effect.flip,
      ),
    );

    expect(failure).toMatchObject({
      _tag: "NarratorProviderFailed",
    });
    if (!("reason" in failure)) {
      throw new Error("Expected NarratorProviderFailed");
    }
    expect(failure.reason).toContain("Invalid GitHub config file");
  });
});

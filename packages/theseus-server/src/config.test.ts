import { describe, expect, test } from "bun:test";
import { Config, ConfigProvider, Effect, Layer } from "effect";
import { ServerConfig, ServerConfigLive } from "./config.ts";

const envLayer = (values: Readonly<Record<string, string>>) =>
  ConfigProvider.layer(ConfigProvider.fromEnv({ env: values }));

describe("server config", () => {
  test("defaults Narrator source to mock", async () => {
    const config = await Effect.runPromise(
      Effect.service(ServerConfig).pipe(
        Effect.provide(Layer.provide(ServerConfigLive, envLayer({}))),
      ),
    );

    expect(config.narratorSource).toBe("mock");
  });

  test("accepts recorded GitHub Narrator source", async () => {
    const config = await Effect.runPromise(
      Effect.service(ServerConfig).pipe(
        Effect.provide(
          Layer.provide(ServerConfigLive, envLayer({ THESEUS_NARRATOR_SOURCE: "github-recorded" })),
        ),
      ),
    );

    expect(config.narratorSource).toBe("github-recorded");
  });

  test("rejects invalid Narrator source names", async () => {
    const failure = await Effect.runPromise(
      Effect.service(ServerConfig).pipe(
        Effect.provide(
          Layer.provide(ServerConfigLive, envLayer({ THESEUS_NARRATOR_SOURCE: "github-raw" })),
        ),
        Effect.flip,
      ),
    );

    expect(failure).toBeInstanceOf(Config.ConfigError);
    expect(failure.message).toContain("github-raw");
    expect(failure.message).toContain("github-recorded");
  });

  test("accepts live GitHub Narrator source", async () => {
    const config = await Effect.runPromise(
      Effect.service(ServerConfig).pipe(
        Effect.provide(
          Layer.provide(ServerConfigLive, envLayer({ THESEUS_NARRATOR_SOURCE: "github-live" })),
        ),
      ),
    );

    expect(config.narratorSource).toBe("github-live");
  });

  test("rejects invalid server ports through Effect config validation", async () => {
    const failure = await Effect.runPromise(
      Effect.service(ServerConfig).pipe(
        Effect.provide(Layer.provide(ServerConfigLive, envLayer({ THESEUS_PORT: "70000" }))),
        Effect.flip,
      ),
    );

    expect(failure).toBeInstanceOf(Config.ConfigError);
    expect(failure.message).toContain("THESEUS_PORT");
  });
});

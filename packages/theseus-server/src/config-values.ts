import { Config, Effect, Option, Schema } from "effect";

const PositiveIntFromString = Schema.NumberFromString.check(
  Schema.isInt(),
  Schema.isGreaterThan(0),
);
const NonNegativeIntFromString = Schema.NumberFromString.check(
  Schema.isInt(),
  Schema.isGreaterThanOrEqualTo(0),
);

const toConfigError = (error: Schema.SchemaError): Config.ConfigError =>
  new Config.ConfigError(error);

export const literalStringConfig = <const Literals extends ReadonlyArray<string>>(input: {
  readonly key: string;
  readonly literals: Literals;
  readonly defaultValue: Literals[number];
}): Config.Config<Literals[number]> =>
  Config.option(Config.string(input.key)).pipe(
    Config.mapOrFail((option) =>
      Option.match(option, {
        onNone: () => Effect.succeed(input.defaultValue),
        onSome: (value) =>
          Schema.decodeUnknownEffect(Schema.Literals(input.literals))(value).pipe(
            Effect.mapError(toConfigError),
          ),
      }),
    ),
  );

export const optionalLiteralStringConfig = <const Literals extends ReadonlyArray<string>>(input: {
  readonly key: string;
  readonly literals: Literals;
}): Config.Config<Literals[number] | undefined> =>
  Config.option(Config.string(input.key)).pipe(
    Config.mapOrFail((option) =>
      Option.match(option, {
        onNone: () => Effect.void.pipe(Effect.as(undefined)),
        onSome: (value) =>
          Schema.decodeUnknownEffect(Schema.Literals(input.literals))(value).pipe(
            Effect.mapError(toConfigError),
          ),
      }),
    ),
  );

export const positiveIntConfig = (input: {
  readonly key: string;
  readonly defaultValue: number;
}): Config.Config<number> =>
  Config.option(Config.string(input.key)).pipe(
    Config.mapOrFail((option) =>
      Option.match(option, {
        onNone: () => Effect.succeed(input.defaultValue),
        onSome: (value) =>
          Schema.decodeUnknownEffect(PositiveIntFromString)(value).pipe(
            Effect.mapError(toConfigError),
          ),
      }),
    ),
  );

export const nonNegativeIntConfig = (input: {
  readonly key: string;
  readonly defaultValue: number;
}): Config.Config<number> =>
  Config.option(Config.string(input.key)).pipe(
    Config.mapOrFail((option) =>
      Option.match(option, {
        onNone: () => Effect.succeed(input.defaultValue),
        onSome: (value) =>
          Schema.decodeUnknownEffect(NonNegativeIntFromString)(value).pipe(
            Effect.mapError(toConfigError),
          ),
      }),
    ),
  );

export const positiveIntConfigWithFallback = (input: {
  readonly primaryKey: string;
  readonly fallbackKey: string;
  readonly defaultValue: number;
}): Config.Config<number> =>
  Config.make((provider) =>
    Config.option(Config.string(input.primaryKey))
      .parse(provider)
      .pipe(
        Effect.flatMap((primary) =>
          Option.match(primary, {
            onNone: () =>
              positiveIntConfig({
                key: input.fallbackKey,
                defaultValue: input.defaultValue,
              }).parse(provider),
            onSome: (value) =>
              Schema.decodeUnknownEffect(PositiveIntFromString)(value).pipe(
                Effect.mapError(toConfigError),
              ),
          }),
        ),
      ),
  );

export const loadConfig = <A>(
  description: Config.Config<A>,
): Effect.Effect<A, Config.ConfigError> =>
  Effect.gen(function* () {
    return yield* description;
  });

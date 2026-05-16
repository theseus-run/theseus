import { describe, expect, test } from "bun:test";
import { syntheticGitHubSnapshot } from "./fixtures.ts";
import { normalizeGitHubSnapshot } from "./normalizer.ts";

const snapshot = normalizeGitHubSnapshot(syntheticGitHubSnapshot);

describe("GitHub Narrator normalizer", () => {
  test("normalizes configured teammates without discovering unknown users as actors", () => {
    expect(snapshot.actors.map((actor) => actor.displayName)).toEqual([
      "Mara",
      "Ivan",
      "Lea",
      "Noah",
    ]);
    expect(
      snapshot.actors.flatMap((actor) => actor.sourceAliases.map((alias) => alias.sourceActorId)),
    ).not.toContain("outside-contractor");
  });

  test("maps pull requests, commits, and check runs to source-neutral artifacts", () => {
    expect(snapshot.artifacts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          artifactType: "change_request",
          sourceObjectId: "104",
          title: "Refactor billing chart filters",
        }),
        expect.objectContaining({
          artifactType: "change",
          sourceObjectId: "a1b2c3d4",
          title: "Split chart filter state",
        }),
        expect.objectContaining({
          artifactType: "verification",
          sourceObjectId: "9002",
          title: "frontend typecheck",
        }),
      ]),
    );
  });

  test("maps GitHub events into facts without leaking GitHub as top-level shape", () => {
    expect(snapshot.facts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          eventType: "created",
          rawRef: expect.objectContaining({ sourceObjectType: "pull_request" }),
        }),
        expect.objectContaining({
          eventType: "reviewed",
          rawRef: expect.objectContaining({ sourceObjectType: "pull_request_review" }),
        }),
        expect.objectContaining({
          eventType: "commented",
          rawRef: expect.objectContaining({ sourceObjectType: "pull_request_review_comment" }),
        }),
        expect.objectContaining({
          eventType: "verified",
          rawRef: expect.objectContaining({ sourceObjectType: "check_run" }),
        }),
        expect.objectContaining({
          eventType: "failed_verification",
          rawRef: expect.objectContaining({ sourceObjectId: "9002" }),
        }),
      ]),
    );
  });

  test("keeps unmapped GitHub activity as facts with null actor identity", () => {
    const unknownFacts = snapshot.facts.filter(
      (fact) =>
        fact.rawRef.url?.includes("outside-contractor") === true ||
        fact.rawRef.sourceObjectId === "106",
    );

    expect(unknownFacts.length).toBeGreaterThan(0);
    expect(unknownFacts.some((fact) => fact.actorId === null)).toBe(true);
  });

  test("derives only evidence-backed signals", () => {
    expect(snapshot.signals.every((signal) => signal.basedOn.length > 0)).toBe(true);

    const blockedSignals = snapshot.signals.filter(
      (signal) => signal.signalType === "blocked_verification",
    );
    expect(blockedSignals).toHaveLength(1);
    expect(blockedSignals[0]?.basedOn).toEqual(["fact:github-acme-dashboard:check:9002:completed"]);

    const largeChange = snapshot.signals.find((signal) => signal.signalType === "large_change");
    expect(largeChange?.basedOn).toEqual(["fact:github-acme-dashboard:pr:104:updated"]);
  });
});

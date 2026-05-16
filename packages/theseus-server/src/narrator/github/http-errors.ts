import { Option } from "effect";
import * as Headers from "effect/unstable/http/Headers";
import type * as HttpClientResponse from "effect/unstable/http/HttpClientResponse";
import { NarratorProviderFailed } from "../errors.ts";

const header = (headers: Headers.Headers, key: string): string | undefined =>
  Option.getOrUndefined(Headers.get(headers, key));

const retryContext = (response: HttpClientResponse.HttpClientResponse): string | undefined => {
  const retryAfter = header(response.headers, "retry-after");
  if (retryAfter !== undefined) return `retry-after=${retryAfter}`;
  const reset = header(response.headers, "x-ratelimit-reset");
  if (reset !== undefined) return `x-ratelimit-reset=${reset}`;
  return undefined;
};

export const mapGitHubHttpFailure = (
  response: HttpClientResponse.HttpClientResponse,
  body: string,
): NarratorProviderFailed => {
  const retry =
    response.status === 429 || response.status === 403 ? retryContext(response) : undefined;
  const suffix = retry === undefined ? "" : ` (${retry})`;
  return new NarratorProviderFailed({
    reason: `GitHub REST request failed with HTTP ${response.status}${suffix}: ${body}`,
  });
};

export const isGitHubRepoUnavailable = (failure: NarratorProviderFailed): boolean =>
  failure.reason.includes("HTTP 404") ||
  (failure.reason.includes("HTTP 403") &&
    !failure.reason.includes("retry-after=") &&
    !failure.reason.includes("x-ratelimit-reset="));

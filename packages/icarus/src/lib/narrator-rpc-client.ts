import {
  type ActorDayDetail,
  type ActorDayMatrix,
  type ActorRef,
  type ArtifactDetail,
  type FactTablePage,
  type FactTableQuery,
  type NarratorActorId,
  type NarratorArtifactId,
  NarratorRpc,
} from "@theseus.run/core/Narrator";
import { Effect, Exit, Layer, Scope } from "effect";
import { RpcClient, RpcSerialization } from "effect/unstable/rpc";
import * as Socket from "effect/unstable/socket/Socket";

type NarratorRpcClient = RpcClient.FromGroup<typeof NarratorRpc, unknown>;
type ConnectionState = "connecting" | "connected" | "disconnected";

interface ClientRuntime {
  readonly client: NarratorRpcClient;
  readonly scope: Scope.Closeable;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const rpcErrorMessage = (value: unknown, fallback: string): string => {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    const first = value[0];
    return first === undefined ? fallback : rpcErrorMessage(first, fallback);
  }
  if (isRecord(value)) {
    const message = value["message"];
    if (typeof message === "string") return message;
    const error = value["error"];
    if (error !== undefined) return rpcErrorMessage(error, fallback);
    const cause = value["cause"];
    if (cause !== undefined) return rpcErrorMessage(cause, fallback);
    const tag = value["_tag"];
    if (typeof tag === "string") return tag;
  }
  const encoded = JSON.stringify(value);
  return encoded === undefined ? fallback : encoded;
};

export class NarratorClient {
  private runtime: Promise<ClientRuntime> | null = null;
  private state: ConnectionState = "disconnected";

  constructor(private readonly url: string) {}

  get connectionState(): ConnectionState {
    return this.state;
  }

  disconnect(): void {
    const runtime = this.runtime;
    this.runtime = null;
    this.state = "disconnected";
    void runtime?.then(({ scope }) => Effect.runPromise(Scope.close(scope, Exit.void)));
  }

  private makeLayer() {
    const socketLayer = Layer.provide(
      Socket.layerWebSocket(this.url, { openTimeout: "10 seconds" }),
      Socket.layerWebSocketConstructorGlobal,
    );
    const protocolDeps = Layer.mergeAll(
      socketLayer,
      RpcSerialization.layerJson,
      Layer.succeed(RpcClient.ConnectionHooks)({
        onConnect: Effect.sync(() => {
          this.state = "connected";
        }),
        onDisconnect: Effect.sync(() => {
          this.state = "disconnected";
        }),
      }),
    );
    return Layer.provide(
      RpcClient.layerProtocolSocket({ retryTransientErrors: true }),
      protocolDeps,
    );
  }

  private getRuntime(): Promise<ClientRuntime> {
    if (this.runtime !== null) return this.runtime;
    this.state = "connecting";
    this.runtime = Effect.runPromise(
      Effect.gen(
        function* (this: NarratorClient) {
          const scope = yield* Scope.make();
          const context = yield* Layer.buildWithScope(this.makeLayer(), scope);
          const client = yield* RpcClient.make(NarratorRpc).pipe(
            Effect.provideService(Scope.Scope, scope),
            Effect.provideContext(context),
          );
          return { client, scope };
        }.bind(this),
      ),
    ).catch((cause) => {
      this.runtime = null;
      this.state = "disconnected";
      throw new Error(rpcErrorMessage(cause, "Narrator RPC client failed"));
    });
    return this.runtime;
  }

  private async run<A>(
    effect: (client: NarratorRpcClient) => Effect.Effect<A, unknown>,
  ): Promise<A> {
    const runtime = await this.getRuntime();
    try {
      return await Effect.runPromise(effect(runtime.client));
    } catch (cause) {
      throw new Error(rpcErrorMessage(cause, "Narrator RPC failed"));
    }
  }

  async listActors(): Promise<ReadonlyArray<ActorRef>> {
    return await this.run((client) => client.listNarratorActors(undefined));
  }

  async getActorDayMatrix(input: {
    readonly actorIds?: ReadonlyArray<NarratorActorId> | null;
    readonly startDate?: string | null;
    readonly endDate?: string | null;
  }): Promise<ActorDayMatrix> {
    return await this.run((client) => client.getNarratorActorDayMatrix(input));
  }

  async getActorDayDetail(input: {
    readonly actorId: NarratorActorId;
    readonly date: string;
  }): Promise<ActorDayDetail> {
    return await this.run((client) => client.getNarratorActorDayDetail(input));
  }

  async getArtifactDetail(input: {
    readonly artifactId: NarratorArtifactId;
  }): Promise<ArtifactDetail> {
    return await this.run((client) => client.getNarratorArtifactDetail(input));
  }

  async listFacts(input: FactTableQuery): Promise<FactTablePage> {
    return await this.run((client) => client.listNarratorFacts(input));
  }
}

const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
export const narratorClient = new NarratorClient(
  `${wsProtocol}//${window.location.host}/narrator-rpc`,
);

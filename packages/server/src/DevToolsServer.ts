import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Stream from "effect/Stream";
import * as PubSub from "effect/PubSub";
import * as FiberMap from "effect/FiberMap";
import * as Socket from "@effect/platform/Socket";
import * as Schema from "effect/Schema";
import { DevToolsMessage } from "@effect-devtools/core";

export interface DevToolsServerState {
  readonly events: PubSub.PubSub<DevToolsMessage>;
  readonly connections: FiberMap.FiberMap<string>;
  readonly stats: {
    eventCount: number;
  };
}

export class DevToolsServer extends Effect.Service<DevToolsServer>()(
  "DevToolsServer",
  {
    effect: Effect.gen(function* () {
      const events = yield* PubSub.unbounded<DevToolsMessage>();
      const connections = yield* FiberMap.make<string>();
      let connectionId = 0;
      const stats = { eventCount: 0 };

      return {
        state: {
          events,
          connections,
          stats,
        } as DevToolsServerState,

        // Broadcast a message to all subscribers
        broadcast: Effect.fn("DevToolsServer.broadcast")(function* (
          message: DevToolsMessage,
        ) {
          yield* events.publish(message);
          stats.eventCount++;
        }),

        // Get a stream of messages for subscribers
        getEvents: Effect.fn("DevToolsServer.getEvents")(function* () {
          const queue = yield* PubSub.subscribe(events);
          return Stream.fromQueue(queue);
        }),

        // Get the current connection count
        getConnectionCount: () => FiberMap.size(connections),

        // Handle raw WebSocket connections (for backward compatibility)
        handleConnection: Effect.fn("DevToolsServer.handleConnection")(
          (socket: Socket.Socket) =>
            Effect.gen(function* () {
              const id = String(++connectionId);
              yield* Effect.annotateCurrentSpan({ "connection.id": id });

              yield* FiberMap.run(
                connections,
                id,
                Effect.gen(function* () {
                  const write = yield* socket.writer;
                  const queue = yield* PubSub.subscribe(events);
                  const stream = Stream.fromQueue(queue);

                  // Send messages to client
                  yield* stream.pipe(
                    Stream.mapEffect((message) =>
                      write(new TextEncoder().encode(JSON.stringify(message))),
                    ),
                    Stream.runDrain,
                    Effect.fork,
                  );

                  // Handle incoming messages
                  yield* socket.run((data) =>
                    Effect.gen(function* () {
                      const text = new TextDecoder().decode(data);
                      const message = yield* Schema.decode(DevToolsMessage)(
                        JSON.parse(text),
                      );
                      yield* events.publish(message);
                      stats.eventCount++;
                    }).pipe(
                      Effect.catchAll((error) =>
                        Effect.logWarning(`Failed to decode message: ${error}`),
                      ),
                    ),
                  );
                }).pipe(
                  Effect.scoped,
                  Effect.ensuring(FiberMap.remove(connections, id)),
                ),
              );
            }),
        ),
      };
    }),
    dependencies: [],
    accessors: true,
  },
) {}

import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Stream from "effect/Stream";
import * as HttpRouter from "@effect/platform/HttpRouter";
import { RpcServer, RpcSerialization } from "@effect/rpc";
import { PluginRegistration } from "@effect-devtools/core";
import { DevToolsRpcs, AdminRpcs } from "@effect-devtools/core";
import { DevToolsServer } from "./DevToolsServer.js";
import { HttpServer } from "@effect/platform";

// DevTools RPC handlers layer
export const DevToolsRpcHandlers = DevToolsRpcs.toLayer(
  Effect.gen(function* () {
    yield* Effect.log("Creating DevTools RPC handlers");
    const server = yield* DevToolsServer;

    return {
      // Stream messages to connected clients
      MessageStream: () => 
        Effect.gen(function* () {
          yield* Effect.log("MessageStream RPC called - client connecting to stream");
          const stream = yield* server.getEvents();
          yield* Effect.log("MessageStream initialized successfully");
          return stream;
        }).pipe(
          Effect.tapError((error) => Effect.logError(`MessageStream setup failed: ${error}`)),
          Stream.unwrap,
          Stream.tap((msg) => Effect.log(`Streaming message: ${msg.type}`)),
          Stream.tapError((error) => Effect.logError(`MessageStream error: ${error}`)),
        ),

      // Publish a message to all connected clients
      PublishMessage: ({ message }) =>
        Effect.gen(function* () {
          yield* Effect.log(`PublishMessage RPC called with message type: ${message.type}`);
          yield* server.broadcast(message);
          yield* Effect.log(`Message broadcasted successfully: ${message.type}`);
        }).pipe(
          Effect.tapError((error) => Effect.logError(`Failed to publish message: ${error}`))
        ),

      // Register a plugin
      RegisterPlugin: ({ plugin }) =>
        Effect.gen(function* () {
          yield* Effect.log(`RegisterPlugin RPC called for plugin: ${plugin.id} (${plugin.name})`);
          const registration = new PluginRegistration({
            type: "plugin:register",
            plugin,
            timestamp: Date.now(),
          });
          yield* server.broadcast(registration);
          yield* Effect.log(`Successfully registered and broadcasted plugin: ${plugin.id}`);
        }).pipe(
          Effect.tapError((error) => Effect.logError(`Failed to register plugin: ${error}`))
        ),
    };
  }),
).pipe(Layer.provide(DevToolsServer.Default));

// Admin RPC handlers layer
export const AdminRpcHandlers = AdminRpcs.toLayer(
  Effect.gen(function* () {
    yield* Effect.log("Creating Admin RPC handlers");
    const server = yield* DevToolsServer;

    return {
      // Health check
      GetHealth: () =>
        Effect.gen(function* () {
          yield* Effect.log("GetHealth RPC called");
          const response = {
            status: "ok" as const,
            timestamp: Date.now(),
          };
          yield* Effect.log(`GetHealth responding with: ${JSON.stringify(response)}`);
          return response;
        }).pipe(
          Effect.tapError((error) => Effect.logError(`GetHealth failed: ${error}`))
        ),

      // Get server stats
      GetStats: () =>
        Effect.gen(function* () {
          yield* Effect.log("GetStats RPC called");
          const connectionCount = yield* server.getConnectionCount();
          const stats = {
            connections: connectionCount,
            events: server.state.stats.eventCount,
            timestamp: Date.now(),
          };
          yield* Effect.log(`GetStats responding with: ${JSON.stringify(stats)}`);
          return stats;
        }).pipe(
          Effect.tapError((error) => Effect.logError(`GetStats failed: ${error}`))
        ),
    };
  }),
).pipe(Layer.provide(DevToolsServer.Default));

import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import * as Layer from "effect/Layer";
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import { RpcClient, RpcSerialization } from "@effect/rpc";
import { NodeSocket } from "@effect/platform-node";
import { Socket } from "@effect/platform";
import { DevToolsRpcs, Plugin } from "@effect-devtools/core";

// Create WebSocket connection layer
const SocketLayer = Socket.layerWebSocket("ws://localhost:42069/rpc/ws");

// Create protocol layer
const WebSocketProtocol = RpcClient.layerProtocolSocket({
  retryTransientErrors: false,
}).pipe(
  Layer.provide(RpcSerialization.layerJson),
  Layer.provide(SocketLayer),
  Layer.provide(NodeSocket.layerWebSocketConstructor),
);

// Main program
const program = Effect.gen(function* () {
  yield* Effect.log("Starting WebSocket-only test...");
  
  yield* Effect.log("Creating WebSocket RPC client...");
  const client = yield* RpcClient.make(DevToolsRpcs).pipe(
    Effect.tap(() => Effect.log("DevTools RPC client instance created")),
    Effect.tapError((error) => Effect.logError(`Failed to create DevTools client: ${error}`))
  );
  yield* Effect.log("WebSocket RPC client created successfully!");

  // Register a plugin
  const plugin = new Plugin({
    id: "test-plugin",
    name: "Test Plugin",
    version: "1.0.0",
    capabilities: ["state", "action"],
  });

  yield* Effect.log(`Calling RegisterPlugin RPC for plugin: ${plugin.id}`);
  yield* client.RegisterPlugin({ plugin }).pipe(
    Effect.tap(() => Effect.log("RegisterPlugin RPC call succeeded")),
    Effect.tapError((error) => Effect.logError(`RegisterPlugin failed: ${error}`))
  );
  yield* Effect.log("Plugin registered successfully!");

  yield* Effect.log("Test completed!");
}).pipe(Effect.scoped);

// Run the program
NodeRuntime.runMain(
  program.pipe(
    Effect.provide(WebSocketProtocol),
    Effect.tapErrorCause((cause) => {
      return Effect.gen(function* () {
        yield* Effect.logError("Program failed with cause:");
        yield* Effect.logError(cause.toString());
      });
    }),
  ),
);
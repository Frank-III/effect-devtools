import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import * as Layer from "effect/Layer";
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import { RpcClient, RpcSerialization } from "@effect/rpc";
import { NodeSocket, NodeHttpClient } from "@effect/platform-node";
import { Socket } from "@effect/platform";
import {
  DevToolsRpcs,
  DevToolsMessage,
  Plugin,
  StateUpdate,
  ActionDispatch,
  ErrorReport,
  AdminRpcs,
} from "@effect-devtools/core";
import * as Console from "effect/Console";

// Test Admin HTTP client
const testAdmin = Effect.gen(function* () {
  yield* Effect.log("===== Testing Admin HTTP Client =====");
  
  // Create HTTP protocol layer for Admin
  const HttpLayer = RpcClient.layerProtocolHttp({
    url: "http://localhost:42069/rpc/admin",
  }).pipe(
    Layer.provide(RpcSerialization.layerJson),
    Layer.provide(NodeHttpClient.layerUndici),
  );
  
  const adminClient = yield* RpcClient.make(AdminRpcs);
  yield* Effect.log("Admin RPC client created successfully!");

  yield* Effect.log("Calling GetHealth RPC...");
  const health = yield* adminClient.GetHealth();
  yield* Console.log("Health check response:", health);

  yield* Effect.log("Calling GetStats RPC...");
  const stats = yield* adminClient.GetStats({});
  yield* Console.log("Stats response:", stats);
  
  yield* Effect.log("Admin client tests completed!");
}).pipe(
  Effect.scoped,
  Effect.provide(
    RpcClient.layerProtocolHttp({
      url: "http://localhost:42069/rpc/admin",
    }).pipe(
      Layer.provide(RpcSerialization.layerJson),
      Layer.provide(NodeHttpClient.layerUndici),
    )
  )
);

// Test DevTools WebSocket client
const testDevTools = Effect.gen(function* () {
  yield* Effect.log("===== Testing DevTools WebSocket Client =====");
  
  // Create WebSocket connection layer
  const SocketLayer = Socket.layerWebSocket("ws://localhost:42069/rpc/ws");
  
  // Create protocol layer
  const WebSocketProtocol = RpcClient.layerProtocolSocket({
    retryTransientErrors: true,
  }).pipe(
    Layer.provide(RpcSerialization.layerJson),
    Layer.provide(SocketLayer),
    Layer.provide(NodeSocket.layerWebSocketConstructor),
  );
  
  const devtoolClient = yield* RpcClient.make(DevToolsRpcs);
  yield* Effect.log("DevTools RPC client created successfully!");

  // Register a plugin
  const plugin = new Plugin({
    id: "test-plugin",
    name: "Test Plugin",
    version: "1.0.0",
    capabilities: ["state", "action"],
  });

  yield* Effect.log(`Registering plugin: ${plugin.id}`);
  yield* devtoolClient.RegisterPlugin({ plugin });
  yield* Effect.log("Plugin registered successfully!");

  // Subscribe to message stream
  yield* Effect.log("Starting message stream...");
  const messageStream = devtoolClient.MessageStream();

  // Fork the message stream to run in background
  yield* messageStream.pipe(
    Stream.tap((msg) => Effect.log(`Received message: ${msg.type}`)),
    Stream.runDrain,
    Effect.fork,
  );

  yield* Effect.log("Message stream started!");

  // Send some test messages
  yield* Effect.log("Sending test messages...");

  // Send state update
  const stateUpdate = new StateUpdate({
    type: "state:update",
    state: { test: "data", count: 1 },
    pluginId: plugin.id,
    timestamp: Date.now(),
  });
  yield* devtoolClient.PublishMessage({ message: stateUpdate });
  yield* Effect.log("State update sent!");

  // Send action dispatch
  const action = new ActionDispatch({
    type: "action:dispatch",
    pluginId: plugin.id,
    action: "TEST_ACTION",
    payload: { value: 42 },
    timestamp: Date.now(),
  });
  yield* devtoolClient.PublishMessage({ message: action });
  yield* Effect.log("Action dispatch sent!");

  // Send error report
  const errorReport = new ErrorReport({
    type: "error:report",
    pluginId: plugin.id,
    error: {
      message: "Test error",
      stack: new Error().stack,
    },
    timestamp: Date.now(),
  });
  yield* devtoolClient.PublishMessage({ message: errorReport });
  yield* Effect.log("Error report sent!");

  // Keep the program running for a bit to receive messages
  yield* Effect.log("Waiting for messages...");
  yield* Effect.sleep("3 seconds");

  yield* Effect.log("DevTools client tests completed!");
}).pipe(
  Effect.scoped,
  Effect.provide(
    RpcClient.layerProtocolSocket({
      retryTransientErrors: true,
    }).pipe(
      Layer.provide(RpcSerialization.layerJson),
      Layer.provide(Socket.layerWebSocket("ws://localhost:42069/rpc/ws")),
      Layer.provide(NodeSocket.layerWebSocketConstructor),
    )
  )
);

// Main program
const program = Effect.gen(function* () {
  yield* Effect.log("Starting full test program...");
  
  // Test Admin HTTP client
  yield* testAdmin;
  
  // Test DevTools WebSocket client
  yield* testDevTools;
  
  yield* Effect.log("All tests completed successfully!");
});

// Run the program
NodeRuntime.runMain(
  program.pipe(
    Effect.tapErrorCause((cause) => {
      return Effect.gen(function* () {
        yield* Effect.logError("Program failed with cause:");
        yield* Effect.logError(cause.toString());
      });
    }),
  ),
);
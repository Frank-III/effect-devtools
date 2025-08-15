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

const HttpLayer = RpcClient.layerProtocolHttp({
  url: "http://localhost:42069/rpc/admin",
}).pipe(
  Layer.provide(RpcSerialization.layerJson),
  Layer.provide(NodeHttpClient.layerUndici),
);

// Main program
const program = Effect.gen(function* () {
  yield* Effect.log("Starting test client program...");
  yield* Effect.log("Creating HTTP Admin RPC client...");

  // Test HTTP Admin client first
  const adminClient = yield* RpcClient.make(AdminRpcs).pipe(
    Effect.tap(() => Effect.log("Admin RPC client instance created")),
    Effect.tapError((error) => Effect.logError(`Failed to create Admin client: ${error}`))
  );
  yield* Effect.log("Admin RPC client created successfully!");

  yield* Effect.log("Calling GetHealth RPC...");
  const health = yield* adminClient.GetHealth().pipe(
    Effect.tap((result) => Effect.log(`GetHealth succeeded: ${JSON.stringify(result)}`)),
    Effect.tapError((error) => Effect.logError(`GetHealth failed: ${error}`))
  );
  yield* Console.log("Health check response: ", health);

  yield* Effect.log("Calling GetStats RPC...");
  const stats = yield* adminClient.GetStats({}).pipe(
    Effect.tap((result) => Effect.log(`GetStats succeeded: ${JSON.stringify(result)}`)),
    Effect.tapError((error) => Effect.logError(`GetStats failed: ${error}`))
  );
  yield* Console.log("Stats response: ", stats);

  // Now test WebSocket client
  yield* Effect.log("Creating WebSocket RPC client...");
  const devtoolClient = yield* RpcClient.make(DevToolsRpcs).pipe(
    Effect.tap(() => Effect.log("DevTools RPC client instance created")),
    Effect.tapError((error) => Effect.logError(`Failed to create DevTools client: ${error}`))
  );
  yield* Effect.log("DevTools WebSocket RPC client created successfully!");

  // Register a plugin
  const plugin = new Plugin({
    id: "test-plugin",
    name: "Test Plugin",
    version: "1.0.0",
    capabilities: ["state", "action"],
  });

  yield* Effect.log(`Calling RegisterPlugin RPC for plugin: ${plugin.id}`);
  yield* devtoolClient.RegisterPlugin({ plugin }).pipe(
    Effect.tap(() => Effect.log("RegisterPlugin RPC call succeeded")),
    Effect.tapError((error) => Effect.logError(`RegisterPlugin failed: ${error}`))
  );
  yield* Effect.log("Plugin registered successfully!");

  // Subscribe to message stream
  yield* Effect.log("Starting MessageStream subscription...");
  const messageStream = devtoolClient.MessageStream().pipe(
    Stream.tap((msg) => Effect.log(`MessageStream received: ${msg.type}`)),
    Stream.tapError((error) => Effect.logError(`MessageStream error: ${error}`))
  );

  // Fork the message stream to run in background
  yield* messageStream.pipe(
    Stream.tap((msg) => Effect.log(`Processing message from stream: ${msg.type}`)),
    Stream.runDrain,
    Effect.fork,
    Effect.tap(() => Effect.log("MessageStream forked to background")),
    Effect.tapError((error) => Effect.logError(`Failed to fork MessageStream: ${error}`))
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
  yield* devtoolClient.PublishMessage({ message: stateUpdate }).pipe(
    Effect.tap(() => Effect.log("PublishMessage for state update succeeded")),
    Effect.tapError((error) => Effect.logError(`PublishMessage for state update failed: ${error}`))
  );
  yield* Effect.log("State update sent!");

  // Send action dispatch
  const action = new ActionDispatch({
    type: "action:dispatch",
    pluginId: plugin.id,
    action: "TEST_ACTION",
    payload: { value: 42 },
    timestamp: Date.now(),
  });
  yield* devtoolClient.PublishMessage({ message: action }).pipe(
    Effect.tap(() => Effect.log("PublishMessage for action dispatch succeeded")),
    Effect.tapError((error) => Effect.logError(`PublishMessage for action dispatch failed: ${error}`))
  );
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
  yield* devtoolClient.PublishMessage({ message: errorReport }).pipe(
    Effect.tap(() => Effect.log("PublishMessage for error report succeeded")),
    Effect.tapError((error) => Effect.logError(`PublishMessage for error report failed: ${error}`))
  );
  yield* Effect.log("Error report sent!");

  // Keep the program running for a bit to receive messages
  yield* Effect.log("Waiting for messages...");
  yield* Effect.sleep("5 seconds");

  yield* Effect.log("Test completed successfully!");
}).pipe(Effect.scoped);

// Create layers for both clients
const MainLayer = Layer.mergeAll(HttpLayer, WebSocketProtocol);

// Run the program with proper layer management
NodeRuntime.runMain(
  program.pipe(
    Effect.provide(MainLayer),
    Effect.tapErrorCause((cause) => {
      return Effect.gen(function* () {
        yield* Effect.logError("Program failed with cause:");
        yield* Effect.logError(cause.toString());
      });
    }),
  ),
);

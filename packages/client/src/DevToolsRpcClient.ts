import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Stream from "effect/Stream";
import { RpcClient, RpcSerialization } from "@effect/rpc";
import { Socket } from "@effect/platform";
import { BrowserSocket } from "@effect/platform-browser";
import {
  DevToolsRpcs,
  DevToolsConfig,
  DevToolsMessage,
  Plugin,
} from "@effect-devtools/core";
import { ManagedRuntime } from "effect";

// Create the Socket layer following Bunnings example pattern
const SocketLayer = Layer.unwrapEffect(
  Effect.gen(function* () {
    const config = yield* DevToolsConfig;
    const url = `ws://${config.host}:${config.port}/rpc/ws`;
    yield* Effect.log(`Creating WebSocket connection to: ${url}`);
    return Socket.layerWebSocket(url);
  }),
);

// Create the RPC client service
export class DevToolsRpcClient extends Effect.Service<DevToolsRpcClient>()(
  "DevToolsRpcClient",
  {
    scoped: Effect.gen(function* () {
      yield* Effect.log("Initializing DevToolsRpcClient");

      // Create the RPC client - expect layers to be provided externally
      const client = yield* RpcClient.make(DevToolsRpcs).pipe(
        Effect.tap(() => Effect.log("RPC client created successfully")),
        Effect.tapError((error) =>
          Effect.logError(`RPC client creation failed: ${error}`),
        ),
      );

      // Yield to allow WebSocket connection to establish
      yield* Effect.yieldNow();
      yield* Effect.log("Yielded for WebSocket connection");

      // Wait a moment for the connection to establish
      yield* Effect.sleep("100 millis");
      yield* Effect.log("Waited for connection establishment");

      // Subscribe to the message stream
      const messageStream = client.MessageStream();

      return {
        // Stream messages from the server
        messages: messageStream,

        // Publish a message to the server
        send: (message: DevToolsMessage) =>
          client.PublishMessage({ message }).pipe(
            Effect.tap(() =>
              Effect.log(`Successfully sent message: ${message.type}`),
            ),
            Effect.tapError((error) =>
              Effect.logError(
                `Failed to send message: ${JSON.stringify(error)}`,
              ),
            ),
          ),

        // Register a plugin
        registerPlugin: (plugin: Plugin) =>
          client.RegisterPlugin({ plugin }).pipe(
            Effect.tap(() => Effect.log(`Registered plugin: ${plugin.id}`)),
            Effect.catchAll((error) =>
              Effect.logError(`Failed to register plugin: ${error}`).pipe(
                Effect.andThen(Effect.fail(error)),
              ),
            ),
          ),
      };
    }),
    dependencies: [
      RpcClient.layerProtocolSocket({
        retryTransientErrors: true,
      }).pipe(
        Layer.provide(RpcSerialization.layerJson),
        Layer.provide(SocketLayer),
        Layer.provide(BrowserSocket.layerWebSocketConstructor),
      ),
      DevToolsConfig.Default,
    ],
    accessors: true,
  },
) {}

// Helper to create a managed runtime with the RPC client
export const createDevToolsRpcClient = (
  config?: Partial<typeof DevToolsConfig.Identifier>,
) => {
  const layer = DevToolsRpcClient.Default.pipe(
    Layer.provide(
      config ? DevToolsConfig.layer(config) : DevToolsConfig.Default,
    ),
  );

  return ManagedRuntime.make(layer);
};

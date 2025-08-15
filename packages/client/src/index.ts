// Export the old client for backward compatibility (temporarily)
export * from "./DevToolsClient.js";

// Export the new RPC client
export * from "./DevToolsRpcClient.js";

import * as Effect from "effect/Effect";
import * as Runtime from "effect/Runtime";
import * as Layer from "effect/Layer";
import {
  DevToolsClient,
  PluginClient,
  makeDevToolsClient,
} from "./DevToolsClient.js";
import { DevToolsConfig, DevToolsMessage } from "@effect-devtools/core";
import { ManagedRuntime } from "effect";
import {
  DevToolsRpcClient,
  createDevToolsRpcClient,
} from "./DevToolsRpcClient.js";

// Keep the old API for backward compatibility
export const createDevToolsClient = (
  config?: Partial<typeof DevToolsConfig.Identifier>,
) => {
  // Use the new RPC client instead
  return createDevToolsRpcClient(config);
};

export const connectToDevTools = Effect.fn("connectToDevTools")(function* () {
  const client = yield* DevToolsRpcClient;
  yield* Effect.log("Connected to DevTools server");

  return client;
});

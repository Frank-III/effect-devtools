export * from "./schemas";
export * from "./rpc";

import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

// Define the configuration structure using Config API
export const devToolsConfig = Config.all({
  port: Config.withDefault(Config.port("DEVTOOLS_PORT"), 42069),
  host: Config.withDefault(Config.string("DEVTOOLS_HOST"), "localhost"),
  enableSSE: Config.withDefault(Config.boolean("DEVTOOLS_ENABLE_SSE"), true),
  enableWebSocket: Config.withDefault(
    Config.boolean("DEVTOOLS_ENABLE_WEBSOCKET"),
    true,
  ),
  maxReconnectAttempts: Config.withDefault(
    Config.integer("DEVTOOLS_MAX_RECONNECT_ATTEMPTS"),
    5,
  ),
  reconnectDelay: Config.withDefault(
    Config.integer("DEVTOOLS_RECONNECT_DELAY"),
    1000,
  ),
});

// Create the service
export class DevToolsConfig extends Effect.Service<DevToolsConfig>()(
  "DevToolsConfig",
  {
    effect: devToolsConfig,
    dependencies: [],
  },
) {
  // Helper to create a layer with custom config
  static layer = (config?: Partial<typeof DevToolsConfig.Identifier>) =>
    Layer.succeed(DevToolsConfig, {
      _tag: "DevToolsConfig",
      port: config?.port ?? 42069,
      host: config?.host ?? "localhost",
      enableSSE: config?.enableSSE ?? true,
      enableWebSocket: config?.enableWebSocket ?? true,
      maxReconnectAttempts: config?.maxReconnectAttempts ?? 5,
      reconnectDelay: config?.reconnectDelay ?? 1000,
    });
}

import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Stream from "effect/Stream";
import * as PubSub from "effect/PubSub";
import * as Mailbox from "effect/Mailbox";
import * as Socket from "@effect/platform/Socket";
import * as Reactivity from "@effect/experimental/Reactivity";
import * as Schema from "effect/Schema";
import { DevToolsMessage, DevToolsConfig } from "@effect-devtools/core";
import { BrowserSocket } from "@effect/platform-browser";

export class DevToolsClient extends Effect.Service<DevToolsClient>()(
  "DevToolsClient",
  {
    scoped: Effect.gen(function* () {
      const config = yield* DevToolsConfig;
      const url = `ws://${config.host}:${config.port}/rpc/ws`;

      const socket = yield* Socket.makeWebSocket(url);
      const messages = yield* PubSub.unbounded<DevToolsMessage>();
      const reactivity = yield* Reactivity.Reactivity;
      const write = yield* socket.writer;

      yield* socket
        .run((data) => {
          Effect.fn("DevToolsClient.handleMessage")(
            function* () {
              const text = new TextDecoder().decode(data);
              const message = yield* Schema.decode(DevToolsMessage)(
                JSON.parse(text),
              );
              yield* Effect.annotateCurrentSpan({
                "message.type": message.type,
                "message.pluginId":
                  "pluginId" in message ? message.pluginId : "none",
              });
              yield* messages.publish(message);

              yield* reactivity.invalidate([message.type]);
              if ("pluginId" in message && message.pluginId) {
                yield* reactivity.invalidate([`plugin:${message.pluginId}`]);
              }
            },
            Effect.catchAll((error) =>
              Effect.logWarning(`Failed to decode message: ${error}`),
            ),
          );
        })
        .pipe(Effect.fork);

      yield* Effect.yieldNow();

      return {
        send: Effect.fn("DevToolsClient.send")(function* (
          message: DevToolsMessage,
        ) {
          yield* Effect.annotateCurrentSpan({
            "message.type": message.type,
            "message.pluginId":
              "pluginId" in message ? message.pluginId : "none",
          });
          yield* write(new TextEncoder().encode(JSON.stringify(message)));
        }),

        subscribe: (filter?: (message: DevToolsMessage) => boolean) =>
          Effect.map(PubSub.subscribe(messages), (queue) =>
            Stream.fromQueue(queue).pipe(
              filter ? Stream.filter(filter) : (x) => x,
            ),
          ),

        query: <A>(keys: Array<string>, compute: Effect.Effect<A>) =>
          reactivity.query(keys, compute),

        stream: <A>(keys: Array<string>, compute: Effect.Effect<A>) =>
          reactivity.stream(keys, compute),

        invalidate: (keys: Array<string>) => reactivity.invalidate(keys),
      };
    }),
    dependencies: [
      Reactivity.layer,
      DevToolsConfig.Default,
      BrowserSocket.layerWebSocketConstructor,
    ],
    accessors: true,
  },
) {}

export const makeDevToolsClient = (
  config?: Partial<typeof DevToolsConfig.Identifier>,
) => {
  return DevToolsClient.Default.pipe(
    config ? Layer.provide(DevToolsConfig.layer(config)) : (x) => x,
  );
};

export interface PluginInterface {
  id: string;
  name: string;
  version: string;
  icon?: string;

  register(): Effect.Effect<void>;
  unregister(): Effect.Effect<void>;
  sendState(state: unknown): Effect.Effect<void>;
  dispatch(action: string, payload: unknown): Effect.Effect<void>;
}

export class PluginClient extends Effect.Service<PluginClient>()(
  "PluginClient",
  {
    effect: Effect.gen(function* () {
      const client = yield* DevToolsClient;
      const plugins = new Map<string, PluginInterface>();

      return {
        register: Effect.fn("PluginClient.register")(function* (
          plugin: PluginInterface,
        ) {
          yield* Effect.annotateCurrentSpan({
            "plugin.id": plugin.id,
            "plugin.name": plugin.name,
            "plugin.version": plugin.version,
          });
          plugins.set(plugin.id, plugin);
          yield* client.send({
            type: "plugin:register",
            plugin: {
              id: plugin.id,
              name: plugin.name,
              version: plugin.version,
              icon: plugin.icon,
              capabilities: [],
            },
            timestamp: Date.now(),
          } as DevToolsMessage);
          yield* plugin.register();
        }),

        unregister: (pluginId: string) =>
          Effect.gen(function* () {
            const plugin = plugins.get(pluginId);
            if (plugin) {
              yield* plugin.unregister();
              plugins.delete(pluginId);
              yield* client.send({
                type: "plugin:unregister",
                pluginId,
                payload: { id: pluginId },
                timestamp: Date.now(),
              } as DevToolsMessage);
            }
          }),

        sendState: (pluginId: string, state: unknown) =>
          Effect.gen(function* () {
            yield* client.send({
              type: "state:update",
              pluginId,
              state,
              timestamp: Date.now(),
            } as DevToolsMessage);
          }),

        dispatch: (pluginId: string, action: string, payload: unknown) =>
          Effect.gen(function* () {
            yield* client.send({
              type: "action:dispatch",
              pluginId,
              action,
              payload,
              timestamp: Date.now(),
            } as DevToolsMessage);
          }),
      };
    }),
    dependencies: [DevToolsClient.Default],
    accessors: true,
  },
) {}

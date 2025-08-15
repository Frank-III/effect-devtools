import { createContext, useContext, createSignal, onCleanup } from "solid-js";
import * as Runtime from "effect/Runtime";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import type { JSX } from "solid-js";
import {
  DevToolsRpcClient,
  createDevToolsClient,
} from "@effect-devtools/client";
import type { DevToolsEvent, DevToolsMessage } from "@effect-devtools/core";
import { DevToolsConfig } from "@effect-devtools/core";
import { ManagedRuntime } from "effect";
import { ConfigError } from "effect/ConfigError";

export type DevToolRuntime = ManagedRuntime.ManagedRuntime<
  DevToolsRpcClient,
  ConfigError
>;

interface DevToolsContextValue {
  runtime: DevToolRuntime;
  send: (event: DevToolsEvent) => Promise<void>;
  subscribe: (
    type: string,
    callback: (event: DevToolsMessage) => void,
  ) => () => void;
  createQuery: <A>(
    keys: string[],
    compute: () => Promise<A>,
  ) => () => A | undefined;
}

const DevToolsContext = createContext<DevToolsContextValue>();

interface DevToolsProviderProps {
  children: JSX.Element;
  config?: Partial<typeof DevToolsConfig.Identifier>;
}

export function DevToolsProvider(props: DevToolsProviderProps) {
  const runtime = createDevToolsClient(props.config);

  const value: DevToolsContextValue = {
    runtime,

    send: (event: DevToolsEvent) => {
      console.log("Sending event:", event);
      return runtime.runPromise(
        Effect.gen(function* () {
          const client = yield* DevToolsRpcClient;
          yield* client.send(event as DevToolsMessage);
        }),
      );
    },

    subscribe: (type: string, callback: (event: DevToolsMessage) => void) => {
      const cancel = runtime.runFork(
        Effect.gen(function* () {
          const client = yield* DevToolsRpcClient;
          // Subscribe to the message stream and filter by type
          yield* client.messages.pipe(
            Stream.filter((e) => e.type === type),
            Stream.tap((event) => Effect.sync(() => callback(event))),
            Stream.runDrain,
          );
        }).pipe(Effect.scoped),
      );
      return () => cancel.unsafeInterruptAsFork(cancel.id());
    },

    createQuery: <A,>(keys: string[], compute: () => Promise<A>) => {
      const [data, setData] = createSignal<A>();

      // For now, just run the compute function directly
      // TODO: Implement proper reactivity with the RPC client
      const fiber = runtime.runFork(
        Effect.gen(function* () {
          const result = yield* Effect.promise(compute);
          setData(() => result as A);
        }),
      );

      onCleanup(() => fiber.unsafeInterruptAsFork(fiber.id()));

      return data;
    },
  };

  return (
    <DevToolsContext.Provider value={value}>
      {props.children}
    </DevToolsContext.Provider>
  );
}

export function useDevTools() {
  const context = useContext(DevToolsContext);
  if (!context) {
    throw new Error("useDevTools must be used within DevToolsProvider");
  }
  return context;
}

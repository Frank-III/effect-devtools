import { render } from "solid-js/web";
import { Component, createSignal, onMount } from "solid-js";
import { DevTools } from "@effect-devtools/ui";
import type { DevToolRuntime } from "@effect-devtools/ui";
import * as Effect from "effect/Effect";
import * as Runtime from "effect/Runtime";
import {
  connectToDevTools,
  createDevToolsClient,
  DevToolsRpcClient,
} from "@effect-devtools/client";
import {
  DevToolsMessage,
  Plugin,
  PluginRegistration,
  StateUpdate,
  ActionDispatch,
  ErrorReport,
} from "@effect-devtools/core";
import { Stream } from "effect";
import { set } from "effect/HashMap";

function App(): Component {
  const [logs, setLogs] = createSignal<string[]>([]);
  const [count, setCount] = createSignal(0);
  const [runtime, setRuntime] = createSignal<DevToolRuntime>();

  onMount(async () => {
    const rt = createDevToolsClient();
    setRuntime(rt);

    rt.runPromise(
      Effect.gen(function* () {
        yield* Effect.log("Attempting to get DevToolsRpcClient...");
        const client = yield* DevToolsRpcClient;
        yield* Effect.log("Got DevToolsRpcClient instance");

        // Start listening to messages from the server
        yield* Effect.log("Setting up message stream...");
        yield* client.messages.pipe(
          Stream.tap((msg) =>
            Effect.gen(function* () {
              yield* Effect.log(`Received message: ${JSON.stringify(msg)}`);
              addLog(`Received: ${msg.type}`);
            }),
          ),
          Stream.runDrain,
          Effect.fork,
          Effect.tap(() => Effect.log("Message stream started")),
          Effect.tapError((error) =>
            Effect.logError(`Message stream error: ${error}`),
          ),
        );

        // Register the plugin with the server
        yield* Effect.log("Registering plugin...");
        const plugin = new Plugin({
          id: "example-plugin",
          name: "Example Plugin",
          version: "1.0.0",
          capabilities: ["state", "action"],
        });

        yield* client.registerPlugin(plugin).pipe(
          Effect.tap(() => Effect.log("Plugin registered successfully")),
          Effect.tapError((error) =>
            Effect.logError(`Plugin registration failed: ${error}`),
          ),
        );
        addLog("Connected to DevTools and registered plugin");
      }).pipe(
        Effect.tapError((error) =>
          Effect.logError(`Connection setup error: ${error}`),
        ),
      ),
    );
  });

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs((prev) => [...prev, `[${timestamp}] ${message}`]);
  };

  const sendEvent = async () => {
    const rt = runtime();
    if (!rt) {
      console.error("Runtime not available");
      addLog("Error: Runtime not available");
      return;
    }

    try {
      await rt.runPromise(
        Effect.gen(function* () {
          const client = yield* DevToolsRpcClient;
          yield* Effect.log("Sending state update...");
          const message = new StateUpdate({
            type: "state:update",
            state: { count: count() },
            pluginId: "example-plugin",
            timestamp: Date.now(),
          });
          yield* client.send(message);
          addLog(`Sent state update: count = ${count()}`);
        }),
      );
    } catch (error) {
      console.error("Failed to send event:", error);
      addLog(`Error sending event: ${error}`);
    }
  };

  const sendAction = async () => {
    const rt = runtime();
    if (!rt) {
      console.error("Runtime not available");
      addLog("Error: Runtime not available");
      return;
    }

    try {
      await rt.runPromise(
        Effect.gen(function* () {
          const client = yield* DevToolsRpcClient;
          yield* Effect.log("Sending action dispatch...");
          const message = new ActionDispatch({
            type: "action:dispatch",
            pluginId: "example-plugin",
            action: "INCREMENT",
            payload: { amount: 1 },
            timestamp: Date.now(),
          });
          yield* client.send(message).pipe(
            Effect.tap(() =>
              Effect.gen(function* () {
                yield* Effect.log("Action sent successfully");
                setCount((c) => c + 1);
                addLog(`Dispatched INCREMENT action`);
              }),
            ),
            Effect.tapError((error) =>
              Effect.gen(function* () {
                yield* Effect.logError(`Failed to send action: ${error}`);
                addLog(`Error sending action: ${error}`);
              }),
            ),
          );
        }),
      );
    } catch (error) {
      console.error("Failed to send action:", error);
      addLog(`Error sending action: ${error}`);
    }
  };

  const sendError = async () => {
    const rt = runtime();
    if (!rt) {
      console.error("Runtime not available");
      addLog("Error: Runtime not available");
      return;
    }

    try {
      await rt.runPromise(
        Effect.gen(function* () {
          const client = yield* DevToolsRpcClient;
          yield* Effect.log("Sending error report...");
          const message = new ErrorReport({
            type: "error:report",
            pluginId: "example-plugin",
            error: {
              message: "Example error",
              stack: new Error().stack,
            },
            timestamp: Date.now(),
          });
          yield* client.send(message);
          addLog(`Sent error report`);
        }),
      );
    } catch (error) {
      console.error("Failed to send error:", error);
      addLog(`Error sending error report: ${error}`);
    }
  };

  return (
    <>
      <div class="container">
        <h1>Effect DevTools Example</h1>
        <p>
          This example demonstrates the Effect DevTools with WebSocket
          communication.
        </p>

        <div>
          <h2>Counter: {count()}</h2>
          <button onClick={sendAction}>Increment</button>
          <button onClick={sendEvent}>Send State</button>
          <button onClick={sendError}>Send Error</button>
        </div>

        <div class="log">
          <h3>Event Log</h3>
          {logs().map((log) => (
            <div class="log-entry">{log}</div>
          ))}
        </div>
      </div>

      <DevTools
        config={{
          defaultOpen: true,
          position: "bottom-right",
          panelHeight: 400,
          openHotkey: ["Shift", "D"],
        }}
        plugins={[
          {
            id: "example",
            name: "Example Tab",
            render: () => (
              <div>
                <h2>Example Plugin Tab</h2>
                <p>Count: {count()}</p>
                <p>This is a custom plugin tab that can display any content.</p>
              </div>
            ),
          },
        ]}
      />
    </>
  );
}

render(() => <App />, document.getElementById("app")!);

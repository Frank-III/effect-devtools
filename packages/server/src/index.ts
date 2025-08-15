export * from "./DevToolsServer.js";
export * from "./DevToolsRpcServer.js";

import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeHttpServer from "@effect/platform-node/NodeHttpServer";
import * as HttpRouter from "@effect/platform/HttpRouter";
import { createServer } from "node:http";
import { RpcServer, RpcSerialization } from "@effect/rpc";
import { DevToolsConfig } from "@effect-devtools/core";
import { DevToolsRpcs, AdminRpcs } from "@effect-devtools/core";
import { DevToolsRpcHandlers, AdminRpcHandlers } from "./DevToolsRpcServer.js";
import {
  HttpMiddleware,
  HttpServer,
  HttpServerRequest,
} from "@effect/platform";
import { NodeSocket } from "@effect/platform-node";

// Create the main server with manual WebSocket and HTTP handling
export const ServerLive = Effect.gen(function* () {
  const config = yield* DevToolsConfig;
  
  yield* Effect.log(`Starting DevTools server on port ${config.port}`);
  
  // Create the WebSocket RPC app manually
  const wsApp = yield* RpcServer.toHttpAppWebsocket(DevToolsRpcs, {
    spanPrefix: "DevToolsRpc",
  }).pipe(
    Effect.provide(DevToolsRpcHandlers),
    Effect.provide(RpcSerialization.layerJson),
  );
  
  // Create the Admin HTTP RPC app manually
  const adminApp = yield* RpcServer.toHttpApp(AdminRpcs, {
    spanPrefix: "AdminRpc",
  }).pipe(
    Effect.provide(AdminRpcHandlers),
    Effect.provide(RpcSerialization.layerJson),
  );
  
  // Create the main router
  return HttpRouter.empty.pipe(
    HttpRouter.mountApp(
      "/rpc/ws",
      Effect.gen(function* () {
        yield* Effect.log("WebSocket upgrade request received at /rpc/ws");
        const req = yield* HttpServerRequest.HttpServerRequest;
        const _ = yield* req.upgrade;
        yield* Effect.log("Successfully upgraded to WebSocket");
        return yield* wsApp;
      }).pipe(
        Effect.tapError((error) => Effect.logError(`WebSocket upgrade failed: ${error}`))
      ),
    ),
    HttpRouter.mountApp(
      "/rpc/admin",
      Effect.gen(function* () {
        yield* Effect.log("Admin HTTP request received at /rpc/admin");
        return yield* adminApp;
      }).pipe(
        Effect.tapError((error) => Effect.logError(`Admin HTTP request failed: ${error}`))
      ),
    ),
    HttpServer.serve(HttpMiddleware.logger),
  );
}).pipe(
  Layer.unwrapEffect,
  Layer.provide(
    Effect.gen(function* () {
      const config = yield* DevToolsConfig;
      return NodeHttpServer.layer(createServer, { port: config.port });
    }).pipe(
      Layer.unwrapEffect,
      Layer.provide(DevToolsConfig.Default),
    ),
  ),
);

export const runDevToolsServer = (
  config?: Partial<typeof DevToolsConfig.Identifier>,
) => {
  const layer = ServerLive.pipe(
    Layer.provide(
      config ? DevToolsConfig.layer(config) : DevToolsConfig.Default,
    ),
    Layer.provide(Layer.scope),
  );

  return Layer.launch(layer).pipe(
    Effect.tapBoth({
      onFailure: (error) =>
        Effect.logError(`Failed to start DevTools server: ${error}`),
      onSuccess: () =>
        Effect.gen(function* () {
          const cfg = yield* DevToolsConfig;
          yield* Effect.log(`DevTools server started on port ${cfg.port}
- WebSocket RPC: ws://${cfg.host}:${cfg.port}/rpc/ws
- Admin HTTP RPC: http://${cfg.host}:${cfg.port}/rpc/admin`);
        }).pipe(Effect.provide(DevToolsConfig.layer(config ?? {}))),
    }),
    NodeRuntime.runMain,
  );
};

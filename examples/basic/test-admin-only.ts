import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import { RpcClient, RpcSerialization } from "@effect/rpc";
import { NodeHttpClient } from "@effect/platform-node";
import { AdminRpcs } from "@effect-devtools/core";

// Create HTTP protocol layer for Admin
const HttpLayer = RpcClient.layerProtocolHttp({
  url: "http://localhost:42069/rpc/admin",
}).pipe(
  Layer.provide(RpcSerialization.layerJson),
  Layer.provide(NodeHttpClient.layerUndici),
);

// Main program
const program = Effect.gen(function* () {
  yield* Effect.log("Starting HTTP Admin test...");
  
  yield* Effect.log("Creating HTTP Admin RPC client...");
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
  yield* Effect.log(`Health check response: ${JSON.stringify(health)}`);

  yield* Effect.log("Calling GetStats RPC...");
  const stats = yield* adminClient.GetStats({}).pipe(
    Effect.tap((result) => Effect.log(`GetStats succeeded: ${JSON.stringify(result)}`)),
    Effect.tapError((error) => Effect.logError(`GetStats failed: ${error}`))
  );
  yield* Effect.log(`Stats response: ${JSON.stringify(stats)}`);

  yield* Effect.log("Test completed!");
}).pipe(Effect.scoped);

// Run the program
NodeRuntime.runMain(
  program.pipe(
    Effect.provide(HttpLayer),
    Effect.tapErrorCause((cause) => {
      return Effect.gen(function* () {
        yield* Effect.logError("Program failed with cause:");
        yield* Effect.logError(cause.toString());
      });
    }),
  ),
);
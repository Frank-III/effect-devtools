import { Rpc, RpcGroup } from "@effect/rpc";
import { Schema } from "effect";
import { DevToolsMessage, Plugin } from "./schemas.js";

// Health check response
export const HealthResponse = Schema.Struct({
  status: Schema.Literal("ok"),
  timestamp: Schema.Number,
});

// Stats response
export const StatsResponse = Schema.Struct({
  connections: Schema.Number,
  events: Schema.Number,
  timestamp: Schema.Number,
});

// Define RPC group for real-time event streaming
export class DevToolsRpcs extends RpcGroup.make(
  // Stream messages to clients
  Rpc.make("MessageStream", {
    success: DevToolsMessage,
    stream: true,
  }),
  // Publish a message
  Rpc.make("PublishMessage", {
    payload: {
      message: DevToolsMessage,
    },
    success: Schema.Void,
  }),
  // Register a plugin
  Rpc.make("RegisterPlugin", {
    payload: {
      plugin: Plugin,
    },
    success: Schema.Void,
  }),
) {}

// Admin RPC group for health checks and stats
export class AdminRpcs extends RpcGroup.make(
  // Health check
  Rpc.make("GetHealth", {
    success: HealthResponse,
  }),
  // Get server stats
  Rpc.make("GetStats", {
    success: StatsResponse,
  }),
) {}
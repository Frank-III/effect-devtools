import { Schema } from "effect";

export class DevToolsEvent extends Schema.Class<DevToolsEvent>("DevToolsEvent")(
  {
    type: Schema.String,
    payload: Schema.Unknown,
    pluginId: Schema.optional(Schema.String),
    timestamp: Schema.Number,
    metadata: Schema.optional(
      Schema.Record({
        key: Schema.String,
        value: Schema.Unknown,
      }),
    ),
  },
) {}

export class Plugin extends Schema.Class<Plugin>("Plugin")({
  id: Schema.String,
  name: Schema.String,
  version: Schema.String,
  icon: Schema.optional(Schema.String),
  capabilities: Schema.Array(Schema.String),
}) {}

export const EventType = Schema.Literal(
  "plugin:register",
  "plugin:unregister",
  "state:update",
  "action:dispatch",
  "error:report",
  "devtools:open",
  "devtools:close",
  "devtools:resize",
);

export type EventType = Schema.Schema.Type<typeof EventType>;

export class PluginRegistration extends Schema.Class<PluginRegistration>(
  "PluginRegistration",
)({
  type: Schema.Literal("plugin:register"),
  plugin: Plugin,
  timestamp: Schema.Number,
}) {}

export class StateUpdate extends Schema.Class<StateUpdate>("StateUpdate")({
  type: Schema.Literal("state:update"),
  pluginId: Schema.String,
  state: Schema.Unknown,
  timestamp: Schema.Number,
}) {}

export class ActionDispatch extends Schema.Class<ActionDispatch>(
  "ActionDispatch",
)({
  type: Schema.Literal("action:dispatch"),
  pluginId: Schema.String,
  action: Schema.String,
  payload: Schema.Unknown,
  timestamp: Schema.Number,
}) {}

export class ErrorReport extends Schema.Class<ErrorReport>("ErrorReport")({
  type: Schema.Literal("error:report"),
  pluginId: Schema.optional(Schema.String),
  error: Schema.Struct({
    message: Schema.String,
    stack: Schema.optional(Schema.String),
    code: Schema.optional(Schema.String),
  }),
  timestamp: Schema.Number,
}) {}

export const DevToolsMessage = Schema.Union(
  PluginRegistration,
  StateUpdate,
  ActionDispatch,
  ErrorReport,
  DevToolsEvent,
);

export type DevToolsMessage = Schema.Schema.Type<typeof DevToolsMessage>;

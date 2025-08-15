#!/usr/bin/env node

import { runDevToolsServer } from "@effect-devtools/server";

console.log("Starting standalone DevTools server on port 42069...");
runDevToolsServer({ port: 42069, host: "localhost" });
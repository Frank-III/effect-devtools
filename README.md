# Effect DevTools

Developer tools for Effect applications with real-time WebSocket communication, built using Effect's native Socket API and Solid.js for the UI. Inspired by [TanStack DevTools](https://github.com/TanStack/devtools) architecture and UI design.

## Architecture

This project follows the architecture outlined in `docs/effect-devtools-analysis-v2.md`:

- **WebSocket Communication**: Uses Effect's built-in Socket API for real-time messaging
- **Service Pattern**: Leverages `Effect.Service` for clean service definitions
- **Reactive Updates**: PubSub + Reactivity for automatic UI updates
- **Type Safety**: Full type inference with Effect Schema
- **UI Components**: Adapted from TanStack DevTools using Solid.js

## Packages

### @effect-devtools/core
Shared schemas and types using Effect Schema for type-safe communication.

### @effect-devtools/server
WebSocket server implementation using Effect's platform HTTP server with upgrade support.

### @effect-devtools/client
Browser client with WebSocket connection and reactive queries using Effect's Reactivity.

### @effect-devtools/ui
Solid.js UI components for the DevTools panel, with UI patterns and design inspired by [TanStack DevTools](https://github.com/TanStack/devtools).

## Getting Started

1. Install dependencies:
```bash
pnpm install
```

2. Build all packages:
```bash
pnpm build
```

3. Run the example:
```bash
cd examples/basic
pnpm server  # In one terminal - starts DevTools server
pnpm dev     # In another terminal - starts Vite dev server
```

## Usage

```typescript
import { DevTools } from '@effect-devtools/ui'
import { createDevToolsClient } from '@effect-devtools/client'

// Create client
const runtime = createDevToolsClient({
  host: 'localhost',
  port: 42069
})

// Add DevTools UI to your app
<DevTools
  config={{
    defaultOpen: true,
    position: 'bottom-right',
    openHotkey: ['Shift', 'D']
  }}
  plugins={[
    // Custom plugin tabs
  ]}
/>
```

## Key Features

- Real-time WebSocket communication
- Plugin system for extensibility
- Reactive updates with Effect's Reactivity
- Type-safe event handling with Effect Schema
- Resizable panel with drag handle
- Keyboard shortcuts support
- Dark theme UI

## Development

```bash
# Run in watch mode
pnpm dev

# Run tests
pnpm test

# Type checking
pnpm typecheck
```

## License

MIT
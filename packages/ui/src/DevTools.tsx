import { createSignal, createEffect, onCleanup } from "solid-js";
import type { JSX } from "solid-js";
import { Trigger } from "./components/Trigger.js";
import { MainPanel } from "./components/MainPanel.js";
import { Tabs } from "./components/Tabs.js";
import { TabContent } from "./components/TabContent.js";
import { DevToolsProvider } from "./context/DevToolsProvider.js";
import { DevToolsConfig } from "@effect-devtools/core";

export interface DevToolsPlugin {
  id: string;
  name: string;
  icon?: () => JSX.Element;
  render: () => JSX.Element;
}

export interface DevToolsProps {
  config?: Partial<typeof DevToolsConfig.Identifier> & {
    defaultOpen?: boolean;
    hideUntilHover?: boolean;
    position?: string;
    panelHeight?: number;
    openHotkey?: string[];
  };
  plugins?: DevToolsPlugin[];
}

export function DevTools(props: DevToolsProps) {
  const [isOpen, setIsOpen] = createSignal(props.config?.defaultOpen || false);
  const [activeTab, setActiveTab] = createSignal("overview");
  const [height, setHeight] = createSignal(props.config?.panelHeight || 400);

  const defaultTabs = [
    {
      id: "overview",
      label: "Overview",
      icon: () => (
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
          <line x1="9" y1="9" x2="15" y2="9" />
          <line x1="9" y1="15" x2="15" y2="15" />
        </svg>
      ),
    },
    {
      id: "plugins",
      label: "Plugins",
      icon: () => (
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path d="M8 6h10" />
          <path d="M6 12h9" />
          <path d="M11 18h7" />
        </svg>
      ),
    },
    {
      id: "settings",
      label: "Settings",
      icon: () => (
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
        >
          <circle cx="12" cy="12" r="3" />
          <path d="M12 1v6m0 6v6m4.22-13.22l4.24 4.24M1.54 1.54l4.24 4.24M20.46 20.46l-4.24-4.24M1.54 20.46l4.24-4.24" />
        </svg>
      ),
    },
  ];

  const pluginTabs = (props.plugins || []).map((plugin) => ({
    id: `plugin-${plugin.id}`,
    label: plugin.name,
    icon: plugin.icon,
  }));

  const allTabs = [...defaultTabs, ...pluginTabs];

  const defaultPanels = [
    {
      id: "overview",
      content: () => (
        <div>
          <h2>Effect DevTools</h2>
          <p>
            Connected to server at {props.config?.host || "localhost"}:
            {props.config?.port || 42069}
          </p>
        </div>
      ),
    },
    {
      id: "plugins",
      content: () => (
        <div>
          <h2>Registered Plugins</h2>
          {props.plugins?.length ? (
            <ul>
              {props.plugins.map((plugin) => (
                <li>
                  {plugin.name} ({plugin.id})
                </li>
              ))}
            </ul>
          ) : (
            <p>No plugins registered</p>
          )}
        </div>
      ),
    },
    {
      id: "settings",
      content: () => (
        <div>
          <h2>Settings</h2>
          <p>Configure your DevTools preferences here</p>
        </div>
      ),
    },
  ];

  const pluginPanels = (props.plugins || []).map((plugin) => ({
    id: `plugin-${plugin.id}`,
    content: plugin.render,
  }));

  const allPanels = [...defaultPanels, ...pluginPanels];

  createEffect(() => {
    if (props.config?.openHotkey) {
      const hotkeys = props.config.openHotkey;
      const handleKeyDown = (e: KeyboardEvent) => {
        const pressed: string[] = [];
        if (e.altKey) pressed.push("Alt");
        if (e.ctrlKey) pressed.push("Control");
        if (e.metaKey) pressed.push("Meta");
        if (e.shiftKey) pressed.push("Shift");
        if (e.key && !["Alt", "Control", "Meta", "Shift"].includes(e.key)) {
          pressed.push(e.key.toUpperCase());
        }

        if (hotkeys.every((key) => pressed.includes(key))) {
          e.preventDefault();
          setIsOpen((prev) => !prev);
        }
      };

      document.addEventListener("keydown", handleKeyDown);
      onCleanup(() => document.removeEventListener("keydown", handleKeyDown));
    }
  });

  return (
    <DevToolsProvider config={props.config}>
      <Trigger
        isOpen={isOpen}
        setIsOpen={setIsOpen}
        position={props.config?.position}
        hideUntilHover={props.config?.hideUntilHover}
      />
      <MainPanel isOpen={isOpen} height={height()} onResize={setHeight}>
        <Tabs
          tabs={allTabs}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onClose={() => setIsOpen(false)}
        />
        <TabContent panels={allPanels} activeTab={activeTab} />
      </MainPanel>
    </DevToolsProvider>
  );
}

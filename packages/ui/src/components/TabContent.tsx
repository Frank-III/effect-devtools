import { Show, For } from "solid-js";
import type { Accessor, JSX } from "solid-js";
import { useStyles } from "../styles/useStyles.js";

export interface TabPanel {
  id: string;
  content: () => JSX.Element;
}

export interface TabContentProps {
  panels: TabPanel[];
  activeTab: Accessor<string>;
}

export function TabContent(props: TabContentProps) {
  const styles = useStyles();

  return (
    <div style={styles().tabContent}>
      <For each={props.panels}>
        {(panel) => (
          <Show when={props.activeTab() === panel.id}>{panel.content()}</Show>
        )}
      </For>
    </div>
  );
}

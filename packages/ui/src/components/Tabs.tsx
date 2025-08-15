import { For } from 'solid-js'
import clsx from 'clsx'
import type { Accessor, Setter } from 'solid-js'
import { useStyles } from '../styles/useStyles.js'

export interface Tab {
  id: string
  label: string
  icon?: () => any
}

export interface TabsProps {
  tabs: Tab[]
  activeTab: Accessor<string>
  setActiveTab: Setter<string>
  onClose?: () => void
}

export function Tabs(props: TabsProps) {
  const styles = useStyles()
  
  return (
    <div style={styles().tabContainer}>
      <For each={props.tabs}>
        {(tab) => (
          <button
            type="button"
            onClick={() => props.setActiveTab(tab.id)}
            class={clsx({ active: props.activeTab() === tab.id })}
            style={styles().tab}
            title={tab.label}
          >
            <div style={styles().tabIcon}>
              {tab.icon ? tab.icon() : <span>{tab.label.charAt(0)}</span>}
            </div>
            <span style={styles().tabLabel}>{tab.label}</span>
          </button>
        )}
      </For>
      {props.onClose && (
        <button
          type="button"
          class="close"
          style={{ ...styles().tab, 'margin-top': 'auto' }}
          onClick={props.onClose}
          title="Close DevTools"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>
      )}
    </div>
  )
}
import { createMemo } from 'solid-js'
import clsx from 'clsx'
import type { Accessor } from 'solid-js'
import { useStyles } from '../styles/useStyles.js'
import { Logo } from './Logo.js'

export interface TriggerProps {
  isOpen: Accessor<boolean>
  setIsOpen: (isOpen: boolean) => void
  position?: string
  hideUntilHover?: boolean
}

export function Trigger(props: TriggerProps) {
  const styles = useStyles()
  const position = props.position || 'bottom-right'
  
  const buttonStyle = createMemo(() => ({
    ...styles().trigger,
    ...styles().triggerPosition(position),
    opacity: props.hideUntilHover && !props.isOpen() ? 0 : 1,
    '&:hover': {
      ...styles().trigger['&:hover'],
      opacity: 1
    }
  }))
  
  return (
    <button
      type="button"
      aria-label="Open Effect DevTools"
      style={buttonStyle()}
      onClick={() => props.setIsOpen(!props.isOpen())}
    >
      <Logo />
    </button>
  )
}
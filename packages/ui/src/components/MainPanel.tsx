import { createSignal, createEffect } from "solid-js";
import type { JSX, Accessor } from "solid-js";
import { useStyles } from "../styles/useStyles.js";

export interface MainPanelProps {
  isOpen: Accessor<boolean>;
  children: JSX.Element;
  height?: number;
  minHeight?: number;
  maxHeight?: number;
  panelLocation?: "top" | "bottom";
  onResize?: (height: number) => void;
}

export function MainPanel(props: MainPanelProps) {
  const styles = useStyles();
  const [height, setHeight] = createSignal(props.height || 400);
  const [isResizing, setIsResizing] = createSignal(false);
  const panelLocation = () => props.panelLocation || "bottom";

  const handleMouseDown = (e: MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);

    const startY = e.clientY;
    const startHeight = height();

    const handleMouseMove = (e: MouseEvent) => {
      const deltaY = panelLocation() === "bottom" 
        ? startY - e.clientY 
        : e.clientY - startY;
      const newHeight = Math.max(
        props.minHeight || 200,
        Math.min(props.maxHeight || 800, startHeight + deltaY),
      );
      setHeight(newHeight);
      props.onResize?.(newHeight);
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  };

  const containerStyle = () => ({
    ...styles().devtoolsPanelContainer(panelLocation()),
    ...styles().devtoolsPanelAnimation(props.isOpen(), height(), panelLocation()),
    transition: isResizing() ? "none" : "all 0.4s ease",
  });

  return (
    <div style={containerStyle()}>
      <div style={styles().devtoolsPanel}>
        <div 
          style={styles().dragHandle(panelLocation())} 
          onMouseDown={handleMouseDown} 
        />
        {props.children}
      </div>
    </div>
  );
}

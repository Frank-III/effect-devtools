import { createMemo } from "solid-js";
import { tokens } from "./tokens.js";

export interface DevToolsConfig {
  position?: "top-left" | "top-right" | "bottom-left" | "bottom-right" | "middle-left" | "middle-right";
  panelLocation?: "top" | "bottom";
  defaultOpen?: boolean;
  hideUntilHover?: boolean;
}

export function useStyles() {
  const { colors, space, fontSize, fontFamily, fontWeight, radius, shadow, zIndex } = tokens;
  
  return createMemo(() => ({
    // Main container that holds everything
    devtoolsContainer: {
      position: "fixed" as const,
      "z-index": zIndex.devtools,
      width: "100%",
      "max-height": "90%",
      transition: "all 0.4s ease",
      "font-family": fontFamily.sans,
      direction: "ltr",
    },
    
    // Position-based container styles
    devtoolsPanelContainer: (panelLocation: "top" | "bottom" = "bottom") => ({
      position: "fixed" as const,
      [panelLocation]: "0",
      left: "0",
      right: "0",
      "z-index": zIndex.devtools,
      width: "100%",
      "max-height": "90%",
      "border-top": panelLocation === "bottom" ? `1px solid ${colors.gray[700]}` : "none",
      "border-bottom": panelLocation === "top" ? `1px solid ${colors.gray[700]}` : "none",
      "transform-origin": panelLocation === "bottom" ? "bottom" : "top",
      transition: "all 0.4s ease",
    }),
    
    // Panel visibility and animation
    devtoolsPanelAnimation: (isOpen: boolean, height: number, panelLocation: "top" | "bottom" = "bottom") => ({
      visibility: isOpen ? "visible" : "hidden",
      height: isOpen ? `${height}px` : "0",
      "pointer-events": isOpen ? "auto" : "none",
      transform: isOpen 
        ? "translateY(0)" 
        : panelLocation === "bottom" 
          ? `translateY(${height}px)` 
          : `translateY(-${height}px)`,
    }),

    // Main panel that contains tabs and content
    devtoolsPanel: {
      display: "flex",
      "font-size": fontSize.sm,
      "font-family": fontFamily.sans,
      "background-color": colors.darkGray[700],
      color: colors.gray[300],
      width: "100%",
      "flex-direction": "row" as const,
      "overflow-x": "hidden",
      "overflow-y": "hidden",
      height: "100%",
    },

    // Drag handle for resizing
    dragHandle: (panelLocation: "top" | "bottom" = "bottom") => ({
      position: "absolute" as const,
      left: "0",
      [panelLocation === "bottom" ? "top" : "bottom"]: "0",
      width: "100%",
      height: "4px",
      cursor: "row-resize",
      "user-select": "none",
      "z-index": 100000,
      "&:hover": {
        "background-color": `${colors.purple[400]}${colors.alpha[90]}`,
      },
    }),

    // Left sidebar container for tabs
    tabContainer: {
      display: "flex",
      "flex-direction": "column" as const,
      "align-items": "stretch",
      "justify-content": "flex-start",
      height: "100%",
      "background-color": colors.darkGray[800],
      "border-right": `1px solid ${colors.gray[700]}`,
      "box-shadow": `0 1px 0 ${colors.gray[700]}`,
      position: "relative" as const,
      width: "180px",
      "min-width": "180px",
    },

    // Individual tab button
    tab: {
      display: "flex",
      "flex-direction": "column" as const,
      "align-items": "center",
      "justify-content": "center",
      width: "100%",
      padding: `${space[3]} ${space[2]}`,
      "min-height": "60px",
      cursor: "pointer",
      "font-size": fontSize.sm,
      "font-family": fontFamily.sans,
      color: colors.gray[300],
      "background-color": "transparent",
      border: "none",
      transition: "all 0.2s ease-in-out",
      "border-left": "3px solid transparent",
      gap: space[1],
      "&:hover:not(.close):not(.active)": {
        "background-color": colors.gray[700],
        color: colors.gray[100],
        "border-left": `3px solid ${colors.purple[500]}`,
      },
      "&.active": {
        "background-color": colors.purple[500],
        color: colors.gray[100],
        "border-left": `3px solid ${colors.purple[500]}`,
      },
      "&.close": {
        "margin-top": "auto",
        "min-height": "50px",
        "&:hover": {
          "background-color": colors.gray[700],
          color: colors.red[500],
        },
      },
      "&.disabled": {
        cursor: "not-allowed",
        opacity: 0.2,
        "pointer-events": "none",
        "&:hover": {
          "background-color": "transparent",
          color: colors.gray[300],
        },
      },
    },
    
    // Tab icon wrapper
    tabIcon: {
      display: "flex",
      "align-items": "center",
      "justify-content": "center",
      "font-size": "24px",
      "line-height": "1",
      "& svg": {
        width: "24px",
        height: "24px",
      },
    },
    
    // Tab label text
    tabLabel: {
      "font-size": fontSize.xs,
      "font-weight": fontWeight.medium,
      "text-align": "center",
      "line-height": "1.2",
      "letter-spacing": "0.02em",
    },

    // Content area
    tabContent: {
      transition: "all 0.2s ease-in-out",
      width: "100%",
      height: "100%",
      overflow: "auto",
      "background-color": colors.darkGray[700],
    },

    // Trigger button styles
    trigger: {
      background: "transparent",
      position: "fixed" as const,
      "z-index": zIndex.devtools - 1,
      display: "inline-flex",
      width: "fit-content",
      cursor: "pointer",
      appearance: "none",
      border: "0",
      "align-items": "center",
      padding: "0",
      "font-size": fontSize.xs,
      transition: "all 0.25s ease-out",
      "&:focus-visible": {
        "outline-offset": "2px",
        "border-radius": radius.full,
        outline: `2px solid ${colors.blue[800]}`,
      },
    },

    // Trigger position
    triggerPosition: (position: string) => {
      const positions: Record<string, any> = {
        "top-left": { top: space[2], left: space[2] },
        "top-right": { top: space[2], right: space[2] },
        "bottom-left": { bottom: space[2], left: space[2] },
        "bottom-right": { bottom: space[2], right: space[2] },
        "middle-left": {
          top: "50%",
          left: space[2],
          transform: "translateY(-50%)",
        },
        "middle-right": {
          top: "50%",
          right: space[2],
          transform: "translateY(-50%)",
        },
      };
      return positions[position] || positions["bottom-right"];
    },

    // Trigger visibility animation
    triggerAnimation: (isOpen: boolean, hideUntilHover: boolean) => {
      if (!isOpen) {
        return hideUntilHover
          ? {
              opacity: 0,
              "&:hover": {
                opacity: 1,
                "pointer-events": "auto",
                visibility: "visible",
              },
            }
          : {
              opacity: 1,
              "pointer-events": "auto",
              visibility: "visible",
            };
      }
      return {
        opacity: 0,
        "pointer-events": "none",
        visibility: "hidden",
      };
    },

    // Plugin tab panel styles
    pluginsTabPanel: {
      display: "flex",
      "flex-direction": "row" as const,
      width: "100%",
      height: "100%",
      overflow: "hidden",
    },

    pluginsTabSidebar: {
      width: space[48],
      "background-color": colors.darkGray[800],
      "border-right": `1px solid ${colors.gray[700]}`,
      "box-shadow": `0 1px 0 ${colors.gray[700]}`,
      "overflow-y": "auto",
    },

    pluginName: {
      "font-size": fontSize.xs,
      "font-family": fontFamily.sans,
      color: colors.gray[300],
      padding: space[2],
      cursor: "pointer",
      "text-align": "center",
      transition: "all 0.2s ease-in-out",
      "&:hover": {
        "background-color": colors.gray[700],
        color: colors.gray[100],
      },
      "&.active": {
        "background-color": colors.purple[500],
        color: colors.gray[100],
      },
    },

    pluginsTabContent: {
      width: "100%",
      height: "100%",
      "overflow-y": "auto",
      padding: space[4],
    },

    // Settings styles
    settingsContainer: {
      padding: space[6],
      height: "100%",
      "overflow-y": "auto",
      "background-color": colors.darkGray[700],
    },

    settingsSection: {
      "margin-bottom": space[8],
      padding: space[6],
      "background-color": colors.darkGray[800],
      border: `1px solid ${colors.gray[700]}`,
      "border-radius": radius.xl,
      "box-shadow": shadow.sm,
    },

    sectionTitle: {
      "font-size": fontSize.lg,
      "font-weight": fontWeight.semibold,
      color: colors.gray[100],
      margin: `0 0 ${space[4]} 0`,
      "padding-bottom": space[2],
      "border-bottom": `1px solid ${colors.gray[700]}`,
      display: "flex",
      "align-items": "center",
      gap: space[2],
      "text-align": "left",
    },

    sectionIcon: {
      color: colors.purple[400],
    },

    sectionDescription: {
      color: colors.gray[400],
      "font-size": fontSize.sm,
      margin: `0 0 ${space[6]} 0`,
      "line-height": "1.5",
      "text-align": "left",
    },

    settingsGroup: {
      display: "flex",
      "flex-direction": "column" as const,
      gap: space[4],
    },

    // Data display styles
    dataSection: {
      "margin-bottom": space[4],
      padding: space[3],
      "background-color": colors.darkGray[800],
      "border-radius": radius.md,
      border: `1px solid ${colors.gray[700]}`,
    },

    dataLabel: {
      "font-size": fontSize.xs,
      color: colors.gray[400],
      "margin-bottom": space[1],
      "text-transform": "uppercase",
      "letter-spacing": "0.05em",
    },

    dataValue: {
      "font-size": fontSize.sm,
      color: colors.gray[200],
      "font-family": fontFamily.mono,
    },

    // Status indicators
    statusDot: (status: "success" | "error" | "warning" | "info") => {
      const statusColors = {
        success: colors.green[500],
        error: colors.red[500],
        warning: colors.yellow[500],
        info: colors.blue[500],
      };
      return {
        display: "inline-block",
        width: "8px",
        height: "8px",
        "border-radius": radius.full,
        "background-color": statusColors[status],
        "margin-right": space[2],
      };
    },

    // Buttons
    button: (variant: "primary" | "secondary" | "ghost" = "secondary") => {
      const variants = {
        primary: {
          "background-color": colors.purple[500],
          color: "white",
          "&:hover": {
            "background-color": colors.purple[600],
          },
        },
        secondary: {
          "background-color": colors.darkGray[600],
          color: colors.gray[200],
          border: `1px solid ${colors.gray[600]}`,
          "&:hover": {
            "background-color": colors.darkGray[500],
          },
        },
        ghost: {
          "background-color": "transparent",
          color: colors.gray[300],
          "&:hover": {
            "background-color": colors.darkGray[600],
            color: colors.gray[100],
          },
        },
      };
      
      return {
        padding: `${space[2]} ${space[4]}`,
        "border-radius": radius.md,
        "font-size": fontSize.sm,
        "font-weight": fontWeight.medium,
        cursor: "pointer",
        transition: "all 0.2s",
        border: "none",
        "font-family": fontFamily.sans,
        ...variants[variant],
      };
    },
  }));
}
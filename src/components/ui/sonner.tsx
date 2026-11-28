import { Toaster as Sonner, type ToasterProps } from "sonner";
import { useTheme } from "../../contexts/ThemeContext";

/**
 * App-wide toast container. Follows the in-app theme (light, dark or system)
 * and uses the theme tokens so toasts match cards and borders.
 *
 * Show a toast from anywhere with `toast.success(...)` / `toast.error(...)`
 * imported from "sonner".
 */
const Toaster = (props: ToasterProps) => {
  const { theme } = useTheme();

  return (
    <Sonner
      theme={theme}
      position="top-right"
      richColors
      closeButton
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      {...props}
    />
  );
};

export { Toaster };

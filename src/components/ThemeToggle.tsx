import React from "react";
import { Moon, Sun, Monitor } from "lucide-react";
import { useTheme } from "../contexts/ThemeContext";
import { Button } from "./ui/button";
import { motion, AnimatePresence } from "framer-motion";

export const ThemeToggle: React.FC = () => {
  const { theme, setTheme } = useTheme();

  const themes: { name: "light" | "dark" | "system"; icon: typeof Sun }[] = [
    { name: "light", icon: Sun },
    { name: "dark", icon: Moon },
    { name: "system", icon: Monitor },
  ];

  return (
    <div
      role="group"
      aria-label="Theme"
      className="flex w-fit items-center rounded-lg border bg-muted/50 p-1"
    >
      {themes.map(({ name, icon: Icon }) => (
        <Button
          key={name}
          variant="ghost"
          size="sm"
          onClick={() => setTheme(name)}
          aria-label={`${name[0].toUpperCase()}${name.slice(1)} theme`}
          aria-pressed={theme === name}
          className={`relative size-8 p-0 rounded-md transition-all duration-300 ${
            theme === name
              ? "text-primary bg-background shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Icon className="h-4 w-4 relative z-10" />
          {theme === name && (
            <motion.div
              layoutId="activeTheme"
              className="absolute inset-0 rounded-md bg-background shadow-sm"
              transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
            />
          )}
        </Button>
      ))}
    </div>
  );
};

export const ThemeToggleCompact: React.FC = () => {
  const { theme, setTheme } = useTheme();

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      className="size-10"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={theme}
          initial={{ y: -20, opacity: 0, rotate: -90 }}
          animate={{ y: 0, opacity: 1, rotate: 0 }}
          exit={{ y: 20, opacity: 0, rotate: 90 }}
          transition={{ duration: 0.2 }}
        >
          {theme === "dark" ? (
            <Moon className="size-5 text-primary" />
          ) : (
            <Sun className="size-5 text-warning" />
          )}
        </motion.div>
      </AnimatePresence>
      <span className="sr-only">Toggle theme</span>
    </Button>
  );
};

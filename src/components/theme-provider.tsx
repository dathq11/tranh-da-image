"use client"

import * as React from "react"
import { ThemeProvider as NextThemesProvider } from "next-themes"

// The preset's "d" dark-mode hotkey was removed: design.md §7 reserves `D` for "download".
function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      {...props}
    >
      {children}
    </NextThemesProvider>
  )
}

export { ThemeProvider }

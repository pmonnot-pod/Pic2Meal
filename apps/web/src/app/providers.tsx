"use client";
// Client-only React Query provider wrapper to avoid passing non-serializable instances via server components
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { PropsWithChildren, useState } from "react";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";

// Load React Query Devtools only on the client and only in development to avoid
// server/vendor chunk resolution issues in Next.js dev.
const ReactQueryDevtoolsDynamic = dynamic(
  () => import("@tanstack/react-query-devtools").then(m => m.ReactQueryDevtools),
  { ssr: false }
);

// Create a basic Material-UI theme
const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#000000',
    },
  },
});

export function Providers({ children }: PropsWithChildren) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        retry: 1,
        refetchOnWindowFocus: false,
        staleTime: 5 * 60 * 1000, // 5 minutes
      },
    },
  }));
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
        {process.env.NODE_ENV === "development" && (
          <ReactQueryDevtoolsDynamic initialIsOpen={false} />
        )}
      </ThemeProvider>
    </QueryClientProvider>
  );
}



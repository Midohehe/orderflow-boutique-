import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import PublicRoutes from "./PublicRoutes";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

/**
 * Edge-rendered pages load this stylesheet without blocking the first paint
 * (media="print" until loaded). React must not replace the shell before it applies.
 */
function whenStylesReady(): Promise<void> {
  const link = document.querySelector<HTMLLinkElement>("link[data-landing-css]");
  if (!link || link.media !== "print") return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => resolve();
    link.addEventListener("load", done, { once: true });
    link.addEventListener("error", done, { once: true });
    window.setTimeout(done, 10_000);
  });
}

void whenStylesReady().then(() => {
  createRoot(document.getElementById("root")!).render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <PublicRoutes />
      </BrowserRouter>
    </QueryClientProvider>,
  );
});

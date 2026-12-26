import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { watchClipPaths } from "@/lib/svg-clip-paths";
import { recordVisit } from "@/lib/detail-trail";
import { publishScrollbarGutter } from "@/lib/scrollbar-gutter";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { isStaleBuildError, reloadForStaleBuild, STALE_BUILD_RELOAD_SCRIPT } from "../lib/stale-build-reload";
import { TutorShell } from "@/components/tutor/shell";
import { WorkspaceProvider } from "@/components/tutor/workspace";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  // A page file from an earlier publish is gone: reload once to pick up the current one
  // (stale-build-reload.ts guards against loops); otherwise report as usual.
  const stale = isStaleBuildError(error);
  useEffect(() => {
    if (stale && reloadForStaleBuild()) return;
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error, stale]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {stale ? "A newer version is available" : "This page didn't load"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {stale ? "The app was updated since this tab opened. Refresh the page to load the latest version." : "Something went wrong on our end. You can try refreshing or head back home."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              if (stale) { window.location.reload(); return; }
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {stale ? "Refresh" : "Try again"}
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Mandarin Tutor" },
      { name: "description", content: "Learn Mandarin, one step at a time." },
      { property: "og:title", content: "Mandarin Tutor" },
      { property: "og:description", content: "Learn Mandarin, one step at a time." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;450;500;550;600;650;700&family=Lora:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Noto+Sans+SC:wght@400;500&family=Noto+Serif+SC:wght@400;500&family=LXGW+WenKai+TC&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

// Mirrors workspace.tsx: preferences.font (Handwritten/Sans/Print) lowercased onto <html>.
const savedHanziFontScript = `try{var f=String((JSON.parse(localStorage.getItem('tutor-preferences')||'{}')||{}).font||'').toLowerCase();if(f==='handwritten'||f==='sans'||f==='print')document.documentElement.dataset.hanziFont=f}catch(e){}`;

function RootShell({ children }: { children: ReactNode }) {
  return (
    // data-hanzi-font starts at the default style and the inline script swaps in the saved one
    // before first paint; otherwise phones (slow to hydrate) draw every character in the plain
    // sans style for a moment before the chosen Handwritten/Print style appears.
    <html lang="en" data-hanzi-font="handwritten" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: savedHanziFontScript }} />
        {/* Before any module loads: recover tabs left on an earlier publish (stale-build-reload.ts). */}
        <script dangerouslySetInnerHTML={{ __html: STALE_BUILD_RELOAD_SCRIPT }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  useEffect(() => watchClipPaths(), []);
  // Publish the scrollbar's layout width once so scroll panels can keep their
  // inline-end padding equal to their inline-start padding (scrollbar-gutter.ts).
  useEffect(() => { publishScrollbarGutter(); }, []);
  // Remember which page each history entry shows, so a details window's Close can
  // return to the page it was opened from (detail-trail.ts visits).
  const router = useRouter();
  useEffect(() => { recordVisit(); return router.subscribe('onResolved', recordVisit); }, [router]);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={160} skipDelayDuration={300} disableHoverableContent><WorkspaceProvider><TutorShell><Outlet /></TutorShell></WorkspaceProvider><Toaster position="bottom-center" offset={{ bottom: "var(--toast-bottom)" }} mobileOffset={{ bottom: "var(--toast-bottom)" }}/></TooltipProvider>
    </QueryClientProvider>
  );
}

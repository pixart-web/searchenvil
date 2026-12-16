import { chromium, type Browser } from "playwright-core";
import { createBrowserNetwork } from "./browser-network";
import { isValidHttpUrl } from "@searchanvil/shared";
import type { CollectOptions, MetricsCollector, PerformanceMetrics } from "./types";

/**
 * A single, short-lived browser instance per collect() call — deliberately
 * not a shared/pooled browser. Performance jobs run at low concurrency (see
 * docs/PERFORMANCE.md), so the overhead of a fresh launch per page is an
 * acceptable trade for never leaking browser state between analyses.
 *
 * `executablePath` must point at a provisioned Chromium (see
 * docs/DEPLOYMENT.md) — this package intentionally uses `playwright-core`,
 * not `playwright`, so installing this package never silently downloads a
 * ~150MB browser as a side effect of `pnpm install`.
 */
export function createPlaywrightCollector(executablePath: string): MetricsCollector {
  return async function collect(url: string, options: CollectOptions): Promise<PerformanceMetrics> {
    if (!isValidHttpUrl(url)) {
      return { status: "FAILED", errorMessage: `Not an http(s) URL: ${url}` };
    }

    let browser: Browser | undefined;
    let network: Awaited<ReturnType<typeof createBrowserNetwork>> | undefined;
    try {
      network = await createBrowserNetwork(options.timeoutMs);
      browser = await chromium.launch({
        executablePath,
        headless: true,
        chromiumSandbox: true,
        proxy: { server: network.server, bypass: "<-loopback>" },
        args: ["--disable-quic", "--force-webrtc-ip-handling-policy=disable_non_proxied_udp"],
      });
      const page = await browser.newPage({ userAgent: options.userAgent, serviceWorkers: "block" });
      page.setDefaultTimeout(options.timeoutMs);
      page.setDefaultNavigationTimeout(options.timeoutMs);

      // Collect LCP/CLS via PerformanceObserver before navigating, so we
      // don't miss entries that fire during the initial paint.
      await page.addInitScript(() => {
        (
          window as unknown as { __searchanvilMetrics: { lcp: number; cls: number } }
        ).__searchanvilMetrics = {
          lcp: 0,
          cls: 0,
        };
        try {
          new PerformanceObserver((list) => {
            const entries = list.getEntries();
            const last = entries[entries.length - 1];
            if (last) {
              (
                window as unknown as { __searchanvilMetrics: { lcp: number } }
              ).__searchanvilMetrics.lcp = last.startTime;
            }
          }).observe({ type: "largest-contentful-paint", buffered: true });

          new PerformanceObserver((list) => {
            for (const entry of list.getEntries() as unknown as {
              value: number;
              hadRecentInput: boolean;
            }[]) {
              if (!entry.hadRecentInput) {
                (
                  window as unknown as { __searchanvilMetrics: { cls: number } }
                ).__searchanvilMetrics.cls += entry.value;
              }
            }
          }).observe({ type: "layout-shift", buffered: true });
        } catch {
          // Observers unsupported in this engine — metrics simply stay at 0/undefined.
        }
      });

      const navigation = await page.goto(url, { waitUntil: "load", timeout: options.timeoutMs });
      if (navigation?.headers()["x-searchanvil-egress-blocked"]) {
        throw new Error("The browser could not reach a public target address.");
      }
      // Give LCP/CLS observers a brief window after load to settle.
      await page.waitForTimeout(500);

      const sampleDocument = navigation?.status() === 200 &&
        /^(text\/html|application\/xhtml\+xml)(?:;|$)/i.test(navigation.headers()["content-type"] ?? "") &&
        navigation.url() === page.url();
      const result = await page.evaluate((sampleDocument) => {
        const nav = performance.getEntriesByType("navigation")[0] as
          PerformanceNavigationTiming | undefined;
        const custom = (window as unknown as { __searchanvilMetrics: { lcp: number; cls: number } })
          .__searchanvilMetrics;
        // Persist bounded fields only. Page source and browser storage stay out of the database.
        const text = (input: string | null | undefined, limit: number) =>
          input?.replace(/\s+/g, " ").trim().slice(0, limit) || null;
        const meta = (name: string) => text(document.querySelector(`head meta[name="${name}" i]`)?.getAttribute("content"), 1024);
        const canonical = document.querySelector<HTMLLinkElement>('head link[rel="canonical" i][href]')?.href;
        return {
          ...(sampleDocument && /^https?:\/\//i.test(location.href) ? {
            rendered: {
              url: location.href.slice(0, 2048),
              title: text(document.title, 1024),
              description: meta("description"),
              canonical: canonical && /^https?:\/\//i.test(canonical) ? canonical.slice(0, 2048) : null,
              robots: meta("robots"),
              h1: text(document.querySelector("h1")?.textContent, 1024),
            },
          } : {}),
          ttfbMs: nav ? Math.round(nav.responseStart) : undefined,
          domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : undefined,
          loadTimeMs: nav ? Math.round(nav.loadEventEnd) : undefined,
          lcpMs: custom?.lcp ? Math.round(custom.lcp) : undefined,
          cls: custom?.cls,
        };
      }, sampleDocument);

      return { status: "COMPLETED", ...result };
    } catch (error) {
      return {
        status: "FAILED",
        errorMessage: error instanceof Error ? error.message : "Unknown performance analysis error",
      };
    } finally {
      await browser?.close().catch(() => undefined);
      await network?.close();
    }
  };
}

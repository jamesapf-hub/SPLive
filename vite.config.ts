import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

const HTML_ROUTES = [
  "/",
  "/blast/",
  "/blast/year-1/",
  "/blast/year-2/",
  "/blast/year-3/",
  "/blast/year-4/",
  "/blast/year-5/",
  "/blast/year-6/",
  "/maths/",
  "/maths/year-1/",
  "/maths/year-2/",
  "/maths/year-3/",
  "/maths/year-4/",
  "/maths/year-5/",
  "/maths/year-6/",
  "/maths/quick-maths/",
  "/maths/times-tables/",
  "/english/",
  "/english/phonics/",
  "/english/reading/",
  "/english/year-6-gps/",
  "/words/",
  "/words/year-1/",
  "/words/year-2/",
  "/words/year-3/",
  "/words/year-4/",
  "/words/year-5/",
  "/words/year-6/",
  "/tv/",
];

const MANIFEST_URLS = [
  "/maths/year-1/manifest.webmanifest",
  "/maths/year-2/manifest.webmanifest",
  "/maths/year-3/manifest.webmanifest",
  "/maths/year-4/manifest.webmanifest",
  "/maths/year-5/manifest.webmanifest",
  "/maths/year-6/manifest.webmanifest",
  "/maths/quick-maths/manifest.webmanifest",
  "/maths/times-tables/manifest.webmanifest",
  "/english/phonics/manifest.webmanifest",
  "/english/reading/manifest.webmanifest",
  "/english/year-6-gps/manifest.webmanifest",
  "/words/year-1/manifest.webmanifest",
  "/words/year-2/manifest.webmanifest",
  "/words/year-3/manifest.webmanifest",
  "/words/year-4/manifest.webmanifest",
  "/words/year-5/manifest.webmanifest",
  "/words/year-6/manifest.webmanifest",
];

const ICON_URLS = [
  "/icons/hub/icon-192.png",
  "/icons/hub/icon-512.png",
  "/icons/hub/apple-touch-icon.png",
  "/icons/blast-y1/icon-192.png",
  "/icons/blast-y1/icon-512.png",
  "/icons/blast-y1/icon-maskable-512.png",
  "/icons/blast-y1/apple-touch-icon.png",
  "/icons/blast-y2/icon-192.png",
  "/icons/blast-y2/icon-512.png",
  "/icons/blast-y2/icon-maskable-512.png",
  "/icons/blast-y2/apple-touch-icon.png",
  "/icons/blast-y3/icon-192.png",
  "/icons/blast-y3/icon-512.png",
  "/icons/blast-y3/icon-maskable-512.png",
  "/icons/blast-y3/apple-touch-icon.png",
  "/icons/blast-y4/icon-192.png",
  "/icons/blast-y4/icon-512.png",
  "/icons/blast-y4/icon-maskable-512.png",
  "/icons/blast-y4/apple-touch-icon.png",
  "/icons/blast-y5/icon-192.png",
  "/icons/blast-y5/icon-512.png",
  "/icons/blast-y5/icon-maskable-512.png",
  "/icons/blast-y5/apple-touch-icon.png",
  "/icons/blast-y6/icon-192.png",
  "/icons/blast-y6/icon-512.png",
  "/icons/blast-y6/icon-maskable-512.png",
  "/icons/blast-y6/apple-touch-icon.png",
  "/icons/times-tables/icon-192.png",
  "/icons/times-tables/icon-512.png",
  "/icons/times-tables/icon-maskable-512.png",
  "/icons/times-tables/apple-touch-icon.png",
  "/icons/year-6-maths/icon-192.png",
  "/icons/year-6-maths/icon-512.png",
  "/icons/year-6-maths/icon-maskable-512.png",
  "/icons/year-6-maths/apple-touch-icon.png",
  "/icons/year-6-gps/icon-192.png",
  "/icons/year-6-gps/icon-512.png",
  "/icons/year-6-gps/icon-maskable-512.png",
  "/icons/year-6-gps/apple-touch-icon.png",
  "/icons/quick-maths/icon-192.png",
  "/icons/quick-maths/icon-512.png",
  "/icons/quick-maths/icon-maskable-512.png",
  "/icons/quick-maths/apple-touch-icon.png",
  "/icons/phonics/icon-192.png",
  "/icons/phonics/icon-512.png",
  "/icons/phonics/icon-maskable-512.png",
  "/icons/phonics/apple-touch-icon.png",
  "/icons/reading/icon-192.png",
  "/icons/reading/icon-512.png",
  "/icons/reading/icon-maskable-512.png",
  "/icons/reading/apple-touch-icon.png",
  "/icons/year-1/icon-192.png",
  "/icons/year-1/icon-512.png",
  "/icons/year-1/icon-maskable-512.png",
  "/icons/year-1/apple-touch-icon.png",
  "/icons/year-2/icon-192.png",
  "/icons/year-2/icon-512.png",
  "/icons/year-2/icon-maskable-512.png",
  "/icons/year-2/apple-touch-icon.png",
  "/icons/maths-y1/icon-192.png",
  "/icons/maths-y1/icon-512.png",
  "/icons/maths-y1/icon-maskable-512.png",
  "/icons/maths-y1/apple-touch-icon.png",
  "/icons/maths-y2/icon-192.png",
  "/icons/maths-y2/icon-512.png",
  "/icons/maths-y2/icon-maskable-512.png",
  "/icons/maths-y2/apple-touch-icon.png",
  "/icons/maths-y3/icon-192.png",
  "/icons/maths-y3/icon-512.png",
  "/icons/maths-y3/icon-maskable-512.png",
  "/icons/maths-y3/apple-touch-icon.png",
  "/icons/maths-y4/icon-192.png",
  "/icons/maths-y4/icon-512.png",
  "/icons/maths-y4/icon-maskable-512.png",
  "/icons/maths-y4/apple-touch-icon.png",
  "/icons/maths-y5/icon-192.png",
  "/icons/maths-y5/icon-512.png",
  "/icons/maths-y5/icon-maskable-512.png",
  "/icons/maths-y5/apple-touch-icon.png",
  "/icons/maths-y6/icon-192.png",
  "/icons/maths-y6/icon-512.png",
  "/icons/maths-y6/icon-maskable-512.png",
  "/icons/maths-y6/apple-touch-icon.png",
  "/icons/year-3/icon-192.png",
  "/icons/year-3/icon-512.png",
  "/icons/year-3/icon-maskable-512.png",
  "/icons/year-3/apple-touch-icon.png",
  "/icons/year-4/icon-192.png",
  "/icons/year-4/icon-512.png",
  "/icons/year-4/icon-maskable-512.png",
  "/icons/year-4/apple-touch-icon.png",
  "/icons/year-5/icon-192.png",
  "/icons/year-5/icon-512.png",
  "/icons/year-5/icon-maskable-512.png",
  "/icons/year-5/apple-touch-icon.png",
  "/icons/year-6/icon-192.png",
  "/icons/year-6/icon-512.png",
  "/icons/year-6/icon-maskable-512.png",
  "/icons/year-6/apple-touch-icon.png",
];

function fnv1aHex(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function westviewLearnPwa(): Plugin {
  return {
    name: "westview-learn-pwa",
    apply: "build",
    generateBundle(_options, bundle) {
      const bundleFiles = Object.keys(bundle)
        .filter((name) => name !== "sw.js" && name !== "_headers")
        .sort();

      const buildHash = fnv1aHex(`learn-v25|all-years-parity-v1|eq-slot-v1|year-pwas-v1|blast-start-v2|stage-80-v2|blast-hub-v2|snow-drift-v1|read-aloud-v2|seasonal-v1|fireworks-v1|qmark-v1|big-laptop-v1|icons-v2|blast-pwa-v1|all-v1|gps-v2|y6-v2|tv-v1|voices-v2|${bundleFiles.join("|")}`);
      const cacheName = `westview-learn-${buildHash}`;

      const htmlUrls = HTML_ROUTES.flatMap((route) => [route, `${route}index.html`]);
      const precacheUrls = Array.from(
        new Set([
          ...htmlUrls,
          ...MANIFEST_URLS,
          ...ICON_URLS,
          ...bundleFiles.map((fileName) => `/${fileName}`),
        ])
      );

      const swSource = `const CACHE_NAME = ${JSON.stringify(cacheName)};
const FONT_CACHE = "westview-learn-fonts-v1";
const AUDIO_CACHE = "westview-learn-audio-v2";
const PRECACHE_URLS = ${JSON.stringify(precacheUrls, null, 2)};

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                key.startsWith("westview-learn-") &&
                key !== CACHE_NAME &&
                key !== FONT_CACHE &&
                key !== AUDIO_CACHE
            )
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

async function respondWithRange(response, rangeHeader) {
  const buf = await response.arrayBuffer();
  const total = buf.byteLength;
  const match = /bytes=(\\d*)-(\\d*)/.exec(rangeHeader || "");
  if (!match || total === 0) {
    return new Response(buf, {
      status: 200,
      headers: {
        "Content-Type": response.headers.get("Content-Type") || "audio/mpeg",
        "Content-Length": String(total),
        "Accept-Ranges": "bytes",
      },
    });
  }

  let start;
  let end;
  if (match[1] === "" && match[2] !== "") {
    const suffix = Math.min(Number(match[2]), total);
    start = total - suffix;
    end = total - 1;
  } else {
    start = match[1] ? Number(match[1]) : 0;
    end = match[2] ? Number(match[2]) : total - 1;
  }

  if (Number.isNaN(start) || Number.isNaN(end) || start >= total || start > end) {
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": "bytes */" + total },
    });
  }

  end = Math.min(end, total - 1);
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    statusText: "Partial Content",
    headers: {
      "Content-Type": response.headers.get("Content-Type") || "audio/mpeg",
      "Content-Range": "bytes " + start + "-" + end + "/" + total,
      "Content-Length": String(end - start + 1),
      "Accept-Ranges": "bytes",
    },
  });
}

function normalizeNavRoute(pathname) {
  if (!pathname || pathname === "/") return "/";
  if (pathname.endsWith("/index.html")) {
    return pathname.slice(0, -("index.html".length));
  }
  return pathname.endsWith("/") ? pathname : pathname + "/";
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    event.respondWith(
      caches.open(FONT_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((response) => {
            if (response.ok) {
              cache.put(request, response.clone());
            }
            return response;
          })
          .catch(() => cached);
        return cached || networkPromise;
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/ws/")) {
    return;
  }

  if (url.pathname.startsWith("/audio/")) {
    const cacheKey = url.pathname;
    const rangeHeader = request.headers.get("range");
    event.respondWith(
      caches.open(AUDIO_CACHE).then(async (cache) => {
        const cached = await cache.match(cacheKey);
        if (cached) {
          return rangeHeader ? respondWithRange(cached, rangeHeader) : cached;
        }
        try {
          // Fetch full MP3 without Range header so iOS Safari never caches a 206.
          const response = await fetch(cacheKey);
          if (response.status === 200) {
            await cache.put(cacheKey, response.clone());
          }
          return rangeHeader && response.status === 200
            ? respondWithRange(response, rangeHeader)
            : response;
        } catch {
          return Response.error();
        }
      })
    );
    return;
  }

  if (request.mode === "navigate") {
    const route = normalizeNavRoute(url.pathname);
    const indexKey = route + "index.html";
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copyA = response.clone();
            const copyB = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(route, copyA);
              cache.put(indexKey, copyB);
            });
          }
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME);
          return (
            (await cache.match(route)) ||
            (await cache.match(indexKey)) ||
            (await cache.match("/index.html")) ||
            Response.error()
          );
        })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
    )
  );
});
`;

      this.emitFile({
        type: "asset",
        fileName: "sw.js",
        source: swSource,
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), westviewLearnPwa()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        home: path.resolve(__dirname, "index.html"),
        blast: path.resolve(__dirname, "blast/index.html"),
        blastY1: path.resolve(__dirname, "blast/year-1/index.html"),
        blastY2: path.resolve(__dirname, "blast/year-2/index.html"),
        blastY3: path.resolve(__dirname, "blast/year-3/index.html"),
        blastY4: path.resolve(__dirname, "blast/year-4/index.html"),
        blastY5: path.resolve(__dirname, "blast/year-5/index.html"),
        blastY6: path.resolve(__dirname, "blast/year-6/index.html"),
        maths: path.resolve(__dirname, "maths/index.html"),
        mathsY1: path.resolve(__dirname, "maths/year-1/index.html"),
        mathsY2: path.resolve(__dirname, "maths/year-2/index.html"),
        mathsY3: path.resolve(__dirname, "maths/year-3/index.html"),
        mathsY4: path.resolve(__dirname, "maths/year-4/index.html"),
        mathsY5: path.resolve(__dirname, "maths/year-5/index.html"),
        quickMaths: path.resolve(__dirname, "maths/quick-maths/index.html"),
        timesTables: path.resolve(__dirname, "maths/times-tables/index.html"),
        year6Maths: path.resolve(__dirname, "maths/year-6/index.html"),
        english: path.resolve(__dirname, "english/index.html"),
        phonics: path.resolve(__dirname, "english/phonics/index.html"),
        reading: path.resolve(__dirname, "english/reading/index.html"),
        year6Gps: path.resolve(__dirname, "english/year-6-gps/index.html"),
        words: path.resolve(__dirname, "words/index.html"),
        year1: path.resolve(__dirname, "words/year-1/index.html"),
        year2: path.resolve(__dirname, "words/year-2/index.html"),
        year3: path.resolve(__dirname, "words/year-3/index.html"),
        year4: path.resolve(__dirname, "words/year-4/index.html"),
        year5: path.resolve(__dirname, "words/year-5/index.html"),
        year6: path.resolve(__dirname, "words/year-6/index.html"),
        tv: path.resolve(__dirname, "tv/index.html"),
      },
    },
  },
});

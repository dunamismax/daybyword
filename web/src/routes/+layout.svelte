<script lang="ts">
  // The layout every page shares (BUILD.md P2.8): the skip link, the header
  // with the wordmark and the sections, the old-browser notice, the page,
  // and the footer with the independence statement. A page names its section
  // in its load data, and the header marks it.
  import type { Snippet } from "svelte";
  import { page } from "$app/state";
  import BrowserNotice from "#lib/components/BrowserNotice.svelte";
  import SiteHeader from "#lib/components/SiteHeader.svelte";
  import type { Section } from "#lib/sections.ts";
  import { appStoreURL, siteOrigin, type Share } from "#lib/site.ts";
  import { text } from "#lib/strings.ts";
  import "../app.css";
  // The page's own scripts (src/browser/, E38, E52), each a same-origin file
  // under the strict CSP. Vite gives each an address made from its contents
  // (/_app/immutable/assets/reading.<hash>.js), so a release's pages always
  // load that release's scripts, and a script that has not changed keeps its
  // address and its place in the browser's cache (BUILD.md P29.4, E63).
  import copyScript from "../browser/copy.js?url";
  import printScript from "../browser/print.js?url";
  import readingScript from "../browser/reading.js?url";
  import settingsScript from "../browser/settings.js?url";
  import shareScript from "../browser/share.js?url";
  import supportScript from "../browser/support.js?url";
  import themeScript from "../browser/theme.js?url";
  import unsupportedScript from "../browser/unsupported.js?url";
  // The browser's own bar takes Morning's page color (P15.1).
  import tokens from "../../../design/tokens.json";

  let { children }: { children: Snippet } = $props();
  let section = $derived(page.data["section"] as Section | undefined);
  // A public page's description and link preview (BUILD.md P9.9).
  let share = $derived(page.data["share"] as Share | undefined);
</script>

<svelte:head>
  <!-- theme.js applies the reader's appearance and reference size before the
       page paints, from this browser's own storage: a classic script, so it
       runs first. support.js and unsupported.js show the old-browser notice;
       settings.js, copy.js, print.js and share.js run Settings, the copy
       buttons, the print button and the share button; reading.js keeps the
       reader's journal in IndexedDB and runs Today, starting a plan, and
       export and deletion. -->
  <script src={themeScript}></script>
  <script type="module" src={supportScript}></script>
  <script nomodule defer src={unsupportedScript}></script>
  <script type="module" src={settingsScript}></script>
  <script type="module" src={copyScript}></script>
  <script type="module" src={printScript}></script>
  <script type="module" src={shareScript}></script>
  <script type="module" src={readingScript}></script>
  <meta
    name="theme-color"
    media="(prefers-color-scheme: light)"
    content={tokens.color.background.light}
  />
  <meta
    name="theme-color"
    media="(prefers-color-scheme: dark)"
    content={tokens.color.background.dark}
  />
  {#if !share}
    <!-- Only public pages, those with a description and a place in the
         sitemap, are for search engines (P18.5); a reader's own pages
         (Today, Progress, Settings) and error pages are not. -->
    <meta name="robots" content="noindex" />
  {/if}
  {#if share}
    <!-- The page's one address, never with a query such as ?today= (BUILD.md
         P29.12); a large preview where the image is wide enough for one. -->
    <link rel="canonical" href="{siteOrigin}{share.path}" />
    <meta name="description" content={share.description} />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content={text("site.name")} />
    <meta property="og:title" content={share.title} />
    <meta property="og:description" content={share.description} />
    <meta property="og:url" content="{siteOrigin}{share.path}" />
    <meta property="og:image" content="{siteOrigin}{share.image.path}" />
    <meta property="og:image:width" content={String(share.image.width)} />
    <meta property="og:image:height" content={String(share.image.height)} />
    <meta
      name="twitter:card"
      content={share.image.width >= 300 && share.image.width >= 1.5 * share.image.height
        ? "summary_large_image"
        : "summary"}
    />
  {/if}
</svelte:head>

<a
  class="absolute -top-40 left-m z-10 rounded-control bg-accent px-m py-xs font-semibold text-on-accent focus:top-xs"
  href="#content"
>
  {text("site.skip-to-content")}
</a>
<SiteHeader current={section} />
<BrowserNotice />
<main id="content" class="page pt-xl pb-xxl focus:outline-none" tabindex="-1">
  {@render children()}
</main>
<footer class="border-t border-line text-caption text-text-muted">
  <div class="page pt-l pb-xl">
    <p class="mt-0 mb-xs">{text("site.independence")}</p>
    <nav aria-label={text("site.about-label")}>
      <ul class="m-0 flex list-none flex-wrap gap-x-m gap-y-xxs p-0">
        <li><a href="/support">{text("site.support")}</a></li>
        <li><a href="/sources">{text("site.sources")}</a></li>
        <li><a href="/criteria">{text("site.criteria")}</a></li>
        <li><a href="/accessibility">{text("site.accessibility")}</a></li>
        <li><a href="/privacy">{text("site.privacy")}</a></li>
        <li><a href="/terms">{text("site.terms")}</a></li>
        <li><a href={appStoreURL}>{text("site.app")}</a></li>
      </ul>
    </nav>
  </div>
</footer>

<script lang="ts">
  // Progress on the web (BUILD.md P8.12, P29.11). The page is sent with the
  // empty state, and loading words that a browser holding a record shows
  // instead; src/browser/reading.js sends this browser's journal to
  // /api/v1/progress and shows the record that comes back. Nothing is
  // stored on the server.
  import State from "#lib/components/State.svelte";
  import { pageTitle } from "#lib/sections.ts";
  import { text } from "#lib/strings.ts";
</script>

<svelte:head>
  <title>{pageTitle(text("section.progress"))}</title>
</svelte:head>

<h1 class="mb-l">{text("section.progress")}</h1>
<!-- What an action in History did, in one sentence, for a screen reader
     (BUILD.md P29.11). -->
<p class="sr-only" role="status" data-said></p>
<div class="card mb-m" role="status" data-progress-offline hidden>
  <p class="my-0 font-semibold">{text("component.offline-title")}</p>
</div>
<div id="progress">
  <p class="card text-text-muted" data-with-record data-loading>{text("component.loading")}</p>
  <div class="card" data-without-record>
    <State
      state={{
        kind: "empty",
        title: text("progress.empty-title"),
        message: text("progress.empty-message"),
      }}
    />
  </div>
</div>

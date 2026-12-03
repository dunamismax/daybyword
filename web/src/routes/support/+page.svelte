<script lang="ts">
  // Support (BUILD.md P16.2). The address is support@daybyword.com (D28);
  // what is kept matches docs/web.md and docs/deploy.md (the browser keeps
  // the record, the server keeps nothing and logs no address). Every word
  // is the string table's.
  import { pageTitle } from "#lib/sections.ts";
  import { appStoreURL } from "#lib/site.ts";
  import { text } from "#lib/strings.ts";

  const address = text("support.address");
  const reportLink = `mailto:${address}?subject=${encodeURIComponent(text("support.report"))}`;
  // The questions to answer, in the message too, so a reader can reply
  // under each (BUILD.md P18.9). Nothing is sent unless the reader sends it.
  const feedback = [
    "support.feedback-plan",
    "support.feedback-hard",
    "support.feedback-change",
    "support.feedback-read",
  ] as const;
  const feedbackLink =
    `mailto:${address}?subject=${encodeURIComponent(text("support.feedback"))}` +
    `&body=${encodeURIComponent(feedback.map((key) => text(key)).join("\n\n\n") + "\n")}`;
  const questions = [
    ["support.q-text", "support.a-text"],
    ["support.q-translation", "support.a-translation"],
    ["support.q-account", "support.a-account"],
    ["support.q-away", "support.a-away"],
    ["support.q-move", "support.a-move"],
    ["support.q-offline", "support.a-offline"],
    ["support.q-app", "support.a-app"],
    ["support.q-free", "support.a-free"],
    ["support.q-church", "site.independence"],
  ] as const;
</script>

<svelte:head>
  <title>{pageTitle(text("support.title"))}</title>
</svelte:head>

<h1>{text("support.title")}</h1>
<p class="mb-xs">{text("support.intro")}</p>
<p class="mt-0 mb-l text-reference-list font-semibold">
  <a href="mailto:{address}">{address}</a>
</p>

<div class="flex flex-col gap-m">
  <section class="card" aria-labelledby="support-report">
    <h2 class="mt-0 mb-xs text-body" id="support-report">{text("support.report")}</h2>
    <p class="mt-0">{text("support.report-intro")}</p>
    <ul class="mt-0 list-disc pl-l">
      <li>{text("support.report-plan")}</li>
      <li>{text("support.report-reading")}</li>
      <li>{text("support.report-what")}</li>
    </ul>
    <p class="mb-0"><a href={reportLink}>{text("support.report-write")}</a></p>
  </section>

  <section class="card" aria-labelledby="support-kept">
    <h2 class="mt-0 mb-xs text-body" id="support-kept">{text("support.kept")}</h2>
    <p class="mt-0">{text("support.kept-record")}</p>
    <p>{text("support.kept-logs")}</p>
    <p>{text("support.kept-none")}</p>
    <p>{text("support.kept-mail")}</p>
    <ul class="m-0 flex list-none flex-wrap gap-x-m gap-y-xxs p-0">
      <li><a href="/privacy">{text("settings.privacy")}</a></li>
      <li><a href="/terms">{text("settings.terms")}</a></li>
    </ul>
  </section>

  <section class="card" aria-labelledby="feedback" id="feedback-section">
    <h2 class="mt-0 mb-xs text-body" id="feedback">{text("support.feedback")}</h2>
    <p class="mt-0">{text("support.feedback-intro")}</p>
    <ul class="mt-0 list-disc pl-l">
      {#each feedback as key (key)}
        <li class="mb-xs">{text(key)}</li>
      {/each}
    </ul>
    <p><a href={feedbackLink}>{text("support.feedback-write")}</a></p>
    <p class="mb-0 text-caption text-text-muted">{text("support.feedback-note")}</p>
  </section>

  <section aria-labelledby="support-questions">
    <h2 class="mt-0 mb-s text-reference-list font-reference-list" id="support-questions">
      {text("support.questions")}
    </h2>
    {#each questions as [question, answer] (question)}
      <h3 class="mt-m mb-xxs text-body">{text(question)}</h3>
      <p class="mt-0">{text(answer)}</p>
      {#if question === "support.q-app"}
        <p class="mt-0"><a href={appStoreURL}>{text("home.app-link")}</a></p>
      {/if}
    {/each}
  </section>
</div>

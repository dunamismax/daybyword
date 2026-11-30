<script lang="ts">
  // Today's cards (docs/product.md, Today; BUILD.md P8.10c), rendered on the
  // server from the journal the browser sent and inserted by
  // src/browser/reading.js, which runs the buttons from their data attributes.
  // Every word is the string table's or the catalog's.
  import type { TodayCard } from "#lib/server/reading.ts";
  import { text } from "#lib/strings.ts";
  import CopyButton from "./CopyButton.svelte";
  import ReferenceBlock from "./ReferenceBlock.svelte";

  let { cards, rhythm }: { cards: readonly TodayCard[]; rhythm?: string } = $props();
</script>

{#each cards as card (card.enrollment)}
  <article class="card mb-m">
    {#if card.welcome}
      <section class="mb-m rounded-control bg-accent-tint p-m" aria-label={text("welcome.title")}>
        <p class="mt-0 font-semibold">{text("welcome.title")}</p>
        {#each card.welcome as choice (choice.choice)}
          <div class="mb-s">
            <button
              type="button"
              class="button button-secondary"
              data-return={choice.choice}
              data-enrollment={card.enrollment}
              data-confirm={`${choice.title}. ${choice.effect}`}
            >
              {choice.title}
            </button>
            <p class="my-xxs text-caption text-text-muted">{choice.effect}</p>
          </div>
        {/each}
        <p class="mb-0 text-caption text-text-muted">{text("welcome.nothing-changes-yet")}</p>
      </section>
    {/if}
    {#if card.readings.length > 0}
      {#each card.readings as reading (reading.assignment)}
        <p class="mb-0 text-label text-text-muted">{reading.label}</p>
        <ReferenceBlock reference={reading.reference} />
        {#each reading.print ?? [] as line (line)}
          <p class="my-0 text-text-muted" aria-hidden="true">{line}</p>
        {/each}
        <div class="actions mt-s flex flex-wrap gap-xs">
          <button
            type="button"
            class="button button-primary"
            data-mark="completed"
            data-enrollment={card.enrollment}
            data-assignment={reading.assignment}
            data-appointed={reading.appointed}
          >
            {text("today.mark-read")}
          </button>
          {#if reading.open}
            <a class="button button-secondary" href={reading.open.href} rel="noopener noreferrer">
              {text("today.open-youversion")}
            </a>
          {/if}
          <CopyButton reference={reading.reference} />
          <button
            type="button"
            class="button button-secondary"
            data-mark="partlyCompleted"
            data-enrollment={card.enrollment}
            data-assignment={reading.assignment}
            data-appointed={reading.appointed}
          >
            {text("today.mark-part")}
          </button>
          <button
            type="button"
            class="button button-secondary"
            data-mark="skipped"
            data-confirm={text("today.skip-confirm")}
            data-enrollment={card.enrollment}
            data-assignment={reading.assignment}
            data-appointed={reading.appointed}
          >
            {text("today.skip")}
          </button>
        </div>
        <details class="mt-s">
          <summary class="min-h-11 cursor-pointer py-xxs text-accent">
            {text("today.earlier")}
          </summary>
          <div class="flex flex-wrap items-end gap-xs">
            <label class="flex flex-col gap-xxs">
              <span>{text("today.earlier-date")}</span>
              <input class="min-h-11" type="date" min={card.start} max={card.today} data-earlier />
            </label>
            <button
              type="button"
              class="button button-secondary"
              data-mark="completed"
              data-earlier-for
              data-enrollment={card.enrollment}
              data-assignment={reading.assignment}
            >
              {text("today.earlier-log")}
            </button>
          </div>
          <p class="mb-0 text-caption text-text-muted">{text("today.earlier-note")}</p>
        </details>
        {#if reading.open?.note}
          <p class="mb-0 text-caption text-text-muted">{reading.open.note}</p>
        {/if}
        {#if reading.chooseTranslation}
          <p class="mb-0 text-caption">
            <a href="/settings">{text("today.choose-translation")}</a>
          </p>
        {/if}
      {/each}
    {:else}
      <p class="mb-0 text-label text-text-muted">{card.plan}</p>
      <p class="mt-xxs text-reference-list font-semibold">{card.message}</p>
    {/if}
    {#if card.celebrations}
      <div class="mt-s rounded-chip bg-accent-tint px-m py-s">
        {#each card.celebrations as words (words)}
          <p class="my-0">{words}</p>
        {/each}
      </div>
    {/if}
    {#if card.lastMark}
      <div class="mt-s flex items-center justify-between gap-s">
        <span class="text-text-muted" id="last-mark-{card.enrollment}">
          {card.lastMark.message}
        </span>
        <!-- Focus lands here after Mark read (reading.js), so it names what it takes back. -->
        <button
          type="button"
          class="min-h-11 cursor-pointer border-0 bg-transparent px-xs font-semibold text-accent"
          aria-describedby="last-mark-{card.enrollment}"
          data-undo={card.lastMark.event}
          data-enrollment={card.enrollment}
        >
          {card.lastMark.redo ? text("today.redo") : text("component.undo")}
        </button>
      </div>
    {/if}
    {#if card.note}
      <p class="mb-0 text-caption text-text-muted">{card.note}</p>
    {/if}
  </article>
{/each}
{#if rhythm}
  <p class="mb-m rounded-chip bg-accent-tint px-m py-s">{rhythm}</p>
{/if}

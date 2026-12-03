<script lang="ts">
  // Progress (docs/product.md, Progress; BUILD.md P8.12), rendered on the
  // server from the journal the browser sent and inserted by
  // src/browser/reading.js: the seven days ending today, each in words and a
  // symbol, with the reading days in a row only when the reader asked (D17),
  // the books explored in any plan with their verses and chapters read
  // (P11.1, P11.4), and each plan's readings by state, never a score, grouped
  // with its history (P11.5).
  import type { ProgressPage } from "#lib/server/reading.ts";
  import { text, type StringKey } from "#lib/strings.ts";

  let { progress }: { progress: ProgressPage } = $props();

  // The archive (P11.5): plans being read first, then paused, finished and
  // stopped ones, each under its own heading.
  const groups = [
    { key: "reading", heading: "progress.group-reading" },
    { key: "paused", heading: "progress.group-paused" },
    { key: "finished", heading: "progress.group-finished" },
    { key: "stopped", heading: "progress.group-stopped" },
  ] as const;

  const weekdays = [
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
    "sunday",
  ] as const;
</script>

<p class="text-text-muted">{text("progress.describes")}</p>
<section class="card mb-m" aria-labelledby="recent-days">
  <h2 class="mt-0 mb-s text-reference-list" id="recent-days">{text("progress.recent-days")}</h2>
  <ol class="m-0 grid list-none grid-cols-7 gap-xxs p-0">
    {#each progress.days as day (day.label)}
      <li class="flex flex-col items-center" aria-label={day.label}>
        <span class="text-caption text-text-muted" aria-hidden="true">{day.initial}</span>
        <span
          class={day.symbol === "✓" ? "text-label text-accent" : "text-label text-text-muted"}
          aria-hidden="true"
        >
          {day.symbol}
        </span>
      </li>
    {/each}
  </ol>
  <p class="mb-0 text-caption text-text-muted">{text("progress.key")}</p>
  {#if progress.inARow}
    <p class="mt-xs mb-0 text-caption">{progress.inARow}</p>
  {/if}
</section>
{#if progress.books.length > 0}
  <section class="card mb-m" aria-labelledby="books-explored">
    <h2 class="mt-0 mb-s text-reference-list" id="books-explored">{text("progress.books")}</h2>
    <ul class="m-0 list-none p-0">
      {#each progress.books as book (book.name)}
        <li class="mb-xs">
          <span class="font-semibold">{book.name}</span>
          <span class="block text-text-muted">{book.detail}</span>
        </li>
      {/each}
    </ul>
    <p class="mb-0 text-caption text-text-muted">{text("progress.books-note")}</p>
  </section>
{/if}
{#each groups as group (group.key)}
  {@const plans = progress.plans.filter((plan) => plan.group === group.key)}
  {#if plans.length > 0}
    <h2 class="mt-l mb-s text-reference-list">{text(group.heading)}</h2>
    {#each plans as plan (plan.enrollment)}
      <section class="card mb-m" aria-label={plan.plan}>
        <h3 class="mt-0 mb-s text-reference-list">{plan.plan}</h3>
        {#if plan.ended}<p class="text-text-muted">{text("progress.stopped")}</p>{/if}
        <p class="my-xxs">{plan.counts}</p>
        {#if plan.others}<p class="my-xxs text-text-muted">{plan.others}</p>{/if}
        {#if plan.finished}<p class="my-xxs text-text-muted">{text("today.finished")}</p>{/if}
        {#if plan.next}<p class="my-xxs">{plan.next}</p>{/if}
        {#if plan.finish}<p class="mb-0 text-text-muted">{plan.finish}</p>{/if}
        <details class="mt-s" data-history={plan.enrollment}>
          <summary class="min-h-11 cursor-pointer py-xxs font-semibold text-accent">
            {text("history.title")}
          </summary>
          <!-- No day to mark on before the plan begins (P29.1). -->
          {#if !plan.ended && plan.start <= plan.today}
            <label class="mt-xs flex flex-col gap-xxs">
              <span>{text("history.date")}</span>
              <input
                class="min-h-11"
                type="date"
                min={plan.start}
                max={plan.today}
                value={plan.today}
                data-history-date
              />
            </label>
            <p class="mt-xxs text-caption text-text-muted">{text("history.date-note")}</p>
          {/if}
          <h4 class="mt-m mb-xs">{text("history.readings")}</h4>
          <ol class="m-0 list-none p-0">
            {#each plan.readings as reading (`${reading.assignment}@${reading.appointed ?? ""}`)}
              <li
                class="flex flex-wrap items-center justify-between gap-xs border-t border-line py-xs"
              >
                <span>
                  <span class="block text-label text-text-muted">{reading.label}</span>
                  <span class="block font-semibold">{reading.reference}</span>
                  <span class="block text-text-muted">{reading.state}</span>
                </span>
                {#if !plan.ended}
                  <span class="flex flex-wrap gap-xs">
                    {#if reading.markable}
                      <button
                        type="button"
                        class="button button-secondary"
                        data-mark="completed"
                        data-enrollment={plan.enrollment}
                        data-assignment={reading.assignment}
                        data-appointed={reading.appointed}
                      >
                        {text("today.mark-read")}
                      </button>
                    {/if}
                    {#if reading.undo}
                      <button
                        type="button"
                        class="button button-secondary"
                        data-undo={reading.undo}
                        data-enrollment={plan.enrollment}
                        data-assignment={reading.assignment}
                        data-appointed={reading.appointed}
                      >
                        {text("component.undo")}
                      </button>
                    {/if}
                  </span>
                {/if}
              </li>
            {/each}
          </ol>
          <h4 class="mt-m mb-xs">{text("history.changes")}</h4>
          <ol class="m-0 list-none p-0" data-changes>
            {#each plan.changes as change, index (index)}
              <li class="border-t border-line py-xs">{change}</li>
            {/each}
          </ol>
          <h4 class="mt-m mb-xs">{text("history.this-plan")}</h4>
          <div class="flex flex-wrap gap-xs">
            {#if plan.actions.pause}
              <button
                type="button"
                class="button button-secondary"
                data-action="pause"
                data-enrollment={plan.enrollment}
              >
                {text("history.pause")}
              </button>
            {/if}
            {#if plan.actions.resume}
              <button
                type="button"
                class="button button-secondary"
                data-action="resume"
                data-enrollment={plan.enrollment}
              >
                {text("history.resume")}
              </button>
            {/if}
            {#if plan.actions.end}
              <button
                type="button"
                class="button button-secondary"
                data-action="end"
                data-confirm={text("history.end-confirm")}
                data-enrollment={plan.enrollment}
              >
                {text("history.end")}
              </button>
            {/if}
            {#if plan.actions.restore}
              <button
                type="button"
                class="button button-secondary"
                data-undo={plan.actions.restore}
                data-enrollment={plan.enrollment}
              >
                {text("history.restore")}
              </button>
            {/if}
          </div>
          {#if plan.actions.pause}
            <p class="mb-0 text-caption text-text-muted">{text("history.pause-note")}</p>
          {/if}
          {#if plan.scheduling}
            {@const scheduling = plan.scheduling}
            <details class="mt-s" data-change-schedule>
              <summary class="button button-secondary">{text("history.change")}</summary>
              <form
                class="mt-s flex flex-col gap-s"
                data-change={plan.enrollment}
                data-behavior={scheduling.behavior}
                data-change-problem-text={text("history.change-problem")}
              >
                <p class="m-0 text-caption text-text-muted">{text("history.change-note")}</p>
                {#if scheduling.start}
                  <label class="flex flex-col gap-xs">
                    <span class="font-semibold">{text("start.on")}</span>
                    <input
                      class="min-h-11"
                      type="date"
                      name="start"
                      value={scheduling.start}
                      min={plan.today}
                      data-was={scheduling.start}
                    />
                  </label>
                {/if}
                {#if !scheduling.calendar && scheduling.behaviors.length > 1}
                  <fieldset class="m-0 min-w-0 border-0 p-0">
                    <legend class="mb-xs font-semibold">{text("start.schedule")}</legend>
                    {#each scheduling.behaviors as behavior (behavior)}
                      <label class="flex min-h-11 items-start gap-xs py-xxs">
                        <input
                          class="mt-xxs accent-accent"
                          type="radio"
                          name="behavior"
                          value={behavior}
                          checked={behavior === scheduling.behavior}
                          data-was={behavior === scheduling.behavior ? "" : undefined}
                        />
                        <span>
                          <span class="font-semibold">
                            {text(`plan.behavior-${behavior}` as StringKey)}
                          </span><br /><span class="text-caption text-text-muted">
                            {text(`plan.behavior-${behavior}-about` as StringKey)}
                          </span>
                        </span>
                      </label>
                    {/each}
                  </fieldset>
                {/if}
                <div
                  class="flex flex-col gap-s"
                  data-finish-date
                  hidden={scheduling.behavior !== "finish-date"}
                >
                  <label class="flex flex-col gap-xs">
                    <span class="font-semibold">{text("start.finish")}</span>
                    <input
                      class="min-h-11"
                      type="date"
                      name="finish"
                      value={scheduling.finish}
                      min={plan.today}
                      data-was={scheduling.behavior === "finish-date"
                        ? scheduling.finish
                        : undefined}
                    />
                  </label>
                  <label class="flex flex-col gap-xs">
                    <span class="font-semibold">{text("start.limit")}</span>
                    <input
                      class="min-h-11 w-24"
                      type="number"
                      name="limit"
                      min="1"
                      max="10"
                      value={scheduling.limit}
                      data-was={scheduling.behavior === "finish-date"
                        ? String(scheduling.limit)
                        : undefined}
                    />
                  </label>
                </div>
                <fieldset
                  class="m-0 min-w-0 border-0 p-0"
                  data-was={scheduling.readingDays.join(",")}
                >
                  <legend class="mb-xs font-semibold">{text("start.days")}</legend>
                  <div class="flex flex-wrap gap-xs">
                    {#each weekdays as weekday, index (weekday)}
                      <label
                        class="inline-flex min-h-11 cursor-pointer items-center gap-xs rounded-control bg-surface-soft px-m has-checked:bg-accent-tint has-checked:font-semibold"
                      >
                        <input
                          class="m-0 accent-accent"
                          type="checkbox"
                          name="day"
                          value={index + 1}
                          checked={scheduling.readingDays.includes(index + 1)}
                        />
                        {text(`weekday.${weekday}`)}
                      </label>
                    {/each}
                  </div>
                  <p class="mb-0 text-caption text-text-muted">
                    {text(scheduling.calendar ? "start.days-calendar" : "start.days-rest")}
                  </p>
                </fieldset>
                <p class="m-0" data-change-preview data-nothing={text("history.change-nothing")}>
                  {text("history.change-nothing")}
                </p>
                <button type="button" class="button button-secondary" data-use-later hidden>
                  {text("start.use-later")}
                </button>
                <p class="m-0 text-danger" role="alert" data-change-problem hidden></p>
                <div class="actions flex flex-wrap gap-xs">
                  <button type="submit" class="button button-primary" data-change-apply disabled>
                    {text("history.change-apply")}
                  </button>
                </div>
              </form>
            </details>
          {/if}
          {#if plan.actions.calendar}
            <button
              type="button"
              class="button button-secondary mt-s"
              data-calendar={plan.enrollment}
              data-filename="{plan.plan}.ics"
            >
              {text("calendar.add")}
            </button>
            <p class="mb-0 text-caption text-text-muted">{text("calendar.note")}</p>
          {/if}
        </details>
      </section>
    {/each}
  {/if}
{/each}

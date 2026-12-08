import { useCallback, useEffect, useId, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader } from "@/components/ui/empty";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { TooltipComponent } from "@/components/ui/tooltip";

import { useTranslation } from "@/hooks/useTranslation";

import type { PanelObservation } from "@/lib/observations";
import {
  dailyReport,
  reportingDay,
  summarizeObservations,
} from "@/lib/observations";
import { cn } from "@/lib/utils";

/** Intake and output keep distinct colours from CARE's palette. */
const MARKER = { input: "bg-teal-600", output: "bg-blue-600" } as const;
const MARKER_CLASS = "mr-2 size-2.25 shrink-0 rounded-xs";
/** A keyboard-scrollable region; it scrolls instead of the Table's own box. */
const SCROLL_REGION =
  "focus-visible:outline-ring max-w-full overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 print:overflow-visible *:data-[slot=table-container]:overflow-visible *:data-[slot=table-container]:border-0";
const CARD_CLASS = "min-w-0 overflow-hidden break-inside-avoid";
/** How the entry log shows a time, both its own and those inside notes. */
const ENTRY_TIME: Intl.DateTimeFormatOptions = {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
};
/** Notes store measurement times as ISO timestamps (see IOEntry). */
const ISO_TIMESTAMP =
  /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})/g;

export default function IOHistory({
  load,
}: {
  load: (signal: AbortSignal) => Promise<PanelObservation[]>;
}) {
  const { t } = useTranslation();
  const dateId = useId();
  const controller = useRef<AbortController | null>(null);
  const [result, setResult] =
    useState<ReturnType<typeof summarizeObservations>>();
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [day, setDay] = useState("");
  const [filter, setFilter] = useState("all");
  const refresh = useCallback(async () => {
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    setStatus("loading");
    setResult(undefined);
    try {
      const observations = await load(request.signal);
      if (!request.signal.aborted) {
        setResult(summarizeObservations(observations));
        setStatus("ready");
      }
    } catch {
      if (!request.signal.aborted) setStatus("error");
    }
  }, [load]);
  useEffect(() => {
    void refresh();
    return () => controller.current?.abort();
  }, [refresh]);
  const format = (value: number) =>
    new Intl.NumberFormat(undefined, { maximumFractionDigits: 3 }).format(
      value,
    );
  const signed = (value: number) => `${value > 0 ? "+" : ""}${format(value)}`;
  const dates = [
    ...new Set(
      result?.entries
        .map((entry) => reportingDay(entry.recordedAt))
        .filter(Boolean),
    ),
  ]
    .sort()
    .reverse();
  const selectedDay = day || dates[0] || reportingDay(new Date().toISOString());
  const report = dailyReport(result?.entries ?? [], selectedDay);
  const entries = report.entries.filter(
    (entry) => filter === "all" || entry.kind.direction === filter,
  );
  const max = Math.max(
    1,
    ...report.hours.flatMap((hour) => [hour.input, hour.output]),
  );
  const timeFormat = new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  return (
    <section
      className="flex flex-col gap-4"
      aria-label={t("history_title")}
      aria-busy={status === "loading"}
    >
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight md:text-2xl">
            {t("page_title")}
          </h2>
          <p className="text-muted-foreground mt-1">{t("history_tab_scope")}</p>
        </div>
        <Field className="w-auto min-w-[170px] gap-1.5 print:hidden">
          <FieldLabel htmlFor={dateId} className="text-xs">
            {t("reporting_date")}
          </FieldLabel>
          <Input
            id={dateId}
            type="date"
            value={selectedDay}
            onChange={(event) => setDay(event.target.value)}
          />
        </Field>
      </header>
      <p className="text-muted-foreground text-xs">{t("reporting_scope")}</p>
      {status === "loading" && (
        <p role="status" className="text-muted-foreground py-7 text-center">
          {t("loading")}
        </p>
      )}
      {status === "error" && (
        <div className="flex flex-col items-start gap-2">
          <p role="alert" className="text-destructive">
            {t("history_error")}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={refresh}>
            {t("retry")}
          </Button>
        </div>
      )}
      {result && (
        <>
          <div
            className="grid grid-cols-3 gap-1.5 md:gap-3"
            data-slot="io-summary"
          >
            {(["input", "output", "balance"] as const).map((key) => (
              <Card key={key} className="p-2.5 md:px-5 md:py-4">
                <span className="text-muted-foreground flex items-center text-xs md:text-sm">
                  {key !== "balance" && (
                    <span
                      className={cn(MARKER_CLASS, MARKER[key])}
                      aria-hidden="true"
                    />
                  )}
                  {t(`total_${key}`)}
                </span>
                <strong className="mt-1.5 block text-xl font-semibold tabular-nums md:text-3xl">
                  {key === "balance"
                    ? signed(report[key])
                    : format(report[key])}
                  <small className="text-muted-foreground ml-1.5 text-xs font-normal">
                    {t("unit")}
                  </small>
                </strong>
              </Card>
            ))}
          </div>
          <div className="text-muted-foreground flex flex-wrap items-baseline gap-2 text-xs">
            <span>{t("encounter_balance")}</span>
            <b className="text-foreground tabular-nums">
              {signed(result.balance)} {t("unit")}
            </b>
          </div>
          {!!result.skipped && (
            <p role="status">
              {t("history_skipped", { count: result.skipped })}
            </p>
          )}
          {result.entries.some((entry) => !reportingDay(entry.recordedAt)) && (
            <p role="status">{t("history_undated")}</p>
          )}
          {!report.entries.length ? (
            <Empty role="status" className="py-7">
              <EmptyHeader>
                <EmptyDescription>{t("history_empty")}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <>
              <Card
                size="sm"
                role="region"
                aria-label={t("hourly_title")}
                className={CARD_CLASS}
              >
                <CardHeader>
                  <CardTitle role="heading" aria-level={3}>
                    {t("hourly_title")}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {t("hourly_scope")}
                  </CardDescription>
                  <CardAction className="flex gap-4 text-xs">
                    {(["input", "output"] as const).map((direction) => (
                      <span key={direction} className="flex items-center">
                        <span
                          className={cn(MARKER_CLASS, MARKER[direction])}
                          aria-hidden="true"
                        />
                        {t(direction)}
                      </span>
                    ))}
                  </CardAction>
                </CardHeader>
                <CardContent>
                  <div
                    className={SCROLL_REGION}
                    tabIndex={0}
                    role="region"
                    aria-label={t("hourly_title")}
                  >
                    <div className="flex min-w-[760px] gap-1.25 pt-2 pb-1">
                      {report.hours.map((hour) => {
                        const label = timeFormat.format(hour.time);
                        const description = hour.count
                          ? t("hour_summary", {
                              time: label,
                              input: format(hour.input),
                              output: format(hour.output),
                            })
                          : t("hour_empty", { time: label });
                        return (
                          <TooltipComponent
                            key={hour.time}
                            content={description}
                          >
                            <div
                              className="focus-visible:outline-ring min-w-0 flex-1 rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2"
                              tabIndex={0}
                              aria-label={description}
                            >
                              <div className="border-stronger-border flex h-21 flex-col justify-end border-b">
                                <div
                                  className={cn(
                                    "rounded-t-[3px]",
                                    MARKER.input,
                                  )}
                                  style={{
                                    height: `${(hour.input / max) * 100}%`,
                                  }}
                                />
                              </div>
                              <div className="h-21">
                                <div
                                  className={cn(
                                    "rounded-b-[3px]",
                                    MARKER.output,
                                  )}
                                  style={{
                                    height: `${(hour.output / max) * 100}%`,
                                  }}
                                />
                              </div>
                              <span className="text-muted-foreground mt-2 block text-center text-[10px] tabular-nums">
                                {label}
                              </span>
                            </div>
                          </TooltipComponent>
                        );
                      })}
                    </div>
                  </div>
                </CardContent>
              </Card>
              <div className="grid gap-4 lg:grid-cols-2">
                <Card
                  size="sm"
                  role="region"
                  aria-label={t("by_shift")}
                  className={CARD_CLASS}
                >
                  <CardHeader className="border-b">
                    <CardTitle role="heading" aria-level={3}>
                      {t("by_shift")}
                    </CardTitle>
                    <CardAction className="text-muted-foreground text-xs">
                      {t("unit")}
                    </CardAction>
                  </CardHeader>
                  <div
                    className={SCROLL_REGION}
                    tabIndex={0}
                    role="region"
                    aria-label={t("by_shift")}
                  >
                    <Table className="min-w-[400px] tabular-nums">
                      <TableHeader>
                        <TableRow>
                          {["shift", "input", "output", "balance", "urine"].map(
                            (key) => (
                              <TableHead
                                scope="col"
                                key={key}
                                className={cn(
                                  "px-4",
                                  key !== "shift" && "text-right",
                                )}
                              >
                                {t(key)}
                              </TableHead>
                            ),
                          )}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {report.shifts.map((shift) => (
                          <TableRow key={shift.key}>
                            <TableHead
                              scope="row"
                              className="h-auto bg-transparent px-4 py-2"
                            >
                              {t(shift.key)}
                              <span className="text-muted-foreground block text-xs font-normal">
                                {shift.range}
                              </span>
                            </TableHead>
                            {(
                              ["input", "output", "balance", "urine"] as const
                            ).map((key) => (
                              <TableCell key={key} className="px-4 text-right">
                                {shift.count
                                  ? key === "balance"
                                    ? signed(shift[key])
                                    : format(shift[key])
                                  : "—"}
                              </TableCell>
                            ))}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  <CardFooter className="text-muted-foreground pt-3 text-xs">
                    <p>{t("shift_scope")}</p>
                  </CardFooter>
                </Card>
                <Card
                  size="sm"
                  role="region"
                  aria-label={t("by_source")}
                  className={CARD_CLASS}
                >
                  <CardHeader className="border-b">
                    <CardTitle role="heading" aria-level={3}>
                      {t("by_source")}
                    </CardTitle>
                    <CardAction className="text-muted-foreground text-xs">
                      {t("unit")}
                    </CardAction>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 gap-6 pt-4">
                    {(["input", "output"] as const).map((direction) => (
                      <div key={direction}>
                        <h4 className="flex items-center font-medium">
                          <span
                            className={cn(MARKER_CLASS, MARKER[direction])}
                            aria-hidden="true"
                          />
                          {t(direction)}
                        </h4>
                        {!report.sources.some(
                          (source) => source.kind.direction === direction,
                        ) && (
                          <p className="text-muted-foreground text-xs">
                            {t(`empty_${direction}`)}
                          </p>
                        )}
                        {report.sources
                          .filter(
                            (source) => source.kind.direction === direction,
                          )
                          .map((source) => (
                            <div className="mt-3 text-xs" key={source.kind.key}>
                              <div className="flex justify-between gap-3">
                                <span>{t(source.kind.key)}</span>
                                <b className="font-medium tabular-nums">
                                  {format(source.volume)}
                                </b>
                              </div>
                              <div
                                className="bg-muted-background mt-1.5 h-1 rounded-xs"
                                aria-hidden="true"
                              >
                                <div
                                  className={cn(
                                    "h-1 rounded-xs",
                                    MARKER[direction],
                                  )}
                                  style={{
                                    width: `${report[direction] ? (source.volume / report[direction]) * 100 : 0}%`,
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
              <Card
                size="sm"
                role="region"
                aria-label={t("entries")}
                className={CARD_CLASS}
              >
                <CardHeader className="border-b">
                  <CardTitle role="heading" aria-level={3}>
                    {t("entries")}{" "}
                    <span className="text-muted-foreground ml-1.5 text-xs font-normal">
                      {entries.length}
                    </span>
                  </CardTitle>
                  <CardAction className="print:hidden">
                    <ToggleGroup
                      variant="outline"
                      size="sm"
                      aria-label={t("filter_entries")}
                      value={[filter]}
                      onValueChange={(value) => {
                        if (value[0]) setFilter(value[0]);
                      }}
                    >
                      {["all", "input", "output"].map((key) => (
                        <ToggleGroupItem key={key} value={key}>
                          {t(key)}
                        </ToggleGroupItem>
                      ))}
                    </ToggleGroup>
                  </CardAction>
                </CardHeader>
                <div
                  className={SCROLL_REGION}
                  tabIndex={0}
                  role="region"
                  aria-label={t("entries")}
                  data-slot="io-history-entries"
                >
                  <Table className="min-w-[700px]">
                    <TableHeader>
                      <TableRow>
                        {["recorded_at", "type", "kind", "notes", "volume"].map(
                          (key) => (
                            <TableHead
                              scope="col"
                              key={key}
                              className={cn(
                                "px-4",
                                key === "volume" && "text-right",
                              )}
                            >
                              {t(key)}
                            </TableHead>
                          ),
                        )}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {entries.map((entry) => (
                        <TableRow key={entry.id}>
                          <TableCell className="px-4 align-top">
                            <time
                              className="tabular-nums"
                              dateTime={entry.recordedAt}
                            >
                              {new Date(entry.recordedAt).toLocaleString(
                                undefined,
                                ENTRY_TIME,
                              )}
                            </time>
                          </TableCell>
                          <TableCell className="px-4 align-top">
                            <Badge variant="outline" size="sm">
                              <span
                                className={cn(
                                  "size-1.5 rounded-full",
                                  MARKER[entry.kind.direction],
                                )}
                                aria-hidden="true"
                              />
                              {t(entry.kind.direction)}
                            </Badge>
                          </TableCell>
                          <TableCell className="px-4 align-top whitespace-normal">
                            {t(entry.kind.key)}
                          </TableCell>
                          <TableCell className="text-muted-foreground max-w-[360px] px-4 align-top text-xs whitespace-pre-wrap wrap-anywhere">
                            {entry.note
                              ? entry.note.replace(ISO_TIMESTAMP, (iso) =>
                                  new Date(iso).toLocaleString(
                                    undefined,
                                    ENTRY_TIME,
                                  ),
                                )
                              : "—"}
                          </TableCell>
                          <TableCell className="px-4 text-right align-top font-medium tabular-nums">
                            {format(entry.volume)}
                          </TableCell>
                        </TableRow>
                      ))}
                      {!entries.length && (
                        <TableRow>
                          <TableCell
                            colSpan={5}
                            className="text-muted-foreground px-4 py-7 text-center whitespace-normal"
                          >
                            {t("filter_empty")}
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </Card>
            </>
          )}
          <p className="text-muted-foreground border-t pt-3 text-xs">
            {t("history_limits")}
          </p>
        </>
      )}
    </section>
  );
}

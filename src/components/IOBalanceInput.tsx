import { ChevronsLeftRightIcon, ChevronsRightLeftIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { useTranslation } from "@/hooks/useTranslation";

import { selected, totals } from "@/lib/group";
import { PLUG_ROOT_CLASS } from "@/lib/plug-root";
import { cn } from "@/lib/utils";
import "@/style/index.css";
import type { GroupInputProps, QuestionnaireResponse } from "@/types/host";

import IOEntry from "./IOEntry";

/** Intake and output keep distinct colours from CARE's palette. */
const MARKER = { input: "bg-teal-600", output: "bg-blue-600" } as const;

export default function IOBalanceInput({
  rows,
  fields,
  addRow,
  disabled,
}: GroupInputProps) {
  const { t } = useTranslation();
  const summary = totals(rows);
  const [expandedTables, setExpandedTables] = useState({
    input: false,
    output: false,
  });
  // The blank row takes the key the host gives the next row, so it stays
  // mounted (and keeps focus) when an edit turns it into an entry.
  const [savedNextKey, setNextKey] = useState(0);
  const nextKey = Math.max(savedNextKey, ...rows.map((row) => row.key + 1));
  if (nextKey !== savedNextKey) setNextKey(nextKey);
  const format = (value: number) =>
    new Intl.NumberFormat(undefined, { maximumFractionDigits: 3 }).format(
      value,
    );
  return (
    <div
      className={cn(PLUG_ROOT_CLASS, "flex min-w-0 flex-col gap-4 text-sm")}
      data-slot="io-balance-form"
    >
      {!!summary.incomplete && (
        <p
          role="status"
          className="rounded-md bg-yellow-50 px-2 py-1 text-xs text-yellow-800 dark:bg-yellow-400/15 dark:text-yellow-300"
        >
          {t("incomplete", { count: summary.incomplete })}
        </p>
      )}
      {(["input", "output"] as const).map((direction) => {
        const entries = rows
          .map((row, index) => ({ row, index }))
          .filter(
            ({ row }) => (selected(row)?.direction ?? "input") === direction,
          );
        const expanded = disabled || expandedTables[direction];
        const toggle = () =>
          setExpandedTables((previous) => ({
            ...previous,
            [direction]: !previous[direction],
          }));
        const defaultKind = direction === "input" ? "oral_measured" : "urine";
        const initial: Record<string, Partial<QuestionnaireResponse>> = {
          kind: { values: [{ type: "string", value: defaultKind }] },
          availability: { values: [{ type: "string", value: "known" }] },
          measured_at: { values: [{ type: "dateTime", value: new Date() }] },
        };
        const head = "px-2.5 print:p-1 print:whitespace-normal";
        const optional = cn(head, !expanded && "hidden print:table-cell");
        return (
          <section
            className="flex flex-col gap-2"
            key={direction}
            aria-label={t(direction)}
          >
            <div className="flex items-center justify-between gap-3">
              <h4 className="flex items-center font-medium">
                <span
                  className={cn(
                    "mr-2 size-2.25 shrink-0 rounded-xs",
                    MARKER[direction],
                  )}
                  aria-hidden="true"
                />
                {t(direction)}
              </h4>
              <span className="text-muted-foreground tabular-nums">
                {format(summary[direction])} {t("unit")}
              </span>
            </div>
            <div
              className="focus-visible:outline-ring max-w-full overflow-x-auto rounded-md border focus-visible:outline-2 focus-visible:outline-offset-2 print:overflow-visible *:data-[slot=table-container]:overflow-visible *:data-[slot=table-container]:border-0"
              role="region"
              aria-label={t(`${direction}_entries`)}
              tabIndex={0}
            >
              <Table
                className={cn(
                  disabled
                    ? "min-w-0"
                    : expanded
                      ? "min-w-[1420px]"
                      : "min-w-[600px]",
                  "print:min-w-0 print:table-fixed print:text-[10px]",
                )}
              >
                <TableCaption className="sr-only">
                  {t(`${direction}_entries`)}
                </TableCaption>
                <TableHeader>
                  <TableRow>
                    {["kind", "details", "volume"].map((key) => (
                      <TableHead scope="col" key={key} className={head}>
                        {t(key)}
                      </TableHead>
                    ))}
                    {!disabled && (
                      <TableHead scope="col" className="w-8 p-0 print:hidden">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground w-8 md:[--button-size:--spacing(9)]"
                          aria-expanded={expanded}
                          aria-label={t(
                            expanded ? "hide_optional" : "show_optional",
                          )}
                          title={t(
                            expanded ? "hide_optional" : "show_optional",
                          )}
                          onClick={toggle}
                        >
                          {expanded ? (
                            <ChevronsRightLeftIcon />
                          ) : (
                            <ChevronsLeftRightIcon />
                          )}
                        </Button>
                      </TableHead>
                    )}
                    {["availability", "when", "start", "comment"].map((key) => (
                      <TableHead scope="col" key={key} className={optional}>
                        {t(key)}
                      </TableHead>
                    ))}
                    {!disabled && (
                      <TableHead scope="col" className={head}>
                        <span className="sr-only">{t("actions")}</span>
                      </TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[
                    ...entries.map(({ row, index }) => (
                      <IOEntry
                        key={row.key}
                        row={row}
                        number={index + 1}
                        disabled={disabled}
                        expanded={expanded}
                        onToggleAdvanced={toggle}
                      />
                    )),
                    !disabled && (
                      <IOEntry
                        key={nextKey}
                        row={{
                          key: nextKey,
                          fields: Object.fromEntries(
                            Object.entries(fields).map(([key, field]) => [
                              key,
                              field && {
                                ...field,
                                response: {
                                  ...field.response,
                                  values: initial[key]?.values ?? [],
                                },
                              },
                            ]),
                          ),
                          onChange: (updates) => {
                            if (
                              !Object.values(updates).some(
                                (update) => update.values?.length,
                              )
                            )
                              return;
                            addRow({ ...initial, ...updates });
                          },
                          remove: () => {},
                        }}
                        number={rows.length + 1}
                        disabled={disabled}
                        placeholder={t(`new_${direction}`)}
                        expanded={expanded}
                        onToggleAdvanced={toggle}
                      />
                    ),
                  ]}
                  {disabled && !entries.length && (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className="text-muted-foreground px-4 py-7 text-center whitespace-normal"
                      >
                        {t(`empty_${direction}`)}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </section>
        );
      })}
      <Card
        className="bg-soft-background grid grid-cols-3 px-2 py-2 shadow-none md:px-4 md:py-2.5"
        data-slot="io-summary"
        aria-label={t("totals_scope")}
      >
        {(["input", "output", "balance"] as const).map((key) => (
          <div
            key={key}
            className="flex flex-col px-2 first:pl-0 not-first:border-l md:px-3"
          >
            <span className="text-muted-foreground text-xs">{t(key)}</span>
            <strong className="text-base font-semibold tabular-nums md:text-lg">
              {key === "balance" && summary[key] > 0 ? "+" : ""}
              {format(summary[key])}
              <small className="text-muted-foreground ml-1.5 text-xs font-normal">
                {t("unit")}
              </small>
            </strong>
          </div>
        ))}
      </Card>
    </div>
  );
}

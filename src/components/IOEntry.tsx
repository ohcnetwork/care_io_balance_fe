import {
  ChevronsLeftRightIcon,
  ChevronsRightLeftIcon,
  Trash2Icon,
} from "lucide-react";
import { Fragment, useId } from "react";

import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TableCell, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

import { useTranslation } from "@/hooks/useTranslation";

import { KINDS, localDateTime, selected } from "@/lib/group";
import { cn } from "@/lib/utils";
import type { GroupRow, QuestionnaireResponse } from "@/types/host";

/** Compact (36px) controls on wider screens, CARE's touch size below. */
const INPUT_CLASS = "md:[--input-height:--spacing(9)]";

export default function IOEntry({
  row,
  number,
  disabled,
  expanded,
  onToggleAdvanced,
  placeholder,
}: {
  row: GroupRow;
  placeholder?: string;
  number: number;
  disabled: boolean;
  expanded: boolean;
  onToggleAdvanced: () => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  const kind = selected(row);
  const field = kind ? row.fields[kind.key] : null;
  const value = (key: string) => row.fields[key]?.response.values[0]?.value;
  const available = value("availability") ?? "known";
  const visible = (key: string) => row.fields[key] && !row.fields[key]?.hidden;
  const locked = (key: string) =>
    disabled || !row.fields[key] || !!row.fields[key]?.disabled;
  const rowLocked = Object.values(row.fields).some(
    (f) => f && (f.question.read_only || (!f.hidden && f.disabled)),
  );
  const patch = (updates: Record<string, Partial<QuestionnaireResponse>>) => {
    if (disabled) return;
    const nextKind = String(
      updates.kind?.values?.[0]?.value ?? kind?.key ?? "",
    );
    const next = (key: string) =>
      key in updates ? updates[key].values?.[0]?.value : value(key);
    const timestamp = (v: unknown) => {
      const date = new Date(v as string | Date);
      return v && Number.isFinite(date.getTime()) ? date.toISOString() : "";
    };
    const note = [
      next("source") ? t("source_note", { source: next("source") }) : "",
      next("measured_at")
        ? `${t("when")}: ${timestamp(next("measured_at"))}`
        : "",
      next("period_start")
        ? `${t("start")}: ${timestamp(next("period_start"))}`
        : "",
      next("comment") ? String(next("comment")) : "",
    ]
      .filter(Boolean)
      .join("\n");
    if (nextKind && !locked(nextKind))
      updates[nextKind] = { ...updates[nextKind], note };
    row.onChange(updates);
  };
  const textPatch = (key: string, text: string) =>
    patch({ [key]: { values: text ? [{ type: "string", value: text }] : [] } });
  const errors = Object.values(row.fields).flatMap((f) =>
    f && !f.hidden ? f.errors : [],
  );
  const cell = cn(
    "px-2.5 py-1.5 whitespace-normal print:p-1",
    disabled && "wrap-anywhere",
  );
  const optional = cn(
    cell,
    !disabled && "min-w-[190px]",
    !expanded && "hidden print:table-cell",
  );
  const kindOptions = (row.fields.kind?.question.answer_option ?? []).filter(
    (option) =>
      KINDS.some(
        (candidate) =>
          candidate.key === option.value &&
          candidate.direction === (kind?.direction ?? "input"),
      ),
  );
  return (
    <TableRow
      data-slot={placeholder ? "io-new-entry" : "io-entry"}
      className={placeholder ? "bg-soft-background" : "break-inside-avoid"}
      aria-label={placeholder ?? t("entry", { number })}
    >
      <TableCell className={cn(cell, !disabled && "min-w-[230px]")}>
        {visible("kind") && (
          <>
            <Label htmlFor={`${id}-kind`} className="sr-only">
              {t("kind")}
            </Label>
            {disabled ? (
              <strong>{kind ? t(kind.key) : t("missing")}</strong>
            ) : (
              <Select
                value={kind?.key ?? ""}
                disabled={locked("kind") || rowLocked}
                onValueChange={(next) => {
                  if (!row.fields[next] || !KINDS.some((k) => k.key === next))
                    return;
                  patch({
                    kind: { values: [{ type: "string", value: next }] },
                    ...(kind ? { [kind.key]: { values: [], note: "" } } : {}),
                    [next]: { values: field?.response.values ?? [] },
                  });
                }}
              >
                <SelectTrigger id={`${id}-kind`} size="sm" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {kindOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {t(option.value)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </>
        )}
        {!field && (
          <FieldError className="mt-1 flex">{t("schema_error")}</FieldError>
        )}
        {errors.length > 0 && (
          <FieldError className="mt-1 flex">
            <span className="flex flex-col">
              {errors.map((error, index) => (
                <span key={index}>{error.msg ?? error.error}</span>
              ))}
            </span>
          </FieldError>
        )}
      </TableCell>
      <TableCell className={cn(cell, !disabled && "w-full min-w-[190px]")}>
        {visible("source") && (!disabled || !!value("source")) && (
          <>
            <Label htmlFor={`${id}-source`} className="sr-only">
              {t("source")}
            </Label>
            {disabled ? (
              <span className="whitespace-pre-wrap">
                {String(value("source") ?? "")}
              </span>
            ) : (
              <Input
                id={`${id}-source`}
                className={INPUT_CLASS}
                placeholder={t("details_placeholder")}
                value={String(value("source") ?? "")}
                disabled={locked("source") || (kind ? locked(kind.key) : true)}
                onChange={(e) => textPatch("source", e.target.value)}
              />
            )}
          </>
        )}
      </TableCell>
      <TableCell className={cn(cell, !disabled && "min-w-[120px]")}>
        {field && !field.hidden && (
          <>
            <Label htmlFor={`${id}-volume`} className="sr-only">
              {t("volume")}
            </Label>
            {disabled ? (
              <strong>
                {available === "known"
                  ? String(field.response.values[0]?.value ?? t("missing"))
                  : t("missing")}
              </strong>
            ) : (
              <Input
                id={`${id}-volume`}
                className={cn(INPUT_CLASS, "text-right tabular-nums")}
                type="number"
                placeholder="0"
                inputMode="decimal"
                min="0"
                step="any"
                disabled={locked(kind!.key) || available !== "known"}
                value={String(field.response.values[0]?.value ?? "")}
                aria-invalid={field.errors.length > 0}
                onChange={(e) =>
                  patch({
                    [kind!.key]: {
                      values:
                        e.target.value === ""
                          ? []
                          : [{ type: "number", value: e.target.value }],
                    },
                  })
                }
              />
            )}
          </>
        )}
      </TableCell>
      {!disabled && (
        <TableCell className="bg-soft-background w-8 p-0 print:hidden">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="text-muted-foreground w-8 md:[--button-size:--spacing(9)]"
            aria-expanded={expanded}
            aria-label={t(expanded ? "hide_optional" : "show_optional")}
            title={t(expanded ? "hide_optional" : "show_optional")}
            onClick={onToggleAdvanced}
          >
            {expanded ? <ChevronsRightLeftIcon /> : <ChevronsLeftRightIcon />}
          </Button>
        </TableCell>
      )}
      <TableCell className={optional}>
        {visible("availability") && (
          <>
            <Label htmlFor={`${id}-availability`} className="sr-only">
              {t("availability")}
            </Label>
            {disabled ? (
              <span>{t(String(available))}</span>
            ) : (
              <Select
                value={String(available)}
                disabled={locked("availability") || !kind || locked(kind.key)}
                onValueChange={(next) =>
                  patch({
                    availability: {
                      values: [{ type: "string", value: next }],
                    },
                    ...(kind ? { [kind.key]: { values: [] } } : {}),
                  })
                }
              >
                <SelectTrigger
                  id={`${id}-availability`}
                  size="sm"
                  className="w-full"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(row.fields.availability?.question.answer_option ?? []).map(
                    (option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {t(option.value)}
                      </SelectItem>
                    ),
                  )}
                </SelectContent>
              </Select>
            )}
          </>
        )}
      </TableCell>
      {(["measured_at", "period_start"] as const).map((key) => (
        <Fragment key={key}>
          <TableCell className={optional}>
            {visible(key) && (!disabled || !!value(key)) && (
              <>
                <Label htmlFor={`${id}-${key}`} className="sr-only">
                  {t(key === "measured_at" ? "when" : "start")}
                </Label>
                {disabled ? (
                  <span>
                    {value(key)
                      ? new Date(value(key) as string | Date).toLocaleString()
                      : t("missing")}
                  </span>
                ) : (
                  <Input
                    id={`${id}-${key}`}
                    className={INPUT_CLASS}
                    type="datetime-local"
                    disabled={locked(key) || (kind ? locked(kind.key) : true)}
                    value={localDateTime(value(key) as Date | undefined)}
                    onChange={(e) =>
                      patch({
                        [key]: {
                          values: e.target.value
                            ? [
                                {
                                  type: "dateTime",
                                  value: new Date(e.target.value),
                                },
                              ]
                            : [],
                        },
                      })
                    }
                  />
                )}
              </>
            )}
          </TableCell>
        </Fragment>
      ))}
      <TableCell className={optional}>
        {visible("comment") && (
          <>
            <Label htmlFor={`${id}-comment`} className="sr-only">
              {t("comment")}
            </Label>
            {disabled ? (
              <span className="whitespace-pre-wrap">
                {String(value("comment") ?? "")}
              </span>
            ) : (
              <Textarea
                id={`${id}-comment`}
                className="min-h-12 md:min-h-9"
                rows={1}
                value={String(value("comment") ?? "")}
                disabled={locked("comment") || (kind ? locked(kind.key) : true)}
                onChange={(e) => textPatch("comment", e.target.value)}
              />
            )}
          </>
        )}
      </TableCell>
      {!disabled && (
        <TableCell className={cell}>
          {!placeholder && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 w-8 md:[--button-size:--spacing(9)] print:hidden"
              disabled={rowLocked}
              aria-label={t("remove", { number })}
              onClick={row.remove}
            >
              <Trash2Icon />
            </Button>
          )}
        </TableCell>
      )}
    </TableRow>
  );
}

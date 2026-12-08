import { useEffect, useId } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

import { useTranslation } from "@/hooks/useTranslation";

import { PLUG_ROOT_CLASS } from "@/lib/plug-root";
import { cn } from "@/lib/utils";
import "@/style/index.css";
import type { GroupBuilderProps } from "@/types/host";

export default function IOBuilder({ question, onChange }: GroupBuilderProps) {
  const { t } = useTranslation();
  const labelId = useId();
  useEffect(() => {
    if (!question.is_component) onChange({ is_component: true });
  }, [question.is_component, onChange]);
  return (
    <div className={cn(PLUG_ROOT_CLASS, "flex flex-col gap-3 text-sm")}>
      <p>{t("builder_help")}</p>
      <Label className="w-fit">
        <Checkbox
          aria-labelledby={labelId}
          checked={!!question.required}
          onCheckedChange={(checked) =>
            onChange({ required: checked, is_component: true })
          }
        />
        <span id={labelId}>{t("require_entry")}</span>
      </Label>
    </div>
  );
}

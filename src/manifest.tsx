import { lazy } from "react";
import en from "../public/locale/en.json";
import { IO_SCHEMA } from "./lib/group";
import { validateIO } from "./lib/validate";
import type { PluginManifest } from "./types/host";
const manifest: PluginManifest = {
  plugin: "care_io_balance_fe",
  encounterTabs: {
    io_balance: lazy(() => import("./components/IOBalanceTab")),
  },
  registeredQuestionGroups: [
    {
      type: "care_io_balance_fe.io_balance",
      label: en.title,
      subjects: ["encounter"],
      repeats: true,
      schema: IO_SCHEMA,
      validate: validateIO,
      builder: lazy(() => import("./components/IOBuilder")),
      component: lazy(() => import("./components/IOBalanceInput")),
    },
  ],
};
export default manifest;

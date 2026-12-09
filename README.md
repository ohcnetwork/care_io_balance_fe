# CARE I/O Balance

Keep the intake and output chart in CARE instead of on paper. CARE I/O Balance gives nurses a quick way to record every drink, feed, infusion and output during a shift. The patient's fluid balance for the day is always one tab away: daily totals, hourly bars and shift summaries.

![Recording intake and output entries in a CARE form, with running totals](https://raw.githubusercontent.com/ohcnetwork/care_io_balance_fe/care-3.1/docs/screenshots/charting.png)

## Record intake and output

- **One row per entry**, in separate **Intake** and **Output** tables. Choose the source, describe it (for example "Normal saline 0.9%" or "Foley catheter") and enter the volume in mL. A fresh row is always ready for the next entry.
- **Intake sources:** oral, enteral tube, and IV fluid or blood product, each either measured or estimated.
- **Output sources:** urine, wound drain and measured blood loss.
- **Running totals** for intake, output and balance update as you type, so you can check the numbers before saving.
- **More detail when you need it.** Open a row to add the time of measurement, when collection started, or a note. If a volume could not be measured, record why: unknown, not measured, or measurement failed.
- **Zero is a valid entry.** For example, record "no urine output" as 0 mL instead of leaving the row blank.

## See the balance at a glance

The encounter gets an **I/O Balance** tab that adds up every saved entry for the patient. It shows:

- **Total intake, total output and net balance** for the chosen day. The chart day runs from 08:00 to 08:00, and opens on the latest day with entries.
- **An hourly chart** of intake and output across the day.
- **Totals by shift**, for morning (08:00–14:00), evening (14:00–20:00) and night (20:00–08:00), including urine output.
- **Totals by source**, such as IV fluids, oral intake and urine.
- **An entry log** you can filter to intake or output.
- **The balance for the whole encounter**, shown alongside the daily figures.

![The I/O Balance tab with daily totals, the hourly chart and shift and source summaries](https://raw.githubusercontent.com/ohcnetwork/care_io_balance_fe/care-3.1/docs/screenshots/encounter-tab.png)

## Good to know

- The tab groups entries by the time they were **saved** in CARE, not by the measurement time entered in the form. Save entries during the shift they belong to.
- Volumes are shown in mL. The plugin does not calculate weight-based rates (such as mL/kg/h) and does not raise alerts.
- Entries recorded as "volume unknown", "not measured" or "measurement failed" do not count towards the totals.
- If a saved form is later corrected, the totals may not reflect the correction automatically. Review the entry log when corrections were made.

## Getting started

CARE I/O Balance needs CARE 3.1 or later.

1. A CARE administrator installs **CARE I/O Balance** from the Apps page. The **I/O Balance** tab then appears in every encounter.
2. Whoever builds your forms opens an encounter questionnaire in the questionnaire editor and adds a question of type **Group → Intake / output balance**. They can also require at least one entry.
3. Nurses fill the form from the patient's encounter as usual, as often as needed during the shift.

Each entry is saved as a standard CARE observation, so no extra server setup is needed.

---

For developers: [DEVELOPMENT.md](https://github.com/ohcnetwork/care_io_balance_fe/blob/care-3.1/DEVELOPMENT.md) covers setup, building, styling and known limits, and [SCHEMA.md](https://github.com/ohcnetwork/care_io_balance_fe/blob/care-3.1/SCHEMA.md) describes the saved data. Licensed under MIT.

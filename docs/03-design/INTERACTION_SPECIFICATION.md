# Interaction Specification — JAS Funnel

## 1. Purpose

Specify interactive behaviors, live updates, keyboard accessibility, and client/server state transitions (`JF-CALC-003`, `JF-CALC-005`, `JF-REQ-003`).

Related: [CALCULATION_ENGINE.md](../02-architecture/CALCULATION_ENGINE.md) | [COMPONENT_SPECIFICATION.md](COMPONENT_SPECIFICATION.md)

## 2. Calculator Interactions

- **Live Recalculation:** Every input or slider change updates results synchronously (`<16ms`) with zero network calls.
- **Mode Toggle:** Switching between _Total Target_ and _Incremental Gap_ preserves all inputs and immediately updates funnel outputs and charts.
- **Conversion Sliders:** Keyboard-accessible (`ArrowLeft`/`ArrowRight`, `Home`/`End`), `0.1%` or `1%` step precision, paired with numeric input boxes for exact entry.
- **Scenario Comparison:** Adjusting scenario sliders shows baseline vs. simulated delta badges (e.g., `-500 prospects needed`) without mutating baseline assumptions unless explicitly applied or reset.
- **Device-Only Persistence (`JF-CALC-006`):** Opt-in/explicit "Save on this device" & "Clear stored data" controls using `localStorage` key `jas_funnel_state_v1`.
- **Report Export (`JF-CALC-005`):**
  - _Copy Sales Plan:_ Copies clean Markdown/plain-text summary including assumptions and planning-estimate disclaimer; shows transient "Copied!" feedback.
  - _Print / Save as PDF:_ Triggers `window.print()` with `@media print` hiding interactive navigation/buttons and rendering full assumptions + funnel table.

## 3. Form & Submission Interactions

- **Explicit Opt-Ins:** All optional checkboxes (Diagnostic Attachment, Community, Contributor, Service Provider, Marketing) default to **unchecked**.
- **Diagnostic Preview:** Checking "Attach calculator diagnostic summary" reveals a read-only preview of the exact JSON/summary before submission.
- **Loading & Failure States:** Submit button disables with loading indicator during `POST`; on `400`, `409`, `429`, or `500`, display clear inline error and preserve user input—**never** navigate to `/thank-you`.

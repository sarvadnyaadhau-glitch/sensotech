# Pest forecasting research (not production)
Goal: validated 8–10-day crop-specific risk forecasts in Vidarbha. This module is isolated from routes, farm AI prompts, UI and notifications; no live farmer advice or numerical pest risk is produced.

## Candidate models
- Pink bollworm: ICAR CPBFS trained model, input definition and access/permission pending.
- Girdle beetle: Patel et al. (2021), source coefficients use standardized variables, so original training normalization and target conversion are essential; do not substitute arbitrary norms.
- Rhizoctonia aerial blight: Yadav et al., LR-5538, Model C uses minimum temperature and rainy-day counts; exact coefficients and preprocessing, independent location/year and fixed lead-time tests required. Preceding 15 days of weather is not proof of a 15-day operational warning.
- Tobacco caterpillar: Chattopadhyay et al. (2019), DOI 10.54386/jam.v21i1.208, supplementary experimental soybean screen uses reported weather pattern from Niphad. Rolling weeks, rain >0 and the calendar gate are explicitly unvalidated adaptations. Pattern match is not pest risk or a field diagnosis. A non-match does not prove safety.

## Inputs and replay
Pass daily India-local calendar dates, source-defined morning relative humidity (not daily maximum), temperature extrema and rainfall in units documented in the types. Observed rows must be available after that day ends and before the decision; forecast rows must come from one same-day forecast run actually published before the decision. Preserve exact source/run provenance when building the upstream adapter; this pure function only checks caller-supplied metadata. A 14-day consecutive window ending on each target date is required, with the earlier week used for rainfall. No silent filling, no observed future weather. This is a temporal screening adaptation, not a proof of 8–10 day skill.

## Next validation gate
Acquire authorized CROPSAP/PDKV historical scouting and trap data, including surveyed negatives, location, crop stage, cultivar and observation/report times. Obtain archived forecast runs (not reanalysis for future days) and observed weather. Check data-usage rights; Open-Meteo hosted free API is for non-commercial use. Match records without exposing private farm data. Pre-register event definitions, spatial/season splits, lead-specific precision/recall, false alarms, missed events and calibration vs simple baselines; evaluate on independent seasons and then a prospective pilot. Keep production alerts disabled until the gate passes.

Tests are synthetic fixtures checking mechanics, not agronomic performance.

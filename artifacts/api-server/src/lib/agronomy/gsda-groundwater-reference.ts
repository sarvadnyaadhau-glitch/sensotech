/**
 * GSDA Maharashtra groundwater source registry.
 *
 * This is provenance metadata only. The NWDP manual monthly dataset is
 * catalogued as 1970-2025, but its CSV rows have not been ingested or parsed.
 * A separate telemetry catalogue has a data-producer attribution mismatch
 * (the page is titled Maharashtra, while its producer field says Madhya Pradesh
 * GW), so it must not be used as Maharashtra live telemetry until corrected.
 *
 * Never treat station-level groundwater observations as a farm borewell
 * measurement, soil moisture, irrigation requirement, or pump instruction.
 */

export const GSDA_GROUNDWATER_SOURCES = {
  agency: "Groundwater Surveys and Development Agency (GSDA), Government of Maharashtra",
  manualMonthlyDataset: {
    title: "Ground Water Level Manual Monthly Maharashtra (1970-2025)",
    period: "1970-2025",
    catalogueLastUpdated: "2026-08-24",
    catalogueLicenseLabel: "Other (Open)",
    datasetUrl:
      "https://nwdp.nwic.gov.in/en/dataset/ground-water-level-manual-monthly-maharashtra-ground-water-department",
    resourceUrl:
      "https://nwdp.nwic.gov.in/dataset/aab57261-b0d1-487b-8f9f-7ae2fb16637a/resource/bb185a88-c7c3-483f-b06e-784ce5322ff8/download/ground_water_level_manual_quarterly_maharashtra_1970_2025.csv",
    ingestionStatus: "metadata-verified-csv-not-ingested",
  },
  rechargePriorityMapsUrl:
    "https://gsda.maharashtra.gov.in/en-ground-water-recharge-priority-map/",
  agencyHomeUrl: "https://gsda.maharashtra.gov.in/",
  nationalHydrologyProjectUrl:
    "https://gsda.maharashtra.gov.in/en-national-hydrology-project-2/",
  telemetry: {
    status: "excluded-pending-source-attribution",
    notice:
      "A separate NWDP telemetry catalogue entry is titled as Maharashtra groundwater data but its Data Producer Agency field says Madhya Pradesh GW. It is excluded from Maharashtra live use until the source attribution is corrected and independently verified.",
  },
} as const;

export function buildGsdaGroundwaterReference() {
  return {
    registered: true,
    ingested: false,
    liveTelemetryValidated: false,
    agency: GSDA_GROUNDWATER_SOURCES.agency,
    manualMonthlyDataset: { ...GSDA_GROUNDWATER_SOURCES.manualMonthlyDataset },
    rechargePriorityMapsUrl: GSDA_GROUNDWATER_SOURCES.rechargePriorityMapsUrl,
    agencyHomeUrl: GSDA_GROUNDWATER_SOURCES.agencyHomeUrl,
    nationalHydrologyProjectUrl: GSDA_GROUNDWATER_SOURCES.nationalHydrologyProjectUrl,
    telemetry: { ...GSDA_GROUNDWATER_SOURCES.telemetry },
    notice:
      "GSDA groundwater source registry only. Historical manual readings are monitoring-station records dated 1970-2025, not this farm's borewell or soil-moisture readings. The catalogue title says monthly while the linked CSV filename says quarterly; the CSV schema and rows have not been inspected or ingested. Telemetry is excluded until producer attribution is verified. Never derive irrigation quantities, timing, pump actions, groundwater status for this farm, or soil NPK/pH/EC from this registry.",
  };
}

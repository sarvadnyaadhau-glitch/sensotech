/**
 * ICAR-NBSS&LUP BHOOMI Geoportal soil thematic-layer registry.
 *
 * This module intentionally registers the published catalogue only. The
 * integration does not retrieve pixel/feature values, identify a farm's
 * location against map cells, or expose the maps as farm laboratory results.
 * The portal's direct machine-readable service endpoints and layer-specific
 * spatial coverage/resolution were not verified for this integration.
 *
 * BHOOMI map layers are regional research/context products. They must never
 * replace a current Soil Health Card, a laboratory soil test, or a calibrated
 * field measurement, and must not be used to calculate input doses.
 */

export const ICAR_NBSSLUP_BHOOMI_URL = "https://bhoomigeoportal-nbsslup.in/";
export const ICAR_NBSSLUP_BHOOMI_SERVICES_URL =
  "https://www.bhoomigeoportal-nbsslup.in/BHOOMI_Geoportal/Menu/about_bhoomi_services.html";
export const ICAR_NBSSLUP_RSA_URL =
  "https://icar-nbsslup.org.in/remote-sensing-application-rsa/";

export const BHOOMI_SOIL_RESOURCE_SCALES = [
  { scale: "1:1M", catalogueCoverage: "Portal-listed scale; geographic coverage is not enumerated in the catalogue" },
  { scale: "1:250K", catalogueCoverage: "Portal-listed scale; geographic coverage is not enumerated in the catalogue" },
  { scale: "1:50K", catalogueCoverage: "50 districts listed by the portal; state coverage is not enumerated in the catalogue" },
  { scale: "1:10K", catalogueCoverage: "146 blocks listed by the portal; state coverage is not enumerated in the catalogue" },
] as const;

export const BHOOMI_SOIL_FERTILITY_LAYERS_2025 = [
  { id: "soil-ph-2025", label: "Soil pH", portalLabel: "Soil pH - 2025", year: 2025 },
  { id: "soil-organic-carbon-2025", label: "Soil Organic Carbon", portalLabel: "Soil Organic Carbon - 2025", year: 2025 },
  { id: "soil-sulphur-2025", label: "Available Sulphur", portalLabel: "Soil Sulphar - 2025", year: 2025 },
  { id: "soil-zinc-2025", label: "Available Zinc", portalLabel: "Available Zinc (Zn) - 2025", year: 2025 },
  { id: "soil-iron-2025", label: "Available Iron", portalLabel: "Available Iron (Fe) - 2025", year: 2025 },
  { id: "soil-copper-2025", label: "Available Copper", portalLabel: "Available Copper (Cu) - 2025", year: 2025 },
  { id: "soil-manganese-2025", label: "Available Manganese", portalLabel: "Available Manganese (Mn) - 2025", year: 2025 },
  { id: "soil-boron-2025", label: "Available Boron", portalLabel: "Available Boron (B) - 2025", year: 2025 },
] as const;

export function buildIcarBhoomiSoilReference() {
  return {
    registered: true,
    dataIngested: false,
    directApiVerified: false,
    farmSpecificValuesAvailable: false,
    recommendationReady: false,
    agency: "ICAR-National Bureau of Soil Survey & Land Use Planning (ICAR-NBSS&LUP), Nagpur",
    portalUrl: ICAR_NBSSLUP_BHOOMI_URL,
    servicesCatalogueUrl: ICAR_NBSSLUP_BHOOMI_SERVICES_URL,
    researchMethodologyUrl: ICAR_NBSSLUP_RSA_URL,
    soilResourceScales: BHOOMI_SOIL_RESOURCE_SCALES.map((item) => ({ ...item })),
    fertilityLayers: BHOOMI_SOIL_FERTILITY_LAYERS_2025.map((item) => ({ ...item })),
    catalogueGaps: {
      noListed2025NpkLayer: true,
      noListed2025EcLayer: true,
      layerSpecificMaharashtraCoverageUnverified: true,
      directFeatureOrRasterDownloadEndpointUnverified: true,
    },
    notice:
      "BHOOMI is an ICAR-NBSS&LUP thematic soil-map catalogue. The 2025 catalogue lists soil pH, organic carbon, sulphur, zinc, iron, copper, manganese and boron layers, but this SENSOTECH integration has not ingested map values or verified a direct data API, layer-specific Maharashtra coverage, or pixel resolution. These are mapped regional references, not this farm's laboratory soil test or sensor readings. Do not infer NPK or EC, diagnose a farm deficiency, select a crop, or calculate fertilizer/amendment/irrigation doses from this registry. Use the farmer's current Soil Health Card/lab report and calibrated field measurements for farm-specific decisions.",
  };
}

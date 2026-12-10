export type Checklist = {
  id: string;
  date: string | null;
  time: string | null;
  place: string | null;
  protocol: string;
  complete: boolean;
  duration: number | null;
  distance: number | null;
  areaHectares?: number;
  observers?: number;
  note?: string;
  observations: Observation[];
};

export type Observation = {
  species: string | null;
  sourceTaxon: string;
  taxonomicOrder?: string;
  note?: string;
  breedingCode?: string;
  count: number | null;
  media: string[];
};

export type Species = { key: string; name: string; scientificName: string };
export type Place = {
  key: string;
  name: string;
  region: string;
  county: string;
  latitude: number | null;
  longitude: number | null;
};
export type DatasetManifest = {
  version: 1 | 2 | 3;
  taxonomy: string;
  hash: string;
  sourceRows: number;
};
export type ImportReport = {
  duplicates: number;
  conflictingCounts: number;
  excluded: number;
  unresolved: number;
  undatedLists: number;
};
export type Dataset = {
  manifest: DatasetManifest;
  report: ImportReport;
  lists: Checklist[];
  species: Species[];
  places: Place[];
};
export type MediaAsset = {
  id: string;
  format: "photo" | "audio" | "video";
  checklist: string | null;
  species: string | null;
  date: string | null;
};
export type RecordingMetadata = {
  id: string;
  seconds: number;
  channels: number;
  sampleRate: number;
  year: number | null;
  yearSource: "metadata" | "assigned" | null;
};
export type ListSighting = {
  scientificName: string;
  name: string;
  date: string | null;
  region: string;
};
export type SightingsList = {
  kind: "sightings-list";
  sightings: ListSighting[];
  excluded: number;
};
export type CommunityImport =
  | SightingsList
  | { kind: "journal"; data: Dataset }
  | { kind: "media"; assets: MediaAsset[] }
  | { kind: "recording"; recording: RecordingMetadata };

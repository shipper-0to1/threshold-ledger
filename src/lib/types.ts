export type ThresholdKind =
  | "person"
  | "place"
  | "work"
  | "create"
  | "leave"
  | "speak"
  | "other";

export type Weight = 1 | 2 | 3 | 4 | 5;

export type Status = "still-open" | "closed" | "crossed" | "forgotten";

export interface Threshold {
  id: string;
  title: string;
  body: string;
  kind: ThresholdKind;
  weight: Weight;
  status: Status;
  createdAt: string; // ISO
  updatedAt: string;
  almostDate?: string; // when the near-miss happened
}

export const KIND_LABELS: Record<ThresholdKind, string> = {
  person: "Person",
  place: "Place",
  work: "Work",
  create: "Create",
  leave: "Leave",
  speak: "Speak",
  other: "Other",
};

export const STATUS_LABELS: Record<Status, string> = {
  "still-open": "Still open",
  closed: "Closed",
  crossed: "Crossed later",
  forgotten: "Fading",
};

export const WEIGHT_LABELS: Record<Weight, string> = {
  1: "Whisper",
  2: "Notice",
  3: "Pull",
  4: "Ache",
  5: "Rift",
};

import type { Draft } from "../../model/types";

export type DraftFieldsProps = {
  draft: Draft;
  onChange: (fields: Partial<Draft>) => void;
};

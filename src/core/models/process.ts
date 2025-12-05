export type UUID = string;

export enum ProcessState {
  PENDING = "PENDING",
  RUNNING = "RUNNING",
  PAUSED = "PAUSED",
  COMPLETED = "COMPLETED",
  FAILED = "FAILED",
  STOPPED = "STOPPED"
}

export interface Progress {
  total_files: number;
  processed_files: number;
  percentage: number;
}

export interface Results {
  total_words: number;
  total_lines: number;
  total_characters: number;
  most_frequent_words: string[];
  files_processed: string[];
  summary?: string;
}

export interface ProcessRecord {
  process_id: UUID;
  state: ProcessState;
  progress: Progress;
  started_at?: string;
  finished_at?: string;
  estimated_completion?: string;
  results?: Results;
  worker?: import("worker_threads").Worker | null;
  error?: string | null;
}
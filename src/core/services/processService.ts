import { Worker } from "worker_threads";
import path from "path";
import { Mutex } from "../../utils/mutex";
import { ProcessRecord, ProcessState, Results, Progress, UUID } from "../models/process";
import crypto from "crypto";
import fs from "fs";
import { ProcessRepository } from "../../infra/db/processRepository";
import { ActivityLogRepository } from "../../infra/db/logActivityRepository";

const WORKER_PATH = path.resolve(__dirname, "../../infra/workers/documentWorker.js");
const DEFAULT_BATCH_SIZE = Number(process.env.BATCH_SIZE ?? 20);
const DEFAULT_CONCURRENCY = Number(process.env.CONCURRENCY ?? 4);

export class ProcessService {
  private processes = new Map<UUID, Worker | null>();
  private mutex = new Mutex();
  private processRepository = new ProcessRepository();
  private activityLogRepository = new ActivityLogRepository();

  async startProcess(options: { folderPath: string }): Promise<ProcessRecord> {
    const folderPath = path.resolve(options.folderPath);
    const exists = await fs.promises.stat(folderPath).then(s => s.isDirectory()).catch(() => false);
    if (!exists) throw new Error("folderPath does not exist or is not a directory");

    const release = await this.mutex.lock();
    try {
      const process_id: UUID = cryptoRandomUUID();
      const batchSize = DEFAULT_BATCH_SIZE;
      const concurrency = DEFAULT_CONCURRENCY;

      // create initial process record in DB
      await this.processRepository.create(process_id);
      await this.activityLogRepository.create(process_id, "Process started", "info");

      const worker = new Worker(WORKER_PATH, {
        workerData: { process_id, folderPath, batchSize, concurrency },
      });

      // update process state to RUNNING
      await this.processRepository.update(process_id, { state: ProcessState.RUNNING});
      this.processes.set(process_id, worker);

      // Listeners for worker messages and launch
      worker.on("message", (msg: any) => this.handleWorkerMessage(process_id, msg).catch(console.error));
      worker.on("error", async (err) => this.setFailed(process_id, err.message ?? String(err)));
      worker.on("exit", async (code) => {
        if (code !== 0) {
          await this.setFailed(process_id, `Worker exited with code ${code}`);
        } else {
          const rec = await this.processRepository.get(process_id);
          if (rec && rec.state === ProcessState.RUNNING) {
            await this.setCompleted(process_id);
          }
        }
      });

      return (await this.processRepository.get(process_id))!;
    } finally {
      release();
    }
  }

  async stopProcess(process_id: UUID): Promise<ProcessRecord> {
    const release = await this.mutex.lock();
    try {
      // Get current process record to obtain worker
      const rec = await this.processRepository.get(process_id);
      if (!rec) throw new Error("Process not found");

      if (![ProcessState.RUNNING, ProcessState.PAUSED, ProcessState.PENDING].includes(rec.state)) {
        return rec;
      }
      //stop worker
      const worker = this.processes.get(process_id);
      if (worker) worker.postMessage({ cmd: "stop" });

      await this.processRepository.update(process_id, { state: ProcessState.STOPPED, finishedAt: new Date() });
      this.processes.set(process_id, null);

      return rec;
    } finally {
      release();
    }
  }

  async getStatus(process_id: string): Promise<ProcessRecord | null> {
    return await this.processRepository.get(process_id);
  }

  async listProcesses(): Promise<ProcessRecord[]> {
    return await this.processRepository.getAll();
  }

  async getResults(process_id: UUID): Promise<any | null> {
    const rec = await this.processRepository.get(process_id);
    if (!rec) throw new Error("Process not found");
    return rec.results ?? null;
  }

  async getProcess(process_id: UUID): Promise<ProcessRecord | null> {
    return (await this.processRepository.get(process_id)) ?? null;
  }

  private async handleWorkerMessage(process_id: UUID, msg: any) {
    const release = await this.mutex.lock();
    // Handle different message types from worker
    try {
      const rec = await this.processRepository.get(process_id);
      const worker = this.processes.get(process_id);
      if (!rec) return;

      switch (msg.type) {
        case "progress": {
          // Update progress in DB failed due to SQL lite limitations, same to estimatedCompletion
          //const estimatedCompletion = calculateEstimatedCompletion(msg.started_at,msg.processed_files,msg.total_files);
          const percentage = Math.round((msg.processed_files / Math.max(1, msg.total_files)) * 100);
          await this.activityLogRepository.create(process_id, `Processed ${msg.processed_files}/${msg.total_files} files: progress ${percentage}%`, "progress");
          break;
        }
        case "result": {
          // Final result received
          const results: Results = msg.results;
          const progress = {
            total_files: results.files_processed.length,
            processed_files: results.files_processed.length,
            percentage: 100,
          };
          if (worker) {
            try { worker.terminate(); } catch {}
            this.processes.set(process_id, null);
          }
          await this.processRepository.update(process_id, {
            results: results,
            progress,
            state: ProcessState.COMPLETED,
            finishedAt: new Date(),
          });
          await this.activityLogRepository.create(process_id, `Processed finished`, "info");
          break;
        }
        case "stopped": {
          await this.processRepository.update(process_id, { state: ProcessState.STOPPED, finishedAt: new Date() });
          if (worker) {
            try { worker.terminate(); } catch {}
            this.processes.set(process_id, null);
          }
          break;
        }
        case "failed": {
          // Worker reported failure
          await this.activityLogRepository.create(process_id, "Worker failed", "error");
          await this.setFailed(process_id, msg.error ?? "Worker failed");
          break;
        }
        case "log": {
          // General log message
          await this.activityLogRepository.create(process_id, `[worker:${process_id}]: ${msg.message}`, "info");
          break;
        }
      }
    } finally {
      release();
    }
  }

  private async setFailed(process_id: UUID, errMsg: string) {
    // Set process as FAILED
    const release = await this.mutex.lock();
    try {
      const worker = this.processes.get(process_id);
      if (worker) {
        try { worker.terminate(); } catch {}
        this.processes.set(process_id, null);
      }
      await this.activityLogRepository.create(process_id, "Worker failed", "error");
      await this.processRepository.update(process_id, {
        state: ProcessState.FAILED,
        error: errMsg,
        finishedAt: new Date(),
      });
    } finally {
      release();
    }
  }

  private async setCompleted(process_id: UUID) {
    // set process as COMPLETED
    const release = await this.mutex.lock();
    try {
      const worker = this.processes.get(process_id);
      if (worker) {
        try { worker.terminate(); } catch {}
        this.processes.set(process_id, null);
      }
      await this.activityLogRepository.create(process_id, `Processed finished`, "info");
      await this.processRepository.update(process_id, {
        state: ProcessState.COMPLETED,
        finishedAt: new Date(),
      });
    } finally {
      release();
    }
  }
}

function cryptoRandomUUID(): UUID {
  return crypto.randomUUID() as UUID;
}

function calculateEstimatedCompletion( startedAt: string | Date, processedFiles: number, totalFiles: number): Date | null {
  if (processedFiles === 0 || totalFiles === 0) return null;

  const startTime = typeof startedAt === "string" ? new Date(startedAt) : startedAt;
  const now = new Date();

  const elapsedMs = now.getTime() - startTime.getTime();
  const timePerFile = elapsedMs / processedFiles;

  const remainingFiles = totalFiles - processedFiles;
  return new Date(now.getTime() + remainingFiles * timePerFile);
}

export const processService = new ProcessService();
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.processService = exports.ProcessService = void 0;
const worker_threads_1 = require("worker_threads");
const path_1 = __importDefault(require("path"));
const mutex_1 = require("../../utils/mutex");
const process_1 = require("../models/process");
const crypto_1 = __importDefault(require("crypto"));
const fs_1 = __importDefault(require("fs"));
const processRepository_1 = require("../../infra/db/processRepository");
const logActivityRepository_1 = require("../../infra/db/logActivityRepository");
const WORKER_PATH = path_1.default.resolve(__dirname, "../../infra/workers/documentWorker.js");
const DEFAULT_BATCH_SIZE = Number(process.env.BATCH_SIZE ?? 20);
const DEFAULT_CONCURRENCY = Number(process.env.CONCURRENCY ?? 4);
class ProcessService {
    constructor() {
        this.processes = new Map();
        this.mutex = new mutex_1.Mutex();
        this.processRepository = new processRepository_1.ProcessRepository();
        this.activityLogRepository = new logActivityRepository_1.ActivityLogRepository();
    }
    async startProcess(options) {
        const folderPath = path_1.default.resolve(options.folderPath);
        const exists = await fs_1.default.promises.stat(folderPath).then(s => s.isDirectory()).catch(() => false);
        if (!exists)
            throw new Error("folderPath does not exist or is not a directory");
        const release = await this.mutex.lock();
        try {
            const process_id = cryptoRandomUUID();
            const batchSize = DEFAULT_BATCH_SIZE;
            const concurrency = DEFAULT_CONCURRENCY;
            // create initial process record in DB
            await this.processRepository.create(process_id);
            await this.activityLogRepository.create(process_id, "Process started", "info");
            const worker = new worker_threads_1.Worker(WORKER_PATH, {
                workerData: { process_id, folderPath, batchSize, concurrency },
            });
            // update process state to RUNNING
            await this.processRepository.update(process_id, { state: process_1.ProcessState.RUNNING });
            this.processes.set(process_id, worker);
            // Listeners for worker messages and launch
            worker.on("message", (msg) => this.handleWorkerMessage(process_id, msg).catch(console.error));
            worker.on("error", async (err) => this.setFailed(process_id, err.message ?? String(err)));
            worker.on("exit", async (code) => {
                if (code !== 0) {
                    await this.setFailed(process_id, `Worker exited with code ${code}`);
                }
                else {
                    const rec = await this.processRepository.get(process_id);
                    if (rec && rec.state === process_1.ProcessState.RUNNING) {
                        await this.setCompleted(process_id);
                    }
                }
            });
            return (await this.processRepository.get(process_id));
        }
        finally {
            release();
        }
    }
    async stopProcess(process_id) {
        const release = await this.mutex.lock();
        try {
            // Get current process record to obtain worker
            const rec = await this.processRepository.get(process_id);
            if (!rec)
                throw new Error("Process not found");
            if (![process_1.ProcessState.RUNNING, process_1.ProcessState.PAUSED, process_1.ProcessState.PENDING].includes(rec.state)) {
                return rec;
            }
            //stop worker
            const worker = this.processes.get(process_id);
            if (worker)
                worker.postMessage({ cmd: "stop" });
            await this.processRepository.update(process_id, { state: process_1.ProcessState.STOPPED, finishedAt: new Date() });
            this.processes.set(process_id, null);
            return rec;
        }
        finally {
            release();
        }
    }
    async getStatus(process_id) {
        return await this.processRepository.get(process_id);
    }
    async listProcesses() {
        return await this.processRepository.getAll();
    }
    async getResults(process_id) {
        const rec = await this.processRepository.get(process_id);
        if (!rec)
            throw new Error("Process not found");
        return rec.results ?? null;
    }
    async getProcess(process_id) {
        return (await this.processRepository.get(process_id)) ?? null;
    }
    async handleWorkerMessage(process_id, msg) {
        const release = await this.mutex.lock();
        // Handle different message types from worker
        try {
            const rec = await this.processRepository.get(process_id);
            const worker = this.processes.get(process_id);
            if (!rec)
                return;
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
                    const results = msg.results;
                    const progress = {
                        total_files: results.files_processed.length,
                        processed_files: results.files_processed.length,
                        percentage: 100,
                    };
                    if (worker) {
                        try {
                            worker.terminate();
                        }
                        catch { }
                        this.processes.set(process_id, null);
                    }
                    await this.processRepository.update(process_id, {
                        results: results,
                        progress,
                        state: process_1.ProcessState.COMPLETED,
                        finishedAt: new Date(),
                    });
                    await this.activityLogRepository.create(process_id, `Processed finished`, "info");
                    break;
                }
                case "stopped": {
                    await this.processRepository.update(process_id, { state: process_1.ProcessState.STOPPED, finishedAt: new Date() });
                    if (worker) {
                        try {
                            worker.terminate();
                        }
                        catch { }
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
        }
        finally {
            release();
        }
    }
    async setFailed(process_id, errMsg) {
        // Set process as FAILED
        const release = await this.mutex.lock();
        try {
            const worker = this.processes.get(process_id);
            if (worker) {
                try {
                    worker.terminate();
                }
                catch { }
                this.processes.set(process_id, null);
            }
            await this.activityLogRepository.create(process_id, "Worker failed", "error");
            await this.processRepository.update(process_id, {
                state: process_1.ProcessState.FAILED,
                error: errMsg,
                finishedAt: new Date(),
            });
        }
        finally {
            release();
        }
    }
    async setCompleted(process_id) {
        // set process as COMPLETED
        const release = await this.mutex.lock();
        try {
            const worker = this.processes.get(process_id);
            if (worker) {
                try {
                    worker.terminate();
                }
                catch { }
                this.processes.set(process_id, null);
            }
            await this.activityLogRepository.create(process_id, `Processed finished`, "info");
            await this.processRepository.update(process_id, {
                state: process_1.ProcessState.COMPLETED,
                finishedAt: new Date(),
            });
        }
        finally {
            release();
        }
    }
}
exports.ProcessService = ProcessService;
function cryptoRandomUUID() {
    return crypto_1.default.randomUUID();
}
function calculateEstimatedCompletion(startedAt, processedFiles, totalFiles) {
    if (processedFiles === 0 || totalFiles === 0)
        return null;
    const startTime = typeof startedAt === "string" ? new Date(startedAt) : startedAt;
    const now = new Date();
    const elapsedMs = now.getTime() - startTime.getTime();
    const timePerFile = elapsedMs / processedFiles;
    const remainingFiles = totalFiles - processedFiles;
    return new Date(now.getTime() + remainingFiles * timePerFile);
}
exports.processService = new ProcessService();
//# sourceMappingURL=processService.js.map
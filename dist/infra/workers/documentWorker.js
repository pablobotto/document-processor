"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const worker_threads_1 = require("worker_threads");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
if (!worker_threads_1.parentPort)
    throw new Error("documentWorker must be run as a Worker");
let STOP = { stopped: false };
let txtFilesLengthCache = 0;
async function listTxtFiles(folder) {
    // Cache the length to avoid repeated reads
    const names = await fs_1.default.promises.readdir(folder);
    const txt = names.filter(n => n.toLowerCase().endsWith(".txt"));
    txtFilesLengthCache = txt.length;
    return txt;
}
async function runWithConcurrency(tasks, concurrency) {
    // Simple concurrency runner
    const running = [];
    while (tasks.length > 0) {
        while (running.length < concurrency && tasks.length > 0) {
            const task = tasks.shift();
            const p = task().finally(() => {
                const idx = running.indexOf(p);
                if (idx >= 0)
                    running.splice(idx, 1);
            });
            running.push(p);
        }
        if (running.length > 0)
            await Promise.race(running);
    }
    // Wait for remaining tasks
    await Promise.all(running);
}
const data = worker_threads_1.workerData;
worker_threads_1.parentPort.on("message", msg => {
    if (msg?.cmd === "stop")
        STOP.stopped = true;
});
(async () => {
    // Main worker
    try {
        const txtFiles = await listTxtFiles(data.folderPath);
        const total = txtFiles.length;
        const wordFreq = new Map();
        const filesProcessed = [];
        const candidateSummaryLines = [];
        let processed = 0;
        let totalWords = 0;
        let totalLines = 0;
        let totalChars = 0;
        // Process files in batches
        for (let i = 0; i < txtFiles.length; i += data.batchSize) {
            if (STOP.stopped) {
                worker_threads_1.parentPort.postMessage({ type: "stopped" });
                return process.exit(0);
            }
            const batch = txtFiles.slice(i, i + data.batchSize);
            const tasks = batch.map(f => {
                const fullPath = path_1.default.join(data.folderPath, f);
                return () => processFile(fullPath);
            });
            await runWithConcurrency(tasks, data.concurrency);
            // Send progress update after each batch
            worker_threads_1.parentPort.postMessage({
                type: "progress",
                total_files: total,
                processed_files: processed
            });
        }
        // Compute most frequent words
        const sortedWords = [...wordFreq.entries()].sort((a, b) => b[1] - a[1]);
        const mostFrequentWords = sortedWords.slice(0, 20).map(([w]) => w);
        const summary = candidateSummaryLines
            .filter(Boolean)
            .sort((a, b) => b.length - a.length)
            .slice(0, 3)
            .join("\n");
        // Send final result
        worker_threads_1.parentPort.postMessage({
            type: "result",
            results: {
                total_words: totalWords,
                total_lines: totalLines,
                total_characters: totalChars,
                most_frequent_words: mostFrequentWords.slice(0, 10),
                files_processed: filesProcessed,
                summary
            }
        });
        process.exit(0);
        // Helper to process a single file
        async function processFile(fullPath) {
            if (STOP.stopped)
                return;
            try {
                // Read file
                const text = await fs_1.default.promises.readFile(fullPath, "utf8");
                const lines = text.split(/\r?\n/);
                totalLines += lines.length;
                totalChars += text.length;
                // Collect candidate summary lines
                for (const ln of lines)
                    if (ln && ln.trim().length > 20)
                        candidateSummaryLines.push(ln.trim());
                const words = text
                    .replace(/[^\w\s']/g, " ")
                    .split(/\s+/)
                    .map(w => w.trim().toLowerCase())
                    .filter(w => w.length > 3); //avoid prepositions
                // Update word frequencies
                totalWords += words.length;
                for (const w of words)
                    wordFreq.set(w, (wordFreq.get(w) ?? 0) + 1);
                // Mark file as processed
                filesProcessed.push(path_1.default.basename(fullPath));
                processed++;
                // Send progress update
                worker_threads_1.parentPort.postMessage({
                    type: "progress",
                    total_files: total,
                    processed_files: processed
                });
            }
            catch (e) {
                worker_threads_1.parentPort.postMessage({
                    type: "log",
                    message: `error reading ${fullPath}: ${String(e)}`
                });
            }
        }
    }
    catch (err) {
        worker_threads_1.parentPort.postMessage({
            type: "failed",
            error: err.message ?? String(err)
        });
        worker_threads_1.parentPort.close();
    }
})();
//# sourceMappingURL=documentWorker.js.map
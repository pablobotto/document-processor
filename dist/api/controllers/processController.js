"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.startProcessHandler = startProcessHandler;
exports.stopProcessHandler = stopProcessHandler;
exports.statusHandler = statusHandler;
exports.listHandler = listHandler;
exports.resultsHandler = resultsHandler;
const processService_1 = require("../../core/services/processService");
const fs_1 = require("fs");
async function startProcessHandler(request, reply) {
    try {
        const body = request.body ?? {};
        const folderPath = body.folderPath;
        if (!folderPath || typeof folderPath !== "string") {
            return reply.status(400).send({ error: "folderPath (string) is required in body" });
        }
        try {
            const stat = await fs_1.promises.stat(folderPath);
            if (!stat.isDirectory()) {
                return reply.status(400).send({ error: "folderPath must be a directory" });
            }
        }
        catch {
            return reply.status(400).send({ error: "folderPath does not exist or is not accessible" });
        }
        const rec = await processService_1.processService.startProcess({ folderPath });
        const safe = { ...rec, worker: undefined };
        return reply.status(201).send(safe);
    }
    catch (err) {
        return reply.status(500).send({ error: err.message ?? String(err) });
    }
}
async function stopProcessHandler(request, reply) {
    try {
        const { process_id } = request.params;
        if (!process_id) {
            return reply.status(400).send({ error: "process_id is required in params" });
        }
        const rec = await processService_1.processService.getProcess(process_id);
        if (!rec) {
            return reply.status(404).send({ error: "process not found" });
        }
        // Allow only RUNNING or PAUSED
        if (rec.state !== "RUNNING" && rec.state !== "PAUSED") {
            return reply.status(400).send({
                error: `Cannot stop process in state '${rec.state}'. Only RUNNING or PAUSED processes can be stopped.`
            });
        }
        const stopped = await processService_1.processService.stopProcess(process_id);
        return reply.send({
            process_id: stopped.process_id,
            state: stopped.state,
            finished_at: stopped.finished_at ?? null
        });
    }
    catch (err) {
        return reply.status(500).send({ error: err.message ?? String(err) });
    }
}
async function statusHandler(request, reply) {
    try {
        const { process_id } = request.params;
        if (!process_id)
            return reply.status(400).send({ error: "process_id required" });
        const rec = await processService_1.processService.getStatus(process_id);
        if (!rec)
            return reply.status(404).send({ error: "process not found" });
        const safe = { ...rec, worker: undefined };
        return reply.send(safe);
    }
    catch (err) {
        return reply.status(500).send({ error: err.message ?? String(err) });
    }
}
async function listHandler(_request, reply) {
    try {
        const list = await processService_1.processService.listProcesses();
        return reply.send(list);
    }
    catch (err) {
        return reply.status(500).send({ error: err.message ?? String(err) });
    }
}
async function resultsHandler(request, reply) {
    try {
        const { process_id } = request.params;
        if (!process_id)
            return reply.status(400).send({ error: "process_id required" });
        const results = await processService_1.processService.getResults(process_id);
        if (!results)
            return reply.status(404).send({ error: "results not available yet" });
        return reply.send(results);
    }
    catch (err) {
        return reply.status(500).send({ error: err.message ?? String(err) });
    }
}
//# sourceMappingURL=processController.js.map
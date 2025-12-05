import { FastifyReply, FastifyRequest } from "fastify";
import { processService } from "../../core/services/processService";
import { promises as fs } from "fs";

export async function startProcessHandler(request: FastifyRequest, reply: FastifyReply) {
  try {
    const body = request.body as any ?? {};
    const folderPath = body.folderPath;

    if (!folderPath || typeof folderPath !== "string") {
      return reply.status(400).send({ error: "folderPath (string) is required in body" });
    }

    try {
      const stat = await fs.stat(folderPath);
      if (!stat.isDirectory()) {
        return reply.status(400).send({ error: "folderPath must be a directory" });
      }
    } catch {
      return reply.status(400).send({ error: "folderPath does not exist or is not accessible" });
    }

    const rec = await processService.startProcess({ folderPath});
    const safe = { ...rec, worker: undefined };
    return reply.status(201).send(safe);

  } catch (err: any) {
    return reply.status(500).send({ error: err.message ?? String(err) });
  }
}

export async function stopProcessHandler(request: FastifyRequest, reply: FastifyReply) {
  try {
    const { process_id } = request.params as any;
    if (!process_id) {
      return reply.status(400).send({ error: "process_id is required in params" });
    }

    const rec = await processService.getProcess(process_id);

    if (!rec) {
      return reply.status(404).send({ error: "process not found" });
    }

    // Allow only RUNNING or PAUSED
    if (rec.state !== "RUNNING" && rec.state !== "PAUSED") {
      return reply.status(400).send({
        error: `Cannot stop process in state '${rec.state}'. Only RUNNING or PAUSED processes can be stopped.`
      });
    }

    const stopped = await processService.stopProcess(process_id);

    return reply.send({
      process_id: stopped.process_id,
      state: stopped.state,
      finished_at: stopped.finished_at ?? null
    });

  } catch (err: any) {
    return reply.status(500).send({ error: err.message ?? String(err) });
  }
}

export async function statusHandler(request: FastifyRequest, reply: FastifyReply) {
  try {
    const { process_id } = request.params as any;
    if (!process_id) return reply.status(400).send({ error: "process_id required" });
    const rec = await processService.getStatus(process_id);
    if (!rec) return reply.status(404).send({ error: "process not found" });
    const safe = { ...rec, worker: undefined };
    return reply.send(safe);
  } catch (err: any) {
    return reply.status(500).send({ error: err.message ?? String(err) });
  }
}

export async function listHandler(_request: FastifyRequest, reply: FastifyReply) {
  try {
    const list = await processService.listProcesses();
    return reply.send(list);
  } catch (err: any) {
    return reply.status(500).send({ error: err.message ?? String(err) });
  }
}

export async function resultsHandler(request: FastifyRequest, reply: FastifyReply) {
  try {
    const { process_id } = request.params as any;
    if (!process_id) return reply.status(400).send({ error: "process_id required" });
    const results = await processService.getResults(process_id);
    if (!results) return reply.status(404).send({ error: "results not available yet" });
    return reply.send(results);
  } catch (err: any) {
    return reply.status(500).send({ error: err.message ?? String(err) });
  } 
}
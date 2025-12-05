import { prisma } from "../db/prisma";
import { ProcessRecord, ProcessState, Progress, Results } from "../../core/models/process";
import { Process } from "@prisma/client";

export class ProcessRepository {
    async create(id: string): Promise<void> {
        await prisma.process.create({
            data: {
                id: id,
                state: ProcessState.PENDING,
                folderPath: "",
                startedAt: new Date(),
                estimatedCompletion: undefined,
                result: undefined,
                totalFiles: 0,
                processedFiles: 0,
                percentage: 0
            }
        });
    }

    async get(processId: string): Promise<ProcessRecord | null> {
        const rec = await prisma.process.findUnique({
            where: { id: processId }
        });

        if (!rec) return null;

        return {
            process_id: rec.id,
            state: rec.state as ProcessState,
            progress: {
                total_files: rec.totalFiles,
                processed_files: rec.processedFiles,
                percentage: rec.percentage
            },
            started_at: rec.startedAt?.toISOString(),
            estimated_completion: rec.estimatedCompletion?.toISOString(),
            finished_at: rec.finishedAt?.toISOString(),
            results: rec.result ? JSON.parse(rec.result) : null,
            error: null
        };
    }

    async getAll(): Promise<ProcessRecord[]> {
        const recs: Process[] = await prisma.process.findMany();

        return recs.map((rec: Process) => ({
            process_id: rec.id,
            state: rec.state as ProcessState,
            progress: {
                total_files: rec.totalFiles,
                processed_files: rec.processedFiles,
                percentage: rec.percentage
            },
            started_at: rec.startedAt?.toISOString(),
            finished_at: rec.finishedAt?.toISOString(),
            estimated_completion: rec.estimatedCompletion?.toISOString(),
            error: null
        }));
    }

    async update(processId: string, data: Partial<{state: ProcessState; progress: Progress; results: Results; error: string; finishedAt: Date;
        estimatedCompletion: Date;}>): Promise<void> {
        const updateData: any = {};

        if (data.state !== undefined) updateData.state = data.state;
        if (data.progress !== undefined) {
            updateData.totalFiles = data.progress.total_files;
            updateData.processedFiles = data.progress.processed_files;
            updateData.percentage = data.progress.percentage;
        }
        if (data.results !== undefined) {
            updateData.result = JSON.stringify(data.results); // <-- convertir a string
        }
        if (data.error !== undefined) updateData.error = data.error;
        if (data.finishedAt !== undefined) updateData.finishedAt = data.finishedAt;
        if (data.estimatedCompletion !== undefined) updateData.estimatedCompletion = data.estimatedCompletion;

        const maxRetries = 3;
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
            await prisma.process.update({
                where: { id: processId },
                data: updateData,
            });
            return; // éxito, salimos del loop
            } catch (err: any) {
            // Verifica si es un timeout
            const isTimeout =
                err.name === "PrismaClientUnknownRequestError" &&
                err.message.includes("Timed out");
            if (!isTimeout || attempt === maxRetries) throw err;

            // Espera progresiva antes del siguiente intento
            await new Promise((r) => setTimeout(r, 100 * attempt));
            }
        }
    }
}
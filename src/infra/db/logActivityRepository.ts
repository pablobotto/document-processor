import { prisma } from "../db/prisma";

export type LogType = "info" | "progress" | "error" | "stopped" | "completed";

export class ActivityLogRepository {
  async create(processId: string, message: string, type: LogType = "info") {
    await prisma.activityLog.create({
      data: {
        processId,
        message,
        type,
      },
    });
  }
}
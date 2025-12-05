"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ActivityLogRepository = void 0;
const prisma_1 = require("../db/prisma");
class ActivityLogRepository {
    async create(processId, message, type = "info") {
        await prisma_1.prisma.activityLog.create({
            data: {
                processId,
                message,
                type,
            },
        });
    }
}
exports.ActivityLogRepository = ActivityLogRepository;
//# sourceMappingURL=logActivityRepository.js.map
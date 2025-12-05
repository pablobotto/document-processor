"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ResultRepository = void 0;
const prisma_1 = require("../db/prisma");
class ResultRepository {
    async create(processId, data) {
        data.summary = "";
        await prisma_1.prisma.result.create({
            data: { ...data, processId
            }
        });
    }
    async get(processId) {
        const rec = await prisma_1.prisma.result.findUnique({
            where: { processId },
        });
        if (!rec)
            return null;
        return {
            total_words: rec.totalWords,
            total_lines: rec.totalLines,
            total_characters: rec.totalChars,
            most_frequent_words: JSON.parse(rec.mostFrequent),
            summary: rec.summary ?? undefined,
            files_processed: JSON.parse(rec.filesProcessed),
        };
    }
}
exports.ResultRepository = ResultRepository;
//# sourceMappingURL=resultRepository.js.map
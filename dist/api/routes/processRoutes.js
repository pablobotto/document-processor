"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerProcessRoutes = registerProcessRoutes;
const processController_1 = require("../controllers/processController");
async function registerProcessRoutes(fastify) {
    const prefix = "/process";
    // --- START ---
    fastify.post(`${prefix}/start`, {
        schema: {
            tags: ["Process"],
            summary: "Start a new document processing job",
            body: {
                type: "object",
                required: ["folderPath"],
                properties: { folderPath: { type: "string" } }
            },
            response: {
                201: {
                    type: "object",
                    properties: {
                        process_id: { type: "string" },
                        state: { type: "string" },
                        progress: {
                            type: "object",
                            properties: {
                                total_files: { type: "number" },
                                processed_files: { type: "number" },
                                percentage: { type: "number" }
                            }
                        },
                        started_at: { type: "string", format: "string" },
                        finished_at: { type: ["string", "null"], format: "string" },
                        estimated_completion: { type: ["string", "null"], format: "string" },
                        error: { type: ["string", "null"] }
                    }
                },
                400: { type: "object", properties: { error: { type: "string" } } },
                500: { type: "object", properties: { error: { type: "string" } } }
            }
        }
    }, processController_1.startProcessHandler);
    // --- STOP ---
    fastify.post(`${prefix}/stop/:process_id`, {
        schema: {
            tags: ["Process"],
            summary: "Stop a running process",
            params: {
                type: "object",
                required: ["process_id"],
                properties: {
                    process_id: { type: "string" }
                }
            },
            response: {
                200: {
                    type: "object",
                    properties: {
                        process_id: { type: "string" },
                        state: { type: "string" },
                        finished_at: { type: ["string", "null"] }
                    }
                },
                400: {
                    type: "object",
                    properties: {
                        error: { type: "string" }
                    }
                },
                404: {
                    type: "object",
                    properties: {
                        error: { type: "string" }
                    }
                },
                500: {
                    type: "object",
                    properties: {
                        error: { type: "string" }
                    }
                }
            }
        }
    }, processController_1.stopProcessHandler);
    // --- STATUS ---
    fastify.get(`${prefix}/status/:process_id`, {
        schema: {
            tags: ["Process"],
            summary: "Get process status",
            params: { type: "object", required: ["process_id"], properties: { process_id: { type: "string" } } },
            response: {
                200: {
                    type: "object",
                    properties: {
                        process_id: { type: "string" },
                        state: { type: "string" },
                        progress: {
                            type: "object",
                            properties: {
                                total_files: { type: "number" },
                                processed_files: { type: "number" },
                                percentage: { type: "number" }
                            }
                        },
                        started_at: { type: "string", format: "string" },
                        finished_at: { type: ["string", "null"], format: "string" },
                        results: { type: ["object", "null"],
                            properties: {
                                total_words: { type: "number" },
                                total_lines: { type: "number" },
                                total_characters: { type: "number" },
                                most_frequent_words: { type: "array", items: { type: "string" } },
                                files_processed: { type: "array", items: { type: "string" } },
                                summary: { type: ["string", "null"] }
                            }
                        },
                        error: { type: ["string", "null"] }
                    }
                },
                404: { type: "object", properties: { error: { type: "string" } } }
            }
        }
    }, processController_1.statusHandler);
    // --- LIST ---
    fastify.get(`${prefix}/list`, {
        schema: {
            tags: ["Process"],
            summary: "List all processes",
            response: {
                200: {
                    type: "array",
                    items: {
                        type: "object",
                        properties: {
                            process_id: { type: "string" },
                            state: { type: "string" },
                            progress: {
                                type: "object",
                                properties: {
                                    total_files: { type: "number" },
                                    processed_files: { type: "number" },
                                    percentage: { type: "number" }
                                }
                            },
                            started_at: { type: "string", format: "string" },
                            finished_at: { type: ["string", "null"], format: "string" },
                            results: { type: ["object", "null"],
                                properties: {
                                    total_words: { type: "number" },
                                    total_lines: { type: "number" },
                                    total_characters: { type: "number" },
                                    most_frequent_words: { type: "array", items: { type: "string" } },
                                    files_processed: { type: "array", items: { type: "string" } },
                                    summary: { type: ["string", "null"] }
                                }
                            },
                            error: { type: ["string", "null"] }
                        }
                    }
                },
                500: { type: "object", properties: { error: { type: "string" } } }
            }
        }
    }, processController_1.listHandler);
    // --- RESULTS ---
    fastify.get(`${prefix}/results/:process_id`, {
        schema: {
            tags: ["Process"],
            summary: "Get processing results",
            params: {
                type: "object",
                required: ["process_id"],
                properties: {
                    process_id: { type: "string" }
                }
            },
            response: {
                200: {
                    type: "object",
                    properties: {
                        total_words: { type: "number" },
                        total_lines: { type: "number" },
                        total_characters: { type: "number" },
                        most_frequent_words: {
                            type: "array",
                            items: { type: "string" }
                        },
                        files_processed: {
                            type: "array",
                            items: { type: "string" }
                        },
                        summary: { type: ["string", "null"] }
                    },
                    required: [
                        "total_words",
                        "total_lines",
                        "total_characters",
                        "most_frequent_words",
                        "files_processed"
                    ]
                },
                404: {
                    type: "object",
                    properties: { error: { type: "string" } }
                },
                500: {
                    type: "object",
                    properties: { error: { type: "string" } }
                }
            }
        }
    }, processController_1.resultsHandler);
}
//# sourceMappingURL=processRoutes.js.map
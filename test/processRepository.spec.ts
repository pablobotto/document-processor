import { ProcessRepository } from "../src/infra/db/processRepository";
import { prisma } from "../src/infra/db/prisma";
import { ProcessState } from "../src/core/models/process";

// Mock Prisma
jest.mock("../src/infra/db/prisma", () => ({
  prisma: {
    process: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn()
    }
  }
}));

describe("ProcessRepository", () => {
  let repo: ProcessRepository;

  beforeEach(() => {
    repo = new ProcessRepository();
    jest.clearAllMocks();
  });

  it("should create a process record", async () => {
    (prisma.process.create as jest.Mock).mockResolvedValueOnce({});

    await repo.create("abc");

    expect(prisma.process.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ id: "abc" })
      })
    );
  });

  it("should get a process by id", async () => {
    (prisma.process.findUnique as jest.Mock).mockResolvedValueOnce({
      id: "123",
      state: "RUNNING",
      totalFiles: 10,
      processedFiles: 5,
      percentage: 50,
      startedAt: new Date(),
      finishedAt: null,
      estimatedCompletion: null,
      result: '{"some":"data"}'
    });

    const rec = await repo.get("123");
    expect(rec?.process_id).toBe("123");
    expect(rec?.results).toEqual({ some: "data" });
  });

  it("should return null if process does not exist", async () => {
    (prisma.process.findUnique as jest.Mock).mockResolvedValueOnce(null);

    const rec = await repo.get("notfound");
    expect(rec).toBeNull();
  });

  it("should get all processes", async () => {
    (prisma.process.findMany as jest.Mock).mockResolvedValueOnce([
      {
        id: "1",
        state: "RUNNING",
        totalFiles: 1,
        processedFiles: 0,
        percentage: 0,
        startedAt: new Date(),
        finishedAt: null,
        estimatedCompletion: null,
        result: null
      }
    ]);

    const recs = await repo.getAll();
    expect(recs).toHaveLength(1);
    expect(recs[0].process_id).toBe("1");
  });

  it("should update a process successfully", async () => {
    (prisma.process.update as jest.Mock).mockResolvedValueOnce({});

    await repo.update("123", { state: ProcessState.RUNNING });
    expect(prisma.process.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "123" },
        data: expect.objectContaining({ state: ProcessState.RUNNING })
      })
    );
  });
});

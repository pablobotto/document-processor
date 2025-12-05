import { ProcessService } from "../src/core/services/processService";
import { ProcessRepository } from "../src/infra/db/processRepository";
import { ActivityLogRepository } from "../src/infra/db/logActivityRepository";
import { Worker } from "worker_threads";
import { ProcessState } from "../src/core/models/process";

// Mock dependencies
jest.mock("../src/infra/db/processRepository");
jest.mock("../src/infra/db/logActivityRepository");
jest.mock("worker_threads");

describe("ProcessService", () => {
  let service: ProcessService;
  let processRepoMock: jest.Mocked<ProcessRepository>;
  let logRepoMock: jest.Mocked<ActivityLogRepository>;

  beforeEach(() => {
    processRepoMock = new ProcessRepository() as jest.Mocked<ProcessRepository>;
    logRepoMock = new ActivityLogRepository() as jest.Mocked<ActivityLogRepository>;
    service = new ProcessService();
    // Override private repos with mocks
    (service as any).processRepository = processRepoMock;
    (service as any).activityLogRepository = logRepoMock;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should start a process and set it to RUNNING", async () => {
    processRepoMock.create.mockResolvedValueOnce(undefined);
    processRepoMock.update.mockResolvedValueOnce(undefined);
    processRepoMock.get.mockResolvedValueOnce({
      process_id: "123",
      state: ProcessState.RUNNING,
      progress: { total_files: 0, processed_files: 0, percentage: 0 },
      started_at: new Date().toISOString(),
      estimated_completion: undefined,
      results: undefined,
      worker: null,
      error: null,
    });

    const result = await service.startProcess({ folderPath: "." });

    expect(result.state).toBe(ProcessState.RUNNING);
    expect(processRepoMock.create).toHaveBeenCalled();
    expect(processRepoMock.update).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ state: ProcessState.RUNNING }));
    expect(logRepoMock.create).toHaveBeenCalledWith(expect.any(String), "Process started", "info");
  });

  it("should stop a running process", async () => {
    processRepoMock.get.mockResolvedValueOnce({
      process_id: "123",
      state: ProcessState.RUNNING,
      progress: { total_files: 0, processed_files: 0, percentage: 0 },
      started_at: new Date().toISOString(),
      estimated_completion: undefined,
      results: undefined,
      worker: null,
      error: null,
    });
    processRepoMock.update.mockResolvedValueOnce(undefined);

    const rec = await service.stopProcess("123");

    expect(rec.state).toBe(ProcessState.RUNNING); // original object not mutated
    expect(processRepoMock.update).toHaveBeenCalledWith("123", expect.objectContaining({ state: ProcessState.STOPPED }));
  });

  it("should get process status", async () => {
    processRepoMock.get.mockResolvedValueOnce({
      process_id: "123",
      state: ProcessState.RUNNING,
      progress: { total_files: 0, processed_files: 0, percentage: 0 },
      started_at: new Date().toISOString(),
      estimated_completion: undefined,
      results: undefined,
      worker: null,
      error: null,
    });

    const status = await service.getStatus("123");
    expect(status?.state).toBe(ProcessState.RUNNING);
  });
});
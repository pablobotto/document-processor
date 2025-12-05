# Document Processor Service

## Overview

This project implements a **Document Processor Service** using Node.js, TypeScript, Prisma, and Worker Threads.  
It manages asynchronous processing jobs, tracks progress, stores results, and logs activity.

---

## Approach and Design Decisions

- **Fastify**: Chosen as the HTTP server framework for its performance. Fastify is highly efficient for REST APIs that manage multiple concurrent requests and provides a lightweight and developer-friendly experience.
- **Worker Threads:** Each processing job runs in its own worker thread to avoid blocking the main Node.js event loop.
- **Process Repository:** All process-related data is persisted in a SQLite database via Prisma ORM.
- **SQL Lite** Lightweight and easy to configure and with Prisma can be easily swapped for Postgres/MySQL later if scaling requires it
- **Activity Logs:** Separate repository for storing logs, capturing progress, errors, and status updates.
- **Mutex:** A simple mutex is used to prevent race conditions when updating shared states.
- **Extensibility:** Design allows easy addition of new workers, progress metrics, or processing logic.

---

## Installation

### Prerequisites
    Node.js >= 18
    npm or yarn
    Git (to clone the repository)

1. **Clone the repository:**
   ```bash
   git clone <repo-url>
   cd document-processor

2. **Create a .env file in the root directory and configure:**
    DATABASE_URL="file:./dev.db"       # SQLite database file
    BATCH_SIZE=20                       # Number of files per batch
    CONCURRENCY=4                        # Number of worker threads
    PORT=3000                            # Fastify server port

3. **DB Set-up**
    npx prisma generate
    npx prisma migrate dev --name init


4. **Build and Run**
   npm run build
   node dist/server.js

## Worker Considerations
    The workers are located in src/infra/workers/ and are written in TypeScript. They must be compiled to JavaScript before running the server.

### Usage Instructions

The service expects a folder path containing the files to process. You can provide either relative or absolute paths. Some examples:

# Relative path
    "./test-data"(10 example files)
# Absolute paths
    "C:/Users/you/Desktop/textfiles"
    "C:\\Users\\you\\Documents\\dataset"
    "D:\\input"

## How to Run Tests

    This project uses **Jest** for unit testing. The tests are located in the `test/` folder.

### Running Tests Locally
    npm run build
    npm test
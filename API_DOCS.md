# NOTE
Run your server at: http://your-server:3000/docs for updated Swagger documentation.

# API Documentation

Base path: `/process`

---

## **Start Process**

**Endpoint:** `POST /process/start`  
**Summary:** Start a new document processing job

**Request Body:**
{
  "folderPath": "string"
}

Responses
- 201 Created
    {
    "process_id": "string",
    "state": "string",
    "progress": {
        "total_files": 0,
        "processed_files": 0,
        "percentage": 0
    },
    "started_at": "string",
    "finished_at": null,
    "estimated_completion": null,
    "error": null
    }
- 400 Bad Request
{ "error": "string" }
- 500 Internal Server Error
{ "error": "string" }

## **Stop Process**
**Endpoint:** POST /process/stop/:process_id
**Summary:** Stop a running process.

Path Parameters
- process_id (string) — The ID of the process to stop.
Responses
- 200 OK
{
  "process_id": "string",
  "state": "string",
  "finished_at": "string | null"
}
- 404 Not Found / 400 Bad Request / 500 Internal Server Error
{ "error": "string" }


## **Get Process Status**
**Endpoint:** GET /process/status/:process_id
**Summary:** Get the status of a specific process.

Path Parameters
- process_id (string) — The ID of the process.
Responses
- 200 OK
{
  "process_id": "string",
  "state": "string",
  "progress": {
    "total_files": 0,
    "processed_files": 0,
    "percentage": 0
  },
  "started_at": "string",
  "finished_at": "string | null",
  "results": {
    "total_words": 0,
    "total_lines": 0,
    "total_characters": 0,
    "most_frequent_words": ["string"],
    "files_processed": ["string"],
    "summary": "string | null"
  },
  "error": "string | null"
}
- 404 Not Found
{ "error": "string" }


## **List All Processes**
**Endpoint:** GET /process/list
**Summary:** List all processes.
Responses
- 200 OK
[
  {
    "process_id": "string",
    "state": "string",
    "progress": {
      "total_files": 0,
      "processed_files": 0,
      "percentage": 0
    },
    "started_at": "string",
    "finished_at": "string | null",
    "results": {
      "total_words": 0,
      "total_lines": 0,
      "total_characters": 0,
      "most_frequent_words": ["string"],
      "files_processed": ["string"],
      "summary": "string | null"
    },
    "error": "string | null"
  }
]
- 500 Internal Server Error
{ "error": "string" }

## **Get Processing Results**
**Endpoint:** GET /process/results/:process_id
**Summary:** Retrieve the processing results of a completed process.
Path Parameters
- process_id (string) — The ID of the process.
Responses
- 200 OK
{
  "total_words": 0,
  "total_lines": 0,
  "total_characters": 0,
  "most_frequent_words": ["string"],
  "files_processed": ["string"],
  "summary": "string | null"
}
- 404 Not Found
{ "error": "string" }
- 500 Internal Server Error
{ "error": "string" }

















Responses:

201 Created
    {
    "process_id": "string",
    "state": "string",
    "progress": {
        "total_files": 0,
        "processed_files": 0,
        "percentage": 0
    },
    "started_at": "string",
    "finished_at": null,
    "estimated_completion": null,
    "error": null
    }
400 Bad Request


{ "error": "string" }
500 Internal Server Error

{ "error": "string" }

## Stop Process
Endpoint: POST /process/stop/:process_id
Summary: Stop a running process

Path Parameters:

process_id: string

Responses:

200 OK
{
  "process_id": "string",
  "state": "string",
  "finished_at": "string | null"
}
404 Not Found / 400 Bad Request / 500 Internal Server Error
{ "error": "string" }

Get Process Status
Endpoint: GET /process/status/:process_id
Summary: Get the status of a specific process

Path Parameters:

process_id: string

Responses:

200 OK
{
  "process_id": "string",
  "state": "string",
  "progress": {
    "total_files": 0,
    "processed_files": 0,
    "percentage": 0
  },
  "started_at": "string",
  "finished_at": "string | null",
  "results": {
    "total_words": 0,
    "total_lines": 0,
    "total_characters": 0,
    "most_frequent_words": ["string"],
    "files_processed": ["string"],
    "summary": "string | null"
  },
  "error": "string | null"
}
404 Not Found


{ "error": "string" }
List All Processes
Endpoint: GET /process/list
Summary: List all processes

Responses:

200 OK
[
  {
    "process_id": "string",
    "state": "string",
    "progress": {
      "total_files": 0,
      "processed_files": 0,
      "percentage": 0
    },
    "started_at": "string",
    "finished_at": "string | null",
    "results": {
      "total_words": 0,
      "total_lines": 0,
      "total_characters": 0,
      "most_frequent_words": ["string"],
      "files_processed": ["string"],
      "summary": "string | null"
    },
    "error": "string | null"
  }
]
500 Internal Server Error
{ "error": "string" }


Get Processing Results
Endpoint: GET /process/results/:process_id
Summary: Retrieve the processing results of a completed process

Path Parameters:

process_id: string

Responses:

200 OK
{
  "total_words": 0,
  "total_lines": 0,
  "total_characters": 0,
  "most_frequent_words": ["string"],
  "files_processed": ["string"],
  "summary": "string | null"
}
404 Not Found
{ "error": "string" }

500 Internal Server Error
{ "error": "string" }
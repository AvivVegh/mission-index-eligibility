# Mortgage Processing Application

A NestJS application for processing mortgage updates and calculating mission scores using the Fannie Mae API.

## Features

- Mortgage management with strict version control and in-memory storage
- Integration with Fannie Mae scoring API
- Queue-based processing service for asynchronous operations
- Automatic mission score calculation on mortgage creation and updates
- Request validation using class-validator
- Event-driven architecture supporting `mortgage-created` and `mortgage-updated` events

## Installation

```bash
npm install
```

## Prerequisites

- Node.js (v20+)

## Setup

1. Set environment variables:

```bash
# Required
SCORE_API_URL=<your-fannie-mae-api-url>

# Optional
PORT=3000  # Defaults to 3000
```

## Running the app

```bash
# development
npm run start:dev

# production mode
npm run start:prod

# debug mode
npm run start:debug
```

## Test

```bash
# unit tests
npm run test

# e2e tests
npm run test:e2e

# test coverage
npm run test:cov

# watch mode
npm run test:watch
```

## Project Structure

```
src/
├── app.module.ts          # Root module
├── main.ts               # Application entry point
├── mortgage/             # Mortgage processing module
│   ├── dto/              # Data transfer objects
│   │   └── mortgage-update-request.dto.ts
│   ├── enums/            # Enumerations (mortgage types, events)
│   │   ├── mortgage-type.enum.ts
│   │   └── mortgage-event.enum.ts
│   ├── models/           # Domain models
│   │   ├── mortgage.ts
│   │   └── mission-score.ts
│   ├── mortgage.service.ts
│   └── mortgage.module.ts
├── queue/                # Queue processing module
│   ├── dto/              # Queue-related DTOs
│   │   ├── fannie-mae-request.dto.ts
│   │   ├── fannie-mae-response.dto.ts
│   │   ├── get-score-request.dto.ts
│   │   └── score-result.dto.ts
│   ├── queue.service.ts  # Queue processor (mock implementation)
│   └── queue.module.ts
└── scoring/              # Scoring service module
    ├── dto/              # Fannie Mae API DTOs
    │   ├── fannie-mae-request.dto.ts
    │   ├── fannie-mae-response.dto.ts
    │   ├── get-score-request.dto.ts
    │   └── score-result.dto.ts
    ├── score.service.ts
    └── score.module.ts
```

## Architecture

The application uses a **queue-based architecture** for processing mortgage updates:

### Queues

The application processes messages from a single queue: **`mortgage-updates`**

This queue handles two types of events:

1. **`mortgage-created`** - Processes new mortgage creation events
   - Creates new mortgages with initial version (must be version 1)
   - Triggers mission score calculation if all required fields are present

2. **`mortgage-updated`** - Processes mortgage update events
   - Updates existing mortgages with version control (incremental versioning)
   - Triggers mission score calculation when a mortgage is updated
   - Validates that required mortgage fields are present before scoring
   - Updates the mortgage with the calculated mission score

### Queue Message Format

All messages follow the same structure with different `eventName` values:

```json
{
  "mortgageId": "string",
  "mortgageVersion": 1,
  "eventName": "mortgage-created",
  "mortgage": {
    "addressLineText": "string",
    "addressPostalCode": "string",
    "addressCityName": "string",
    "addressStateCode": "string",
    "loanProgramIdentifier": "string",
    "mortgageType": "Conventional",
    "monthlyIncomeAmount": "string",
    "yearlyIncomeAmount": "string"
  }
}
```

**Example for `mortgage-updated` event:**

```json
{
  "mortgageId": "string",
  "mortgageVersion": 2,
  "eventName": "mortgage-updated",
  "mortgage": {
    "addressLineText": "string",
    "addressPostalCode": "string",
    "addressCityName": "string",
    "addressStateCode": "string",
    "loanProgramIdentifier": "string",
    "mortgageType": "Conventional",
    "monthlyIncomeAmount": "string"
  }
}
```

**Note:**

- For `mortgage-created` events, `mortgageVersion` must be `1`
- For `mortgage-updated` events, `mortgageVersion` must be the next sequential version
- `mortgageId` and `mortgageVersion` are optional in the message but required for processing
- The `mortgage` object contains the mortgage data fields (all optional)
- Mission score calculation requires: `addressLineText`, `addressPostalCode`, `addressCityName`, `addressStateCode`, `loanProgramIdentifier`, `mortgageType`, and `monthlyIncomeAmount`

### Data Storage

The application uses **in-memory storage** (Map-based) for mortgages:

- All mortgage data is stored in memory during runtime
- Version control is enforced - each update must increment the version sequentially
- New mortgages must start at version 1
- Data is lost when the application restarts

### Version Control

The application enforces strict version control:

- New mortgages must be created with `mortgageVersion: 1`
- Updates must increment the version sequentially (e.g., 1 → 2 → 3)
- Version mismatches result in `BadRequestException`
- The current version is stored with each mortgage

### Mission Score Calculation

Mission scores are automatically calculated when:

1. A mortgage is created or updated via queue message
2. All required fields are present:
   - `addressLineText`
   - `addressPostalCode`
   - `addressCityName`
   - `addressStateCode`
   - `loanProgramIdentifier`
   - `mortgageType` (must be a valid enum value)
   - `monthlyIncomeAmount`

The calculated mission score is stored in the mortgage object with:

- `score`: The mission score value
- `status`: The status from Fannie Mae API
- `referenceIdentifier`: The mortgage ID used as reference
- `retrievedAt`: ISO timestamp of when the score was retrieved

**Note:** The queue service is currently a mock implementation. In a production environment, you would integrate with a real message queue system (e.g., RabbitMQ, AWS SQS, Redis Queue). The mock implementation polls the queue every second but returns `null` (empty queue) by default.

## Learn More

- [NestJS Documentation](https://docs.nestjs.com/)
- [NestJS CLI](https://docs.nestjs.com/cli/overview)

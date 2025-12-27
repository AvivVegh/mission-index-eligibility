# Mortgage Processing Application

A NestJS application for processing mortgage updates and calculating mission scores using the Fannie Mae API.

## Features

- Mortgage management with version control and in-memory storage
- Integration with Fannie Mae scoring API
- Queue-based processing service for asynchronous operations
- Automatic mission score calculation on mortgage updates
- Request validation using class-validator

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
│   ├── queue.service.ts  # Queue processor (mock implementation)
│   └── queue.module.ts
└── scoring/              # Scoring service module
    ├── dto/              # Fannie Mae API DTOs
    │   ├── fannie-mae-request.dto.ts
    │   └── fannie-mae-response.dto.ts
    ├── score.service.ts
    └── score.module.ts
```

## Architecture

The application uses a **queue-based architecture** for processing mortgage updates:

### Queues

The application processes messages from two queues:

1. **`mortgage-updated`** - Processes mortgage update events
   - Triggers mission score calculation when a mortgage is updated
   - Validates that required mortgage fields are present before scoring
   - Updates the mortgage with the calculated mission score

2. **`mortgage-created`** - Processes new mortgage creation events
   - Creates new mortgages with initial version

### Queue Message Format

**Mortgage Update Request:**

```json
{
  "mortgageId": "string",
  "mortgageVersion": 1,
  "eventName": "MORTGAGE_UPDATED"
}
```

**Mortgage Creation:**

```json
{
  "mortgageId": "string",
  "mortgageVersion": 1,
  "addressLineText": "string",
  "addressPostalCode": "string",
  "addressCityName": "string",
  "addressStateCode": "string",
  "loanProgramIdentifier": "string",
  "mortgageType": "CONVENTIONAL",
  "monthlyIncomeAmount": "string"
}
```

### Data Storage

The application uses **in-memory storage** (Map-based) for mortgages:

- All mortgage data is stored in memory during runtime
- Version history is maintained for each mortgage
- Data is lost when the application restarts

**Note:** The queue service is currently a mock implementation. In a production environment, you would integrate with a real message queue system (e.g., RabbitMQ, AWS SQS, Redis Queue).

## Learn More

- [NestJS Documentation](https://docs.nestjs.com/)
- [NestJS CLI](https://docs.nestjs.com/cli/overview)

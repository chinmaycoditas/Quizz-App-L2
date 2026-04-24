# Quiz API

This is a simple quiz API built using Express, Sequelize, and SQLite. It is intended as a backend you can hand to candidates for a take-home quiz exercise (same stack pattern as the expense sample: flat `index.js`, SQLite file on disk).

## Installation

```sh
npm install
npm start
```

The server runs at `http://localhost:3000` by default. To use another port:

```sh
set PORT=3001
npm start
```

On first start, the database file `quiz.db` is created and sample questions are seeded.

## API Endpoints

### Random questions

#### Get random questions by difficulty
**GET** `/questions/random?difficulty=easy&limit=5`

**Query parameters:**

| Name | Required | Description |
|------|----------|-------------|
| `difficulty` | Yes | One of: `easy`, `medium`, `hard` |
| `limit` | No | Number of questions (default `5`, maximum `10`) |

**Response:**

```json
[
  {
    "id": 4,
    "question": "What color do you get by mixing red and blue?",
    "options": ["Yellow", "Purple", "Orange", "Green"]
  }
]
```

Each question includes four shuffled options. The correct option is not marked; use **POST** `/quiz/verify` to grade answers server-side, or track scoring in the client if your exercise allows that (then still **POST** `/scores` to persist the result).

---

### Verify answers

#### Check submitted responses
**POST** `/quiz/verify`

**Request body:**

```json
{
  "responses": [
    { "questionId": 4, "selected": "Purple" },
    { "questionId": 5, "selected": "Pacific" }
  ]
}
```

`selected` must match the stored correct answer after trimming (string comparison is case-sensitive).

**Response:**

```json
{
  "score": 2,
  "total": 2,
  "details": [
    { "questionId": 4, "correct": true, "correctAnswer": "Purple" },
    { "questionId": 5, "correct": true, "correctAnswer": "Pacific" }
  ]
}
```

If a `questionId` is unknown, that entry is treated as incorrect and `correctAnswer` is `null` in `details`.

---

### Scores

#### Save a quiz attempt
**POST** `/scores`

**Request body:**

```json
{
  "playerName": "Ada",
  "score": 4,
  "difficulty": "medium",
  "totalQuestions": 5
}
```

| Field | Required | Description |
|-------|----------|-------------|
| `score` | Yes | Number of correct answers (integer) |
| `difficulty` | Yes | `easy`, `medium`, or `hard` |
| `playerName` | No | Stored as `null` if omitted |
| `totalQuestions` | No | Defaults to `5` |

**Response:**

```json
{
  "id": 1,
  "playerName": "Ada",
  "score": 4,
  "difficulty": "medium",
  "totalQuestions": 5,
  "createdAt": "2026-04-24T05:03:14.022Z",
  "updatedAt": "2026-04-24T05:03:14.022Z"
}
```

#### List saved scores
**GET** `/scores?page=1&limit=10`

**Response:**

```json
{
  "count": 12,
  "rows": [
    {
      "id": 12,
      "playerName": "Ada",
      "score": 4,
      "difficulty": "medium",
      "totalQuestions": 5,
      "createdAt": "2026-04-24T06:00:00.000Z",
      "updatedAt": "2026-04-24T06:00:00.000Z"
    }
  ],
  "page": 1,
  "limit": 10
}
```

---

## Notes

- CORS is enabled for all origins (suitable for local candidate frontends).
- Questions live in SQLite; the API does not call external trivia services.
- Pagination for **GET** `/scores`: defaults `page=1`, `limit=10`; `limit` is capped at `50`.
- Error responses are JSON objects such as `{ "error": "message" }` with `4xx` / `5xx` status codes when validation fails.

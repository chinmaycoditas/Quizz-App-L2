/**
 * Quiz API — candidate handoff (Express + Sequelize + SQLite), same layout as l2-be-p2.
 *
 * Run: npm install && npm start  →  http://localhost:3000
 *
 * --- Endpoints ---
 *
 * GET /questions/random?difficulty=easy|medium|hard&limit=5
 *   Returns up to `limit` random questions (default 5, max 10) for the given difficulty.
 *   Each item: { id, question, options } — options are shuffled; correct answer is not labeled.
 *
 * POST /quiz/verify
 *   Body: { "responses": [ { "questionId": number, "selected": string } ] }
 *   Compares each selection to the stored correct answer (case-sensitive string match after trim).
 *   Response: { score, total, details: [ { questionId, correct, correctAnswer } ] }
 *
 * POST /scores
 *   Body: { "playerName"?: string, "score": number, "difficulty": "easy"|"medium"|"hard", "totalQuestions"?: number }
 *   Persists a finished quiz attempt. Response: created row.
 *
 * GET /scores?page=1&limit=10
 *   Paginated list of saved attempts, newest first.
 */

const express = require("express");
const cors = require("cors");
const { Sequelize, DataTypes, Op } = require("sequelize");

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(cors());

const sequelize = new Sequelize({
  dialect: "sqlite",
  storage: "quiz.db",
});

const Question = sequelize.define("Question", {
  difficulty: { type: DataTypes.STRING, allowNull: false },
  questionText: { type: DataTypes.STRING, allowNull: false },
  correctAnswer: { type: DataTypes.STRING, allowNull: false },
  incorrectAnswers: { type: DataTypes.JSON, allowNull: false },
});

const QuizScore = sequelize.define("QuizScore", {
  playerName: { type: DataTypes.STRING, allowNull: true },
  score: { type: DataTypes.INTEGER, allowNull: false },
  difficulty: { type: DataTypes.STRING, allowNull: false },
  totalQuestions: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 5 },
});

function shuffleInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildPublicQuestion(row) {
  const wrong = Array.isArray(row.incorrectAnswers) ? [...row.incorrectAnswers] : [];
  const options = shuffleInPlace([row.correctAnswer, ...wrong]);
  return {
    id: row.id,
    question: row.questionText,
    options,
  };
}

const seedQuestions = [
  {
    difficulty: "easy",
    questionText: "What is 2 + 2?",
    correctAnswer: "4",
    incorrectAnswers: ["3", "5", "22"],
  },
  {
    difficulty: "easy",
    questionText: "Which planet is known as the Red Planet?",
    correctAnswer: "Mars",
    incorrectAnswers: ["Venus", "Jupiter", "Saturn"],
  },
  {
    difficulty: "easy",
    questionText: "How many days are in a leap year?",
    correctAnswer: "366",
    incorrectAnswers: ["365", "364", "360"],
  },
  {
    difficulty: "easy",
    questionText: "What color do you get by mixing red and blue?",
    correctAnswer: "Purple",
    incorrectAnswers: ["Green", "Orange", "Yellow"],
  },
  {
    difficulty: "easy",
    questionText: "Which ocean is the largest?",
    correctAnswer: "Pacific",
    incorrectAnswers: ["Atlantic", "Indian", "Arctic"],
  },
  {
    difficulty: "easy",
    questionText: "How many sides does a triangle have?",
    correctAnswer: "3",
    incorrectAnswers: ["4", "5", "2"],
  },
  {
    difficulty: "easy",
    questionText: "What is the opposite of hot?",
    correctAnswer: "Cold",
    incorrectAnswers: ["Warm", "Wet", "Dry"],
  },
  {
    difficulty: "easy",
    questionText: "Which month has 28 days in a common year?",
    correctAnswer: "February",
    incorrectAnswers: ["April", "June", "November"],
  },
  {
    difficulty: "medium",
    questionText: "What is the chemical symbol for gold?",
    correctAnswer: "Au",
    incorrectAnswers: ["Go", "Gd", "Ag"],
  },
  {
    difficulty: "medium",
    questionText: "Who wrote 'Romeo and Juliet'?",
    correctAnswer: "William Shakespeare",
    incorrectAnswers: ["Charles Dickens", "Jane Austen", "Mark Twain"],
  },
  {
    difficulty: "medium",
    questionText: "What is the speed of light in vacuum (approx, m/s)?",
    correctAnswer: "299792458",
    incorrectAnswers: ["150000000", "340", "1000000"],
  },
  {
    difficulty: "medium",
    questionText: "Which data structure is FIFO?",
    correctAnswer: "Queue",
    incorrectAnswers: ["Stack", "Heap", "Graph"],
  },
  {
    difficulty: "medium",
    questionText: "In HTTP, which status code means 'Not Found'?",
    correctAnswer: "404",
    incorrectAnswers: ["500", "403", "301"],
  },
  {
    difficulty: "medium",
    questionText: "What does CPU stand for?",
    correctAnswer: "Central Processing Unit",
    incorrectAnswers: [
      "Computer Personal Unit",
      "Central Program Utility",
      "Core Processing Utility",
    ],
  },
  {
    difficulty: "medium",
    questionText: "Which language runs in a browser?",
    correctAnswer: "JavaScript",
    incorrectAnswers: ["Rust", "Swift", "Kotlin"],
  },
  {
    difficulty: "medium",
    questionText: "What is 8 in binary?",
    correctAnswer: "1000",
    incorrectAnswers: ["100", "111", "1100"],
  },
  {
    difficulty: "hard",
    questionText: "What is the derivative of ln(x) with respect to x?",
    correctAnswer: "1/x",
    incorrectAnswers: ["ln(x)", "x", "e^x"],
  },
  {
    difficulty: "hard",
    questionText: "In Big-O, average time complexity of quicksort (typical pivot)?",
    correctAnswer: "O(n log n)",
    incorrectAnswers: ["O(n^2)", "O(n)", "O(log n)"],
  },
  {
    difficulty: "hard",
    questionText: "Which HTTP method should be idempotent for deleting a resource?",
    correctAnswer: "DELETE",
    incorrectAnswers: ["POST", "PATCH", "CONNECT"],
  },
  {
    difficulty: "hard",
    questionText: "What is the value of 2^10?",
    correctAnswer: "1024",
    incorrectAnswers: ["512", "2048", "1000"],
  },
  {
    difficulty: "hard",
    questionText: "Which complexity class contains NP-complete problems?",
    correctAnswer: "NP",
    incorrectAnswers: ["P only", "EXPTIME", "L"],
  },
  {
    difficulty: "hard",
    questionText: "In SQL, which clause filters rows before grouping?",
    correctAnswer: "WHERE",
    incorrectAnswers: ["HAVING", "ORDER BY", "LIMIT"],
  },
  {
    difficulty: "hard",
    questionText: "What is the smallest prime number?",
    correctAnswer: "2",
    incorrectAnswers: ["1", "3", "0"],
  },
  {
    difficulty: "hard",
    questionText: "Which port is the default for HTTPS?",
    correctAnswer: "443",
    incorrectAnswers: ["80", "8080", "22"],
  },
];

async function ensureSeed() {
  const n = await Question.count();
  if (n > 0) return;
  await Question.bulkCreate(seedQuestions);
}

sequelize.sync().then(ensureSeed);

app.get("/questions/random", async (req, res) => {
  try {
    const { difficulty } = req.query;
    if (!["easy", "medium", "hard"].includes(difficulty)) {
      return res.status(400).json({ error: 'Query "difficulty" must be easy, medium, or hard' });
    }
    let limit = req.query.limit === undefined ? 5 : Number(req.query.limit);
    if (Number.isNaN(limit) || limit < 1) limit = 5;
    if (limit > 10) limit = 10;

    const rows = await Question.findAll({
      where: { difficulty },
      order: sequelize.random(),
      limit,
    });

    if (rows.length === 0) {
      return res.status(404).json({ error: "No questions for this difficulty" });
    }

    res.json(rows.map((r) => buildPublicQuestion(r)));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/quiz/verify", async (req, res) => {
  try {
    const { responses } = req.body;
    if (!Array.isArray(responses) || responses.length === 0) {
      return res.status(400).json({ error: "responses must be a non-empty array" });
    }

    const ids = responses.map((r) => r.questionId).filter((id) => typeof id === "number");
    const questions = await Question.findAll({ where: { id: { [Op.in]: ids } } });
    const byId = new Map(questions.map((q) => [q.id, q]));

    let score = 0;
    const details = responses.map((r) => {
      const q = byId.get(r.questionId);
      if (!q) {
        return { questionId: r.questionId, correct: false, correctAnswer: null };
      }
      const selected = typeof r.selected === "string" ? r.selected.trim() : "";
      const ok = selected === q.correctAnswer.trim();
      if (ok) score += 1;
      return {
        questionId: r.questionId,
        correct: ok,
        correctAnswer: q.correctAnswer,
      };
    });

    res.json({
      score,
      total: responses.length,
      details,
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post("/scores", async (req, res) => {
  try {
    const { playerName, score, difficulty, totalQuestions } = req.body;
    if (typeof score !== "number" || Number.isNaN(score)) {
      return res.status(400).json({ error: "score must be a number" });
    }
    if (!["easy", "medium", "hard"].includes(difficulty)) {
      return res.status(400).json({ error: 'difficulty must be "easy", "medium", or "hard"' });
    }
    const total = typeof totalQuestions === "number" ? totalQuestions : 5;
    const row = await QuizScore.create({
      playerName: playerName || null,
      score,
      difficulty,
      totalQuestions: total,
    });
    res.json(row);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get("/scores", async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  let limit = Number(req.query.limit) || 10;
  if (Number.isNaN(limit) || limit < 1) limit = 10;
  if (limit > 50) limit = 50;
  const offset = (page - 1) * limit;

  const result = await QuizScore.findAndCountAll({
    order: [["createdAt", "DESC"]],
    limit,
    offset,
  });

  res.json({
    count: result.count,
    rows: result.rows,
    page,
    limit,
  });
});

app.listen(port, () => {
  console.log(`Quiz API running on http://localhost:${port}`);
});

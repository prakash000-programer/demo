import 'dotenv/config';
import bcrypt from 'bcryptjs';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { Router } from 'express';
import { createSession, requireAuth, requireRole } from './auth.js';
import { pool, query } from './db.js';
import { calculateAssessmentScore, calculateReadiness } from './domain.js';

const app = express();
const api = Router();

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({
  origin: (process.env.FRONTEND_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
}));
app.use(express.json({ limit: '1mb' }));

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many sign-in attempts. Please wait a moment and try again.' },
});
const dummyPasswordHash = bcrypt.hashSync('invalid-password-for-timing-only', 12);

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function requiredText(value, label, maxLength = 200) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > maxLength) {
    throw httpError(400, `${label} is required and must be at most ${maxLength} characters.`);
  }
  return value.trim();
}

function pageOptions(queryString) {
  const page = Math.max(1, Number.parseInt(queryString.page, 10) || 1);
  const pageSize = Math.min(100, Math.max(1, Number.parseInt(queryString.pageSize, 10) || 10));
  return { page, pageSize, offset: (page - 1) * pageSize };
}

function pagedResult(items, totalItems, page, pageSize) {
  return {
    items,
    totalItems: Number(totalItems),
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(Number(totalItems) / pageSize)),
  };
}

function safeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

async function writeActivity(title, description, type) {
  try {
    await query(
      'INSERT INTO platform_activities (title, description, activity_type) VALUES ($1, $2, $3)',
      [title, description, type]
    );
  } catch (error) {
    console.error('Could not record platform activity:', error.message);
  }
}

async function readinessFor(userId) {
  const { rows } = await query(
    `SELECT
       (SELECT a.score_percent
        FROM assessment_attempts a
        WHERE a.user_id = $1 AND a.status = 'COMPLETED'
        ORDER BY a.completed_at DESC LIMIT 1) AS assessment_score,
       (SELECT avg(e.overall_rating) * 20
        FROM interview_evaluations e
        JOIN interviews i ON i.id = e.interview_id
        WHERE i.associate_id = $1) AS interview_score`,
    [userId]
  );
  return calculateReadiness(rows[0].assessment_score, rows[0].interview_score);
}

async function listAssociates(filters, { paginated = false } = {}) {
  const values = [];
  const conditions = [];
  if (filters.search) {
    values.push(`%${filters.search.trim()}%`);
    conditions.push(`(name ILIKE $${values.length} OR email ILIKE $${values.length})`);
  }
  if (filters.status) {
    values.push(filters.status);
    conditions.push(`status = $${values.length}`);
  }
  if (filters.accountId) {
    values.push(filters.accountId);
    conditions.push(`account_id = $${values.length}`);
  }
  if (filters.readinessStatus) {
    values.push(filters.readinessStatus);
    conditions.push(`"readinessStatus" = $${values.length}`);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const base = `
    WITH associate_scores AS (
      SELECT u.id, u.full_name AS name, u.email, u.status, u.phone, u.trainer_id,
             u.account_id, a.name AS "accountName",
             (SELECT score_percent FROM assessment_attempts at
              WHERE at.user_id = u.id AND at.status = 'COMPLETED'
              ORDER BY completed_at DESC LIMIT 1) AS "assessmentScore",
             (SELECT avg(e.overall_rating) * 20 FROM interview_evaluations e
              JOIN interviews i ON i.id = e.interview_id WHERE i.associate_id = u.id) AS interview_score
      FROM users u LEFT JOIN client_accounts a ON a.id = u.account_id
      WHERE u.role = 'ASSOCIATE'
    ),
    associate_readiness AS (
      SELECT *, CASE WHEN "assessmentScore" IS NULL OR interview_score IS NULL THEN NULL
          ELSE round(("assessmentScore" * 0.7 + interview_score * 0.3)::numeric) END AS readiness_score
      FROM associate_scores
    )
    SELECT id, name, email, status, phone, trainer_id, account_id AS "accountId",
           "accountName", "assessmentScore",
           CASE WHEN "assessmentScore" IS NULL OR interview_score IS NULL THEN NULL
                ELSE readiness_score END AS "readinessScore",
           CASE WHEN "assessmentScore" IS NULL OR interview_score IS NULL THEN 'INCOMPLETE'
                WHEN readiness_score >= 75 THEN 'READY'
                WHEN readiness_score >= 60 THEN 'NEEDS_IMPROVEMENT'
                ELSE 'INCOMPLETE' END AS "readinessStatus"
    FROM associate_readiness`;

  if (!paginated) {
    const { rows } = await query(`${base} ${where} ORDER BY name`, values);
    return rows;
  }
  const { page, pageSize, offset } = pageOptions(filters);
  const count = await query(`SELECT count(*) FROM (${base} ${where}) associates`, values);
  const listValues = [...values, pageSize, offset];
  const { rows } = await query(
    `${base} ${where} ORDER BY name LIMIT $${listValues.length - 1} OFFSET $${listValues.length}`,
    listValues
  );
  return pagedResult(rows, count.rows[0].count, page, pageSize);
}

async function listInterviews(req, { history = false } = {}) {
  const values = [];
  const where = [];
  if (req.user.role === 'TRAINER') {
    values.push(req.user.id);
    where.push(`i.trainer_id = $${values.length}`);
  } else if (req.user.role === 'ASSOCIATE') {
    values.push(req.user.id);
    where.push(`i.associate_id = $${values.length}`);
  }
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  if (search) {
    values.push(`%${search}%`);
    where.push(`(a.full_name ILIKE $${values.length} OR a.email ILIKE $${values.length})`);
  }
  const status = typeof req.query.status === 'string' ? req.query.status.trim().toUpperCase() : '';
  if (status) {
    values.push(status);
    where.push(`i.status = $${values.length}`);
  } else if (!history) {
    where.push("i.status <> 'CANCELLED'");
  }
  const { rows } = await query(
    `SELECT i.id, i.associate_id AS "associateId", a.full_name AS "associateName",
            i.trainer_id AS "trainerId", t.full_name AS "trainerName",
            i.scheduled_at AS "scheduledAt", i.interview_type AS "interviewType",
            i.notes, i.status, e.overall_rating AS "overallRating",
            e.feedback, e.strengths, e.improvements
     FROM interviews i
     JOIN users a ON a.id = i.associate_id
     JOIN users t ON t.id = i.trainer_id
     LEFT JOIN interview_evaluations e ON e.interview_id = i.id
     ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY i.scheduled_at DESC`,
    values
  );
  return rows;
}

api.get('/health', async (req, res) => {
  await query('SELECT 1');
  res.json({ status: 'ok', database: 'connected' });
});

api.post('/auth/login', loginLimiter, async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!email || !password) throw httpError(400, 'Email and password are required.');

  const { rows } = await query(
    `SELECT id, email, full_name AS name, role, password_hash
     FROM users WHERE lower(email) = $1 AND status = 'ACTIVE'`,
    [email]
  );
  const passwordMatches = await bcrypt.compare(password, rows[0]?.password_hash || dummyPasswordHash);
  const valid = rows.length > 0 && passwordMatches;
  if (!valid) throw httpError(401, 'Your email or password is incorrect, or your session has expired.');
  const token = await createSession(rows[0].id);
  res.json({ user: safeUser(rows[0]), token });
});

api.post('/auth/logout', requireAuth, async (req, res) => {
  await query(
    'UPDATE auth_sessions SET revoked_at = now() WHERE session_id = $1',
    [req.user.session_id]
  );
  res.json({ ok: true });
});

api.get('/auth/me', requireAuth, (req, res) => {
  res.json({ user: safeUser(req.user) });
});

api.get('/admin/dashboard', requireAuth, requireRole('ADMIN'), async (req, res) => {
  const { rows } = await query(
    `SELECT
       (SELECT count(*) FROM client_accounts) AS "totalAccounts",
       (SELECT count(*) FROM users WHERE role = 'ASSOCIATE') AS "totalAssociates",
       (SELECT count(*) FROM users WHERE role = 'TRAINER') AS "totalTrainers",
       (SELECT count(*) FROM assessments WHERE status = 'ACTIVE') AS "totalAssessments"`
  );
  const associates = await listAssociates({});
  res.json({
    ...rows[0],
    totalAccounts: Number(rows[0].totalAccounts),
    totalAssociates: Number(rows[0].totalAssociates),
    totalTrainers: Number(rows[0].totalTrainers),
    totalAssessments: Number(rows[0].totalAssessments),
    readyAssociates: associates.filter((user) => user.readinessStatus === 'READY').length,
    needsImprovementAssociates: associates.filter((user) => user.readinessStatus === 'NEEDS_IMPROVEMENT').length,
  });
});

api.get('/admin/activity', requireAuth, requireRole('ADMIN'), async (req, res) => {
  const { rows } = await query(
    `SELECT id, title, description, activity_type AS type, created_at AS timestamp
     FROM platform_activities ORDER BY created_at DESC LIMIT 20`
  );
  res.json(rows);
});

api.get('/admin/accounts', requireAuth, requireRole('ADMIN'), async (req, res) => {
  const { page, pageSize, offset } = pageOptions(req.query);
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const status = typeof req.query.status === 'string' ? req.query.status.trim().toUpperCase() : '';
  const values = [];
  const conditions = [];
  if (search) {
    values.push(`%${search}%`);
    conditions.push(`(a.name ILIKE $${values.length} OR a.code ILIKE $${values.length})`);
  }
  if (status) {
    values.push(status);
    conditions.push(`a.status = $${values.length}`);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const count = await query(`SELECT count(*) FROM client_accounts a ${where}`, values);
  const listValues = [...values, pageSize, offset];
  const { rows } = await query(
    `SELECT a.id, a.name, a.code, a.description, a.status,
            (SELECT count(*) FROM account_skill_requirements s WHERE s.account_id = a.id)::int AS "requiredSkillsCount",
            (SELECT count(*) FROM users u WHERE u.account_id = a.id AND u.role = 'ASSOCIATE')::int AS "associatesCount"
     FROM client_accounts a ${where}
     ORDER BY a.name LIMIT $${listValues.length - 1} OFFSET $${listValues.length}`,
    listValues
  );
  res.json(pagedResult(rows, count.rows[0].count, page, pageSize));
});

api.get('/admin/accounts/:id', requireAuth, requireRole('ADMIN'), async (req, res) => {
  const { rows } = await query('SELECT * FROM client_accounts WHERE id = $1', [req.params.id]);
  if (!rows.length) throw httpError(404, 'Client account was not found.');
  res.json(rows[0]);
});

api.post('/admin/accounts', requireAuth, requireRole('ADMIN'), async (req, res) => {
  const name = requiredText(req.body?.name, 'Account name');
  const code = requiredText(req.body?.code, 'Account code', 50).toUpperCase();
  const description = typeof req.body.description === 'string' ? req.body.description.trim() : '';
  const status = req.body.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE';
  const { rows } = await query(
    `INSERT INTO client_accounts (name, code, description, status)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, code, description, status`,
    [name, code, description, status]
  );
  await writeActivity('Client account created', `${name} (${code})`, 'ACCOUNT');
  res.status(201).json(rows[0]);
});

api.put('/admin/accounts/:id', requireAuth, requireRole('ADMIN'), async (req, res) => {
  const name = requiredText(req.body?.name, 'Account name');
  const code = requiredText(req.body?.code, 'Account code', 50).toUpperCase();
  const description = typeof req.body.description === 'string' ? req.body.description.trim() : '';
  const status = req.body.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE';
  const { rows } = await query(
    `UPDATE client_accounts SET name = $1, code = $2, description = $3, status = $4, updated_at = now()
     WHERE id = $5 RETURNING id, name, code, description, status`,
    [name, code, description, status, req.params.id]
  );
  if (!rows.length) throw httpError(404, 'Client account was not found.');
  await writeActivity('Client account updated', `${name} (${code})`, 'ACCOUNT');
  res.json(rows[0]);
});

api.patch('/admin/accounts/:id/status', requireAuth, requireRole('ADMIN'), async (req, res) => {
  if (!['ACTIVE', 'INACTIVE'].includes(req.body?.status)) {
    throw httpError(400, 'Status must be ACTIVE or INACTIVE.');
  }
  const { rows } = await query(
    'UPDATE client_accounts SET status = $1, updated_at = now() WHERE id = $2 RETURNING id, name, code, status',
    [req.body.status, req.params.id]
  );
  if (!rows.length) throw httpError(404, 'Client account was not found.');
  await writeActivity('Client account status changed', `${rows[0].name} is ${rows[0].status}`, 'ACCOUNT');
  res.json(rows[0]);
});

api.get('/admin/accounts/:id/skills', requireAuth, requireRole('ADMIN'), async (req, res) => {
  const { rows } = await query(
    `SELECT id, skill_name AS "skillName", required_level AS "requiredLevel", is_critical AS "isCritical"
     FROM account_skill_requirements WHERE account_id = $1 ORDER BY skill_name`,
    [req.params.id]
  );
  res.json(rows);
});

api.put('/admin/accounts/:id/skills', requireAuth, requireRole('ADMIN'), async (req, res) => {
  const skills = req.body?.skills;
  if (!Array.isArray(skills) || skills.length > 200) {
    throw httpError(400, 'Skills must be an array with no more than 200 entries.');
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const account = await client.query('SELECT id FROM client_accounts WHERE id = $1 FOR UPDATE', [req.params.id]);
    if (!account.rowCount) throw httpError(404, 'Client account was not found.');
    await client.query('DELETE FROM account_skill_requirements WHERE account_id = $1', [req.params.id]);
    for (const skill of skills) {
      const skillName = requiredText(skill?.skillName, 'Skill name', 120);
      const level = Number(skill?.requiredLevel);
      if (!Number.isInteger(level) || level < 1 || level > 5) {
        throw httpError(400, 'Required skill levels must be integers from 1 to 5.');
      }
      await client.query(
        `INSERT INTO account_skill_requirements (account_id, skill_name, required_level, is_critical)
         VALUES ($1, $2, $3, $4)`,
        [req.params.id, skillName, level, Boolean(skill.isCritical)]
      );
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
  const { rows } = await query(
    `SELECT id, skill_name AS "skillName", required_level AS "requiredLevel", is_critical AS "isCritical"
     FROM account_skill_requirements WHERE account_id = $1 ORDER BY skill_name`,
    [req.params.id]
  );
  res.json(rows);
});

api.get('/admin/associates', requireAuth, requireRole('ADMIN'), async (req, res) => {
  const result = await listAssociates({
    ...req.query,
    search: typeof req.query.search === 'string' ? req.query.search : '',
  }, { paginated: true });
  res.json(result);
});

api.get('/admin/trainers', requireAuth, requireRole('ADMIN'), async (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const status = typeof req.query.status === 'string' ? req.query.status.trim().toUpperCase() : '';
  const values = [];
  const conditions = ["u.role = 'TRAINER'"];
  if (search) {
    values.push(`%${search}%`);
    conditions.push(`(u.full_name ILIKE $${values.length} OR u.email ILIKE $${values.length})`);
  }
  if (status) {
    values.push(status);
    conditions.push(`u.status = $${values.length}`);
  }
  const { rows } = await query(
    `SELECT u.id, u.full_name AS name, u.email, u.status, u.availability,
            (SELECT count(*) FROM users a WHERE a.trainer_id = u.id AND a.role = 'ASSOCIATE')::int
              AS "assignedAssociatesCount"
     FROM users u WHERE ${conditions.join(' AND ')} ORDER BY u.full_name`,
    values
  );
  res.json(rows);
});

api.post('/admin/users', requireAuth, requireRole('ADMIN'), async (req, res) => {
  const name = requiredText(req.body?.name, 'Full name');
  const email = requiredText(req.body?.email, 'Email', 254).toLowerCase();
  const password = requiredText(req.body?.password, 'Password', 200);
  const role = req.body?.role;
  if (!['ASSOCIATE', 'TRAINER'].includes(role)) {
    throw httpError(400, 'User role must be ASSOCIATE or TRAINER.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw httpError(400, 'Enter a valid email address.');
  if (password.length < 12) throw httpError(400, 'Password must be at least 12 characters.');
  const accountId = req.body?.accountId || null;
  const trainerId = req.body?.trainerId || null;
  const availability = typeof req.body?.availability === 'string' ? req.body.availability.trim() : '';
  if (role === 'ASSOCIATE' && trainerId) {
    const trainer = await query(
      "SELECT id FROM users WHERE id = $1 AND role = 'TRAINER' AND status = 'ACTIVE'",
      [trainerId]
    );
    if (!trainer.rowCount) throw httpError(400, 'Select an active trainer.');
  }
  const passwordHash = await bcrypt.hash(password, 12);
  const { rows } = await query(
    `INSERT INTO users (full_name, email, role, password_hash, account_id, trainer_id, availability)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id, full_name AS name, email, role, status`,
    [name, email, role, passwordHash, role === 'ASSOCIATE' ? accountId : null, role === 'ASSOCIATE' ? trainerId : null, availability]
  );
  await writeActivity('User created', `${name} (${role})`, 'USER');
  res.status(201).json(rows[0]);
});

api.get('/admin/assessments', requireAuth, requireRole('ADMIN'), async (req, res) => {
  const { rows } = await query(
    `SELECT id, title, description, duration_minutes AS "durationMinutes",
            status, jsonb_array_length(questions) AS "questionCount"
     FROM assessments ORDER BY created_at DESC`
  );
  res.json(rows);
});

api.post('/admin/assessments', requireAuth, requireRole('ADMIN'), async (req, res) => {
  const title = requiredText(req.body?.title, 'Assessment title');
  const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
  const durationMinutes = Number(req.body?.durationMinutes ?? 30);
  const questions = req.body?.questions;
  if (!Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 600) {
    throw httpError(400, 'Assessment duration must be from 1 to 600 minutes.');
  }
  if (!Array.isArray(questions) || !questions.length || questions.length > 200) {
    throw httpError(400, 'An assessment must contain between 1 and 200 questions.');
  }
  for (const question of questions) {
    if (!question?.id || !question?.text || !Array.isArray(question.options)
      || !Array.isArray(question.correctOptions) || !question.correctOptions.length) {
      throw httpError(400, 'Each question needs an ID, text, options, and at least one correct option.');
    }
    if (question.options.some((option) => !option?.id || !option?.text)) {
      throw httpError(400, 'Each answer option needs an ID and text.');
    }
    const optionIds = question.options.map((option) => String(option.id));
    if (new Set(optionIds).size !== optionIds.length
      || new Set(question.correctOptions.map(String)).size !== question.correctOptions.length) {
      throw httpError(400, 'Question and correct option IDs must be unique.');
    }
    if (!question.correctOptions.every((id) => optionIds.includes(String(id)))) {
      throw httpError(400, 'Correct options must reference options in their question.');
    }
  }
  const { rows } = await query(
    `INSERT INTO assessments (title, description, duration_minutes, questions)
     VALUES ($1, $2, $3, $4) RETURNING id, title, description,
       duration_minutes AS "durationMinutes", status`,
    [title, description, durationMinutes, JSON.stringify(questions)]
  );
  await writeActivity('Assessment created', title, 'ASSESSMENT');
  res.status(201).json(rows[0]);
});

api.post('/admin/learning-resources', requireAuth, requireRole('ADMIN'), async (req, res) => {
  const title = requiredText(req.body?.title, 'Resource title');
  const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
  const skillName = typeof req.body?.skillName === 'string' ? req.body.skillName.trim() : '';
  const type = requiredText(req.body?.type, 'Resource type', 80);
  const difficulty = req.body?.difficulty;
  const url = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
  const estimatedMinutes = req.body?.estimatedMinutes == null ? null : Number(req.body.estimatedMinutes);
  if (!['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].includes(difficulty)) {
    throw httpError(400, 'Resource difficulty is invalid.');
  }
  if (url && !/^https?:\/\//i.test(url)) throw httpError(400, 'Resource URL must use HTTP or HTTPS.');
  if (estimatedMinutes != null && (!Number.isInteger(estimatedMinutes) || estimatedMinutes < 1)) {
    throw httpError(400, 'Estimated minutes must be a positive whole number.');
  }
  const { rows } = await query(
    `INSERT INTO learning_resources
       (title, description, skill_name, type, difficulty, url, estimated_minutes)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id, title, description, skill_name AS "skillName", type, difficulty, url,
       estimated_minutes AS "estimatedMinutes"`,
    [title, description, skillName, type, difficulty, url, estimatedMinutes]
  );
  res.status(201).json(rows[0]);
});

api.get('/admin/readiness', requireAuth, requireRole('ADMIN'), async (req, res) => {
  res.json(await listAssociates(req.query));
});

api.get('/associate/dashboard', requireAuth, requireRole('ASSOCIATE'), async (req, res) => {
  const readiness = await readinessFor(req.user.id);
  const { rows } = await query(
    `SELECT
       (SELECT count(*) FROM assessment_attempts WHERE user_id = $1 AND status = 'COMPLETED')::int AS "completedAssessments",
       (SELECT count(*) FROM learning_progress WHERE user_id = $1 AND status = 'COMPLETED')::int AS "completedResources",
       (SELECT count(*) FROM learning_progress WHERE user_id = $1 AND status <> 'COMPLETED')::int AS "inProgressResources",
       (SELECT count(*) FROM account_skill_requirements r
        LEFT JOIN associate_skills s ON s.user_id = $1 AND lower(s.skill_name) = lower(r.skill_name)
        WHERE r.account_id = $2 AND coalesce(s.verified_level, s.self_assessed_level, 0) < r.required_level)::int AS "skillGaps"
     `,
    [req.user.id, req.user.account_id]
  );
  res.json({ ...rows[0], ...readiness });
});

api.get('/associate/profile', requireAuth, requireRole('ASSOCIATE'), async (req, res) => {
  const { rows } = await query(
    `SELECT u.id, u.full_name AS "fullName", u.full_name AS name, u.email, u.phone,
            a.name AS "accountName", t.full_name AS "trainerName"
     FROM users u LEFT JOIN client_accounts a ON a.id = u.account_id
     LEFT JOIN users t ON t.id = u.trainer_id WHERE u.id = $1`,
    [req.user.id]
  );
  const profile = rows[0];
  const missingFields = ['phone', 'accountName'].filter((field) => !profile[field]);
  profile.missingFields = missingFields;
  profile.completionPercent = Math.round(((2 - missingFields.length) / 2) * 100);
  res.json(profile);
});

api.put('/associate/profile', requireAuth, requireRole('ASSOCIATE'), async (req, res) => {
  const fullName = requiredText(req.body?.fullName, 'Full name');
  const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
  if (phone && !/^[+\d\s()-]{7,20}$/.test(phone)) throw httpError(400, 'Enter a valid phone number.');
  const { rows } = await query(
    `UPDATE users SET full_name = $1, phone = $2, updated_at = now()
     WHERE id = $3 RETURNING id, full_name AS "fullName", full_name AS name, email, phone`,
    [fullName, phone, req.user.id]
  );
  res.json(rows[0]);
});

api.get('/associate/skills', requireAuth, requireRole('ASSOCIATE'), async (req, res) => {
  const { rows: profile } = await query(
    `SELECT a.name AS "accountName" FROM users u
     LEFT JOIN client_accounts a ON a.id = u.account_id WHERE u.id = $1`,
    [req.user.id]
  );
  const { rows } = await query(
    `SELECT coalesce(s.id, r.id) AS id, r.skill_name AS "skillName",
            r.required_level AS "requiredLevel", r.is_critical AS "isCritical",
            s.verified_level AS "verifiedLevel", s.self_assessed_level AS "selfAssessedLevel",
            coalesce(s.verified_level, s.self_assessed_level) AS "currentLevel"
     FROM users u JOIN account_skill_requirements r ON r.account_id = u.account_id
     LEFT JOIN associate_skills s ON s.user_id = u.id AND lower(s.skill_name) = lower(r.skill_name)
     WHERE u.id = $1 ORDER BY r.skill_name`,
    [req.user.id]
  );
  res.json({ accountName: profile[0]?.accountName || null, skills: rows });
});

api.patch('/associate/skills/:id', requireAuth, requireRole('ASSOCIATE'), async (req, res) => {
  const level = Number(req.body?.selfAssessedLevel);
  if (!Number.isInteger(level) || level < 1 || level > 5) {
    throw httpError(400, 'Self-assessed level must be an integer from 1 to 5.');
  }
  const { rows } = await query(
    `INSERT INTO associate_skills (user_id, skill_name, self_assessed_level)
     SELECT $1, r.skill_name, $3
     FROM users u JOIN account_skill_requirements r ON r.account_id = u.account_id
     WHERE u.id = $1 AND r.id = $2
     ON CONFLICT (user_id, skill_name)
     DO UPDATE SET self_assessed_level = EXCLUDED.self_assessed_level
     RETURNING id, skill_name AS "skillName", self_assessed_level AS "selfAssessedLevel"`,
    [req.user.id, req.params.id, level]
  );
  if (!rows.length) throw httpError(404, 'Assigned skill was not found.');
  res.json(rows[0]);
});

api.get('/associate/skill-gaps', requireAuth, requireRole('ASSOCIATE'), async (req, res) => {
  const { rows } = await query(
    `SELECT r.id, r.skill_name AS "skillName", r.required_level AS "requiredLevel",
            r.is_critical AS "isCritical",
            coalesce(s.verified_level, s.self_assessed_level) AS "currentLevel",
            greatest(r.required_level - coalesce(s.verified_level, s.self_assessed_level, 0), 0) AS "gap"
     FROM users u JOIN account_skill_requirements r ON r.account_id = u.account_id
     LEFT JOIN associate_skills s ON s.user_id = u.id AND lower(s.skill_name) = lower(r.skill_name)
     WHERE u.id = $1 AND coalesce(s.verified_level, s.self_assessed_level, 0) < r.required_level
     ORDER BY r.is_critical DESC, r.skill_name`,
    [req.user.id]
  );
  res.json(rows);
});

api.get('/associate/assessments', requireAuth, requireRole('ASSOCIATE'), async (req, res) => {
  const search = typeof req.query.search === 'string' ? `%${req.query.search.trim()}%` : '%%';
  const status = typeof req.query.status === 'string' ? req.query.status.trim().toUpperCase() : '';
  const { rows } = await query(
    `SELECT a.id, a.title, a.description, a.duration_minutes AS "durationMinutes",
            CASE WHEN latest.status = 'COMPLETED' THEN 'COMPLETED' ELSE 'PENDING' END AS status,
            latest.score_percent AS "scorePercent"
     FROM assessments a
     LEFT JOIN LATERAL (
       SELECT status, score_percent FROM assessment_attempts at
       WHERE at.assessment_id = a.id AND at.user_id = $1 ORDER BY started_at DESC LIMIT 1
     ) latest ON true
     WHERE a.status = 'ACTIVE' AND (a.title ILIKE $2 OR a.description ILIKE $2)
       AND ($3 = '' OR ($3 = 'COMPLETED' AND latest.status = 'COMPLETED')
                    OR ($3 = 'PENDING' AND coalesce(latest.status, 'PENDING') <> 'COMPLETED'))
     ORDER BY a.created_at DESC`,
    [req.user.id, search, status]
  );
  res.json(rows);
});

api.get('/associate/assessments/:id', requireAuth, requireRole('ASSOCIATE'), async (req, res) => {
  const { rows } = await query(
    `SELECT id, title, description, duration_minutes AS "durationMinutes"
     FROM assessments WHERE id = $1 AND status = 'ACTIVE'`,
    [req.params.id]
  );
  if (!rows.length) throw httpError(404, 'Assessment was not found.');
  res.json(rows[0]);
});

api.post('/associate/assessments/:id/attempts', requireAuth, requireRole('ASSOCIATE'), async (req, res) => {
  const { rows: assessmentRows } = await query(
    `SELECT id, title, duration_minutes AS "durationMinutes", questions
     FROM assessments WHERE id = $1 AND status = 'ACTIVE'`,
    [req.params.id]
  );
  if (!assessmentRows.length) throw httpError(404, 'Assessment was not found.');
  const assessment = assessmentRows[0];
  const { rows } = await query(
    'INSERT INTO assessment_attempts (assessment_id, user_id) VALUES ($1, $2) RETURNING id',
    [assessment.id, req.user.id]
  );
  const questions = assessment.questions.map((question) => ({
    id: String(question.id),
    text: question.text,
    multipleSelect: Boolean(question.multipleSelect),
    options: (Array.isArray(question.options) ? question.options : []).map((option) => ({
      id: String(option.id),
      text: option.text,
    })),
  }));
  res.status(201).json({
    attemptId: rows[0].id,
    title: assessment.title,
    durationMinutes: assessment.durationMinutes,
    questions,
  });
});

api.post('/associate/assessments/:id/submit', requireAuth, requireRole('ASSOCIATE'), async (req, res) => {
  const attemptId = req.body?.attemptId;
  if (typeof attemptId !== 'string') throw httpError(400, 'Attempt ID is required.');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await client.query(
      `SELECT at.id, at.status, a.questions FROM assessment_attempts at
       JOIN assessments a ON a.id = at.assessment_id
       WHERE at.id = $1 AND at.assessment_id = $2 AND at.user_id = $3 FOR UPDATE`,
      [attemptId, req.params.id, req.user.id]
    );
    if (!result.rowCount) throw httpError(404, 'Assessment attempt was not found.');
    if (result.rows[0].status !== 'IN_PROGRESS') throw httpError(400, 'This assessment attempt is already submitted.');
    const questions = result.rows[0].questions;
    const answers = req.body?.answers;
    if (!Array.isArray(answers) || answers.length > questions.length
      || answers.some((answer) => typeof answer?.questionId !== 'string'
        || !Array.isArray(answer.selectedOptions)
        || answer.selectedOptions.some((option) => typeof option !== 'string'))) {
      throw httpError(400, 'Answers must contain valid question IDs and selected option IDs.');
    }
    const questionIds = new Set(questions.map((question) => String(question.id)));
    const answerIds = answers.map((answer) => answer.questionId);
    if (answerIds.some((id) => !questionIds.has(id)) || new Set(answerIds).size !== answerIds.length) {
      throw httpError(400, 'Answers must refer to a question in this assessment only once.');
    }

    const { correctAnswers, totalQuestions, scorePercent } =
      calculateAssessmentScore(questions, answers);
    await client.query(
      `UPDATE assessment_attempts
       SET answers = $1, score_percent = $2, status = 'COMPLETED', completed_at = now()
       WHERE id = $3`,
      [JSON.stringify(req.body.answers), scorePercent, attemptId]
    );
    await client.query('COMMIT');
    res.json({
      attemptId,
      scorePercent,
      recommendation: scorePercent == null ? null
        : scorePercent < 60 ? 'Topic revision'
          : scorePercent <= 75 ? 'Practice questions' : 'Advanced exercises',
      correctAnswers,
      totalQuestions,
    });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
});

api.get('/associate/assessments/:id/result', requireAuth, requireRole('ASSOCIATE'), async (req, res) => {
  const { rows } = await query(
    `SELECT at.id AS "attemptId", at.score_percent AS "scorePercent",
            at.completed_at AS "completedAt", a.title,
            CASE WHEN at.score_percent < 60 THEN 'Topic revision'
                 WHEN at.score_percent <= 75 THEN 'Practice questions'
                 ELSE 'Advanced exercises' END AS recommendation
     FROM assessment_attempts at JOIN assessments a ON a.id = at.assessment_id
     WHERE at.assessment_id = $1 AND at.user_id = $2 AND at.status = 'COMPLETED'
     ORDER BY at.completed_at DESC LIMIT 1`,
    [req.params.id, req.user.id]
  );
  if (!rows.length) throw httpError(404, 'No completed result was found for this assessment.');
  res.json(rows[0]);
});

api.get('/associate/learning/recommendations', requireAuth, requireRole('ASSOCIATE'), async (req, res) => {
  const search = typeof req.query.search === 'string' ? `%${req.query.search.trim()}%` : '%%';
  const difficulty = typeof req.query.difficulty === 'string' ? req.query.difficulty.trim().toUpperCase() : '';
  const type = typeof req.query.type === 'string' ? req.query.type.trim() : '';
  const { rows } = await query(
    `SELECT id, title, description, skill_name AS "skillName", type, difficulty, url,
            estimated_minutes AS "estimatedMinutes"
     FROM learning_resources
     WHERE status = 'ACTIVE' AND (title ILIKE $1 OR skill_name ILIKE $1 OR description ILIKE $1)
       AND ($2 = '' OR difficulty = $2) AND ($3 = '' OR type = $3)
     ORDER BY title`,
    [search, difficulty, type]
  );
  res.json(rows);
});

api.get('/associate/learning/progress', requireAuth, requireRole('ASSOCIATE'), async (req, res) => {
  const { rows } = await query(
    `SELECT r.id, r.title, r.skill_name AS "skillName", r.type, r.url,
            r.estimated_minutes AS "estimatedMinutes",
            coalesce(p.status, 'NOT_STARTED') AS status, p.updated_at AS "updatedAt"
     FROM learning_resources r
     LEFT JOIN learning_progress p ON p.resource_id = r.id AND p.user_id = $1
     WHERE r.status = 'ACTIVE' ORDER BY r.title`,
    [req.user.id]
  );
  res.json(rows);
});

api.patch('/associate/learning/progress/:id', requireAuth, requireRole('ASSOCIATE'), async (req, res) => {
  const status = req.body?.status;
  if (!['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED'].includes(status)) {
    throw httpError(400, 'Progress status is invalid.');
  }
  const { rows } = await query(
    `INSERT INTO learning_progress (user_id, resource_id, status)
     SELECT $1, id, $3 FROM learning_resources WHERE id = $2 AND status = 'ACTIVE'
     ON CONFLICT (user_id, resource_id) DO UPDATE SET status = EXCLUDED.status, updated_at = now()
     RETURNING resource_id AS id, status, updated_at AS "updatedAt"`,
    [req.user.id, req.params.id, status]
  );
  if (!rows.length) throw httpError(404, 'Learning resource was not found.');
  res.json(rows[0]);
});

api.get('/trainer/dashboard', requireAuth, requireRole('TRAINER'), async (req, res) => {
  const { rows } = await query(
    `SELECT
       (SELECT count(*) FROM users WHERE role = 'ASSOCIATE' AND trainer_id = $1)::int AS "assignedAssociates",
       (SELECT count(*) FROM interviews WHERE trainer_id = $1 AND status = 'PENDING')::int AS "pendingInterviews",
       (SELECT count(*) FROM interviews WHERE trainer_id = $1 AND status = 'COMPLETED')::int AS "completedInterviews",
       (SELECT count(*) FROM interviews i LEFT JOIN interview_evaluations e ON e.interview_id = i.id
        WHERE i.trainer_id = $1 AND i.status = 'COMPLETED' AND e.id IS NULL)::int AS "pendingEvaluations"`,
    [req.user.id]
  );
  res.json(rows[0]);
});

api.get('/trainer/associates', requireAuth, requireRole('TRAINER'), async (req, res) => {
  const associates = await listAssociates({
    search: typeof req.query.search === 'string' ? req.query.search : '',
  });
  res.json(associates.filter((associate) => associate.trainer_id === req.user.id));
});

api.get('/trainer/interviews', requireAuth, requireRole('TRAINER'), async (req, res) => {
  res.json(await listInterviews(req));
});

api.post('/trainer/interviews', requireAuth, requireRole('TRAINER'), async (req, res) => {
  const associateId = requiredText(req.body?.associateId, 'Associate ID', 80);
  const scheduledAt = new Date(req.body?.scheduledAt);
  if (Number.isNaN(scheduledAt.getTime())) throw httpError(400, 'A valid interview date and time are required.');
  const interviewType = req.body?.interviewType;
  if (!['TECHNICAL', 'SYSTEM_DESIGN', 'BEHAVIORAL', 'CLIENT_MOCK'].includes(interviewType)) {
    throw httpError(400, 'Interview type is invalid.');
  }
  const { rows: associateRows } = await query(
    `SELECT id FROM users WHERE id = $1 AND role = 'ASSOCIATE' AND status = 'ACTIVE'
     AND trainer_id = $2`,
    [associateId, req.user.id]
  );
  if (!associateRows.length) throw httpError(404, 'Assigned associate was not found.');
  const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim() : '';
  const { rows } = await query(
    `INSERT INTO interviews (trainer_id, associate_id, scheduled_at, interview_type, notes)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, associate_id AS "associateId", scheduled_at AS "scheduledAt",
               interview_type AS "interviewType", notes, status`,
    [req.user.id, associateId, scheduledAt, interviewType, notes]
  );
  await writeActivity('Mock interview scheduled', `Interview for associate ${associateId}`, 'INTERVIEW');
  res.status(201).json(rows[0]);
});

api.put('/trainer/interviews/:id', requireAuth, requireRole('TRAINER'), async (req, res) => {
  const scheduledAt = new Date(req.body?.scheduledAt);
  if (Number.isNaN(scheduledAt.getTime())) throw httpError(400, 'A valid interview date and time are required.');
  const interviewType = req.body?.interviewType;
  if (!['TECHNICAL', 'SYSTEM_DESIGN', 'BEHAVIORAL', 'CLIENT_MOCK'].includes(interviewType)) {
    throw httpError(400, 'Interview type is invalid.');
  }
  const { rows } = await query(
    `UPDATE interviews SET scheduled_at = $1, interview_type = $2,
       notes = $3 WHERE id = $4 AND trainer_id = $5 AND status = 'PENDING'
     RETURNING id, associate_id AS "associateId", scheduled_at AS "scheduledAt",
               interview_type AS "interviewType", notes, status`,
    [scheduledAt, interviewType, String(req.body?.notes || '').trim(), req.params.id, req.user.id]
  );
  if (!rows.length) throw httpError(404, 'Pending interview was not found.');
  res.json(rows[0]);
});

api.patch('/trainer/interviews/:id/cancel', requireAuth, requireRole('TRAINER'), async (req, res) => {
  const { rows } = await query(
    `UPDATE interviews SET status = 'CANCELLED'
     WHERE id = $1 AND trainer_id = $2 AND status = 'PENDING' RETURNING id, status`,
    [req.params.id, req.user.id]
  );
  if (!rows.length) throw httpError(404, 'Pending interview was not found.');
  res.json(rows[0]);
});

api.get('/trainer/evaluations', requireAuth, requireRole('TRAINER'), async (req, res) => {
  const { rows } = await query(
    `SELECT i.id AS "interviewId", i.associate_id AS "associateId", u.full_name AS "associateName",
            i.scheduled_at AS "scheduledAt", i.interview_type AS "interviewType"
     FROM interviews i JOIN users u ON u.id = i.associate_id
     LEFT JOIN interview_evaluations e ON e.interview_id = i.id
     WHERE i.trainer_id = $1 AND i.status = 'PENDING' AND e.id IS NULL
     ORDER BY i.scheduled_at`,
    [req.user.id]
  );
  res.json(rows);
});

api.post('/trainer/evaluations/:interviewId', requireAuth, requireRole('TRAINER'), async (req, res) => {
  const interviewId = req.params.interviewId;
  const feedback = requiredText(req.body?.feedback, 'Feedback', 5000);
  const ratings = ['technicalRating', 'communicationRating', 'problemSolvingRating', 'overallRating']
    .map((key) => {
      if (req.body[key] == null || req.body[key] === '') return null;
      const value = Number(req.body[key]);
      if (!Number.isFinite(value) || value < 1 || value > 5) {
        throw httpError(400, 'Ratings must be numbers from 1 to 5.');
      }
      return value;
    });
  const textFields = ['strengths', 'improvements'].map((key) =>
    typeof req.body[key] === 'string' ? req.body[key].trim() : ''
  );
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const interview = await client.query(
      `SELECT id, associate_id FROM interviews
       WHERE id = $1 AND trainer_id = $2 AND status = 'PENDING' FOR UPDATE`,
      [interviewId, req.user.id]
    );
    if (!interview.rowCount) throw httpError(404, 'Pending interview was not found.');
    const { rows } = await client.query(
      `INSERT INTO interview_evaluations
         (interview_id, technical_rating, communication_rating, problem_solving_rating,
          overall_rating, strengths, improvements, feedback)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, interview_id AS "interviewId", overall_rating AS "overallRating", feedback`,
      [interviewId, ...ratings, ...textFields, feedback]
    );
    await client.query("UPDATE interviews SET status = 'COMPLETED' WHERE id = $1", [interviewId]);
    await client.query('COMMIT');
    await writeActivity('Interview evaluation submitted', `Interview ${interviewId}`, 'EVALUATION');
    res.status(201).json(rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
});

api.get('/trainer/history', requireAuth, requireRole('TRAINER'), async (req, res) => {
  res.json(await listInterviews(req, { history: true }));
});

api.get('/associate/readiness', requireAuth, requireRole('ASSOCIATE', 'TRAINER'), async (req, res) => {
  const associateId = req.user.role === 'ASSOCIATE'
    ? req.user.id
    : (typeof req.query.associateId === 'string' ? req.query.associateId : '');
  if (!associateId) throw httpError(400, 'Associate ID is required.');
  if (req.user.role === 'TRAINER') {
    const assigned = await query(
      "SELECT id FROM users WHERE id = $1 AND role = 'ASSOCIATE' AND trainer_id = $2",
      [associateId, req.user.id]
    );
    if (!assigned.rowCount) throw httpError(404, 'Assigned associate was not found.');
  }
  const { rows } = await query(
    `SELECT u.full_name AS "associateName", a.name AS "accountName"
     FROM users u LEFT JOIN client_accounts a ON a.id = u.account_id
     WHERE u.id = $1 AND u.role = 'ASSOCIATE'`,
    [associateId]
  );
  if (!rows.length) throw httpError(404, 'Associate was not found.');
  const readiness = await readinessFor(associateId);
  const { rows: gapRows } = await query(
    `SELECT r.skill_name, r.is_critical
     FROM users u JOIN account_skill_requirements r ON r.account_id = u.account_id
     LEFT JOIN associate_skills s ON s.user_id = u.id AND lower(s.skill_name) = lower(r.skill_name)
     WHERE u.id = $1 AND coalesce(s.verified_level, s.self_assessed_level, 0) < r.required_level`,
    [associateId]
  );
  res.json({
    ...rows[0],
    ...readiness,
    passMark: 75,
    criticalGaps: gapRows.filter((gap) => gap.is_critical).map((gap) => gap.skill_name),
    skillGaps: gapRows.map((gap) => gap.skill_name),
  });
});

app.use('/api', api);
app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch {
    res.status(503).json({ status: 'error', database: 'unavailable' });
  }
});

app.use((req, res) => res.status(404).json({ message: 'The requested resource was not found.' }));
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.code === '23505') {
    return res.status(409).json({ message: 'A record with the provided unique value already exists.' });
  }
  if (error.code === '23503' || error.code === '22P02' || error.code === '23514') {
    return res.status(400).json({ message: 'Please check the provided values and try again.' });
  }
  const status = Number.isInteger(error.status) ? error.status : 500;
  if (status >= 500) console.error('API request failed:', error.message);
  return res.status(status).json({
    message: status >= 500 ? 'A server error occurred. Please try again later.' : error.message,
  });
});

export function createApp() {
  return app;
}

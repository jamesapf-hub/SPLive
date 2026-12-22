import { createRosterVault, type RosterNameMap } from "../../src/school/cryptoVault";
import { generateUniqueHandles } from "../../src/school/handleGenerator";
import {
  SERVER_PBKDF2_ITERATIONS,
  generateRandomPicturePin,
  generateRandomWordPin,
  hashSecret,
} from "./crypto";
import {
  DPA_CURRENT_VERSION,
  countTable,
  ensureSchema,
  noStoreJson,
  readJsonBody,
  setMeta,
  writeSchoolAudit,
  type SqlAdapter,
} from "./tenantSchema";

export interface DemoSeedResult {
  adminLogin: { email: string; password: string; role: "admin" };
  teacherLogin: { email: string; password: string; role: "teacher"; classLabel: string };
  vaultPassphrase: string;
  recoveryKey: string;
  samplePupil: {
    displayName: string;
    classLabel: string;
    handle: string;
    pinType: "picture" | "word";
    pin: string;
  };
  counts: { classes: number; pupils: number; batches: number };
}

interface DemoSkillPlan {
  subject: "maths" | "words" | "phonics" | "gps" | "reading" | "mtc" | "blast";
  skillId: string;
  mode: "practice" | "check" | "blast";
  questions: number;
  baseAccuracy: number;
}

const FICTIONAL_NAMES: readonly string[] = [
  "Oliver B.",
  "Amelia K.",
  "Noah P.",
  "Isla M.",
  "George T.",
  "Freya H.",
  "Arthur W.",
  "Poppy D.",
  "Leo R.",
  "Grace S.",
  "Oscar N.",
  "Evie L.",
  "Harry C.",
  "Maya G.",
  "Theo J.",
  "Willow F.",
  "Archie V.",
  "Sofia E.",
  "Alfie R.",
  "Ruby A.",
  "Henry D.",
  "Chloe B.",
  "Freddie K.",
  "Lily W.",
];

const Y2_SKILLS: readonly DemoSkillPlan[] = [
  { subject: "phonics", skillId: "phonics.phase_5", mode: "practice", questions: 10, baseAccuracy: 0.84 },
  { subject: "words", skillId: "words.y2.cew", mode: "practice", questions: 10, baseAccuracy: 0.68 },
  { subject: "maths", skillId: "maths.y2.addition", mode: "practice", questions: 10, baseAccuracy: 0.82 },
  { subject: "maths", skillId: "maths.y2.money", mode: "check", questions: 8, baseAccuracy: 0.48 },
  { subject: "blast", skillId: "blast.y2.daily", mode: "blast", questions: 12, baseAccuracy: 0.72 },
];

const Y4_SKILLS: readonly DemoSkillPlan[] = [
  { subject: "mtc", skillId: "mtc.table.6", mode: "practice", questions: 12, baseAccuracy: 0.88 },
  { subject: "mtc", skillId: "mtc.table.7", mode: "practice", questions: 12, baseAccuracy: 0.66 },
  { subject: "mtc", skillId: "mtc.table.8", mode: "check", questions: 12, baseAccuracy: 0.46 },
  { subject: "maths", skillId: "maths.y4.fractions", mode: "check", questions: 10, baseAccuracy: 0.49 },
  { subject: "words", skillId: "words.y4.statutory", mode: "practice", questions: 10, baseAccuracy: 0.71 },
  { subject: "reading", skillId: "reading.inference", mode: "practice", questions: 6, baseAccuracy: 0.78 },
  { subject: "blast", skillId: "blast.y4.daily", mode: "blast", questions: 12, baseAccuracy: 0.74 },
];

const Y6_SKILLS: readonly DemoSkillPlan[] = [
  { subject: "gps", skillId: "gps.y6.punctuation", mode: "practice", questions: 10, baseAccuracy: 0.81 },
  { subject: "gps", skillId: "gps.y6.word_classes", mode: "check", questions: 10, baseAccuracy: 0.64 },
  { subject: "maths", skillId: "maths.y6.fractions", mode: "practice", questions: 10, baseAccuracy: 0.76 },
  { subject: "maths", skillId: "maths.y6.percentages", mode: "check", questions: 10, baseAccuracy: 0.45 },
  { subject: "reading", skillId: "reading.retrieval", mode: "practice", questions: 8, baseAccuracy: 0.86 },
  { subject: "blast", skillId: "blast.y6.daily", mode: "blast", questions: 12, baseAccuracy: 0.73 },
];

const PASS_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

function randomChars(length: number): string {
  const buf = new Uint8Array(length);
  crypto.getRandomValues(buf);
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += PASS_ALPHABET[buf[i] % PASS_ALPHABET.length];
  }
  return out;
}

function randomUint32(): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0];
}

function currentAcademicYear(): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const start = now.getUTCMonth() >= 8 ? year : year - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

export async function handleSeedDemoRequest(
  request: Request,
  sql: SqlAdapter,
  opts: { pbkdf2Iterations?: number } = {}
): Promise<Response> {
  ensureSchema(sql);

  const existingCount =
    countTable(sql, "SELECT COUNT(*) AS cnt FROM classes") +
    countTable(sql, "SELECT COUNT(*) AS cnt FROM pupils") +
    countTable(sql, "SELECT COUNT(*) AS cnt FROM staff_users");

  if (existingCount > 0) {
    return noStoreJson(
      {
        error:
          "School already contains data. Demo data can only be loaded into a brand-new Pilot school.",
      },
      409
    );
  }

  const body = await readJsonBody<{ actorEmail?: unknown }>(request);
  const actorEmail =
    body && typeof body.actorEmail === "string" && body.actorEmail.trim()
      ? body.actorEmail.trim().toLowerCase()
      : "operator";

  const now = Date.now();
  const staffIters = Math.min(
    Math.max(Math.trunc(opts.pbkdf2Iterations ?? SERVER_PBKDF2_ITERATIONS), 1000),
    SERVER_PBKDF2_ITERATIONS
  );
  const pupilIters = Math.min(staffIters, 10_000);
  const academicYear = currentAcademicYear();

  const adminEmail = "headteacher@demo-school.example";
  const teacherEmail = "year4.teacher@demo-school.example";
  const adminPassword = `Pilot-${randomChars(4)}-${randomChars(4)}-${randomChars(4)}`;
  const teacherPassword = `Class-${randomChars(4)}-${randomChars(4)}-${randomChars(4)}`;
  const vaultPassphrase = `PilotVault-${randomChars(4)}-${randomChars(4)}`;

  // Accept DPA metadata for the pilot sandbox.
  setMeta(sql, "dpa_version", DPA_CURRENT_VERSION);
  setMeta(sql, "dpa_accepted_at", String(now));
  setMeta(sql, "dpa_accepted_by", adminEmail);

  // Create 3 classes: Y2 Willow, Y4 Oak, Y6 Birch.
  const classDefs: Array<{
    id: string;
    label: string;
    yearGroup: number;
    pinType: "picture" | "word";
    skills: readonly DemoSkillPlan[];
  }> = [
    { id: crypto.randomUUID(), label: "Y2 Willow", yearGroup: 2, pinType: "picture", skills: Y2_SKILLS },
    { id: crypto.randomUUID(), label: "Y4 Oak", yearGroup: 4, pinType: "picture", skills: Y4_SKILLS },
    { id: crypto.randomUUID(), label: "Y6 Birch", yearGroup: 6, pinType: "word", skills: Y6_SKILLS },
  ];

  for (const cls of classDefs) {
    sql.exec(
      "INSERT INTO classes (id, label, year_group, academic_year, archived, created_at) VALUES (?, ?, ?, ?, 0, ?)",
      cls.id,
      cls.label,
      cls.yearGroup,
      academicYear,
      now
    );
  }

  // Create 2 demo staff accounts (1 school admin + 1 Y4-scoped teacher).
  const [adminHash, teacherHash] = await Promise.all([
    hashSecret(adminPassword, staffIters),
    hashSecret(teacherPassword, staffIters),
  ]);
  const adminId = crypto.randomUUID();
  const teacherId = crypto.randomUUID();

  sql.exec(
    `INSERT INTO staff_users (id, email, role, auth_method, password_hash, totp_secret, mfa_enabled, active, created_at, last_login_at)
     VALUES (?, ?, 'admin', 'local', ?, NULL, 0, 1, ?, NULL)`,
    adminId,
    adminEmail,
    adminHash,
    now
  );
  sql.exec(
    `INSERT INTO staff_users (id, email, role, auth_method, password_hash, totp_secret, mfa_enabled, active, created_at, last_login_at)
     VALUES (?, ?, 'teacher', 'local', ?, NULL, 0, 1, ?, NULL)`,
    teacherId,
    teacherEmail,
    teacherHash,
    now
  );
  sql.exec(
    "INSERT INTO staff_classes (staff_id, class_id) VALUES (?, ?)",
    teacherId,
    classDefs[1].id
  );

  // Create 24 fictional pupils (8 per class) + E2EE Name Vault.
  const handles = generateUniqueHandles(FICTIONAL_NAMES.length, new Set());
  const nameMap: RosterNameMap = {};
  const pupilMeta: Array<{
    id: string;
    classId: string;
    yearGroup: number;
    skills: readonly DemoSkillPlan[];
    abilityOffset: number;
  }> = [];
  let samplePupil: DemoSeedResult["samplePupil"] | null = null;

  for (let i = 0; i < FICTIONAL_NAMES.length; i += 1) {
    const classIdx = Math.floor(i / 8);
    const cls = classDefs[classIdx];
    const pupilId = crypto.randomUUID();
    const handle = handles[i];
    const displayName = FICTIONAL_NAMES[i];
    const pin = cls.pinType === "picture" ? generateRandomPicturePin() : generateRandomWordPin();
    const pinHash = await hashSecret(pin, pupilIters);

    sql.exec(
      `INSERT INTO pupils (id, handle, class_id, year_group, pin_type, pin_hash, active, failed_attempts, locked_until, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, 0, 0, ?)`,
      pupilId,
      handle,
      cls.id,
      cls.yearGroup,
      cls.pinType,
      pinHash,
      now
    );

    nameMap[pupilId] = displayName;
    // Spread pupils across realistic ability levels (-0.18 to +0.16).
    const abilityOffset = ((i % 8) - 3.5) * 0.045;
    pupilMeta.push({
      id: pupilId,
      classId: cls.id,
      yearGroup: cls.yearGroup,
      skills: cls.skills,
      abilityOffset,
    });

    // Pick the first Y4 Oak pupil as the shareable sample child login.
    if (classIdx === 1 && !samplePupil) {
      samplePupil = {
        displayName,
        classLabel: cls.label,
        handle,
        pinType: cls.pinType,
        pin,
      };
    }
  }

  const { payload: vaultPayload, recoveryKey } = await createRosterVault(
    vaultPassphrase,
    nameMap,
    { iterations: staffIters }
  );
  sql.exec(
    `INSERT INTO roster_vault (id, version, payload_json, updated_at, updated_by)
     VALUES (1, 1, ?, ?, ?)`,
    JSON.stringify(vaultPayload),
    now,
    adminEmail
  );

  // Seed 14 days of realistic practice batches across all 24 pupils.
  let batchCount = 0;
  for (let pIdx = 0; pIdx < pupilMeta.length; pIdx += 1) {
    const pupil = pupilMeta[pIdx];
    for (let sIdx = 0; sIdx < pupil.skills.length; sIdx += 1) {
      const skill = pupil.skills[sIdx];
      // 2–3 batches per skill spread across days 0..13 so heatmaps classify cleanly.
      const roundsForSkill = sIdx < 4 ? 3 : 2;
      for (let r = 0; r < roundsForSkill; r += 1) {
        const dayOffset =
          r === 0 && pIdx % 3 === 0 ? 0 : Math.min(13, r * 4 + ((pIdx + sIdx) % 4));
        const hourOffsetMs = (2 + ((pIdx + r) % 6)) * 60 * 60_000;
        const createdAt = Math.min(now - 60_000, now - dayOffset * 86_400_000 - hourOffsetMs);
        const context = (pIdx + sIdx + r) % 10 < 7 ? "school" : "home";
        const jitter = ((randomUint32() % 21) - 10) / 100;
        const pct = Math.min(1, Math.max(0.15, skill.baseAccuracy + pupil.abilityOffset + jitter));
        const total = skill.questions;
        const correct = Math.min(total, Math.max(0, Math.round(total * pct)));
        const avgMs = skill.subject === "mtc" ? 1800 + (randomUint32() % 2600) : null;

        sql.exec(
          `INSERT INTO attempt_batches (idempotency_key, pupil_id, subject, year_group, skill_id, mode, correct, total, avg_ms, context, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          `demo-${pIdx}-${sIdx}-${r}-${crypto.randomUUID().slice(0, 8)}`,
          pupil.id,
          skill.subject,
          pupil.yearGroup,
          skill.skillId,
          skill.mode,
          correct,
          total,
          avgMs,
          context,
          createdAt
        );
        batchCount += 1;
      }
    }
  }

  writeSchoolAudit(sql, actorEmail, "support", "seed_demo", {
    classes: classDefs.length,
    pupils: pupilMeta.length,
    batches: batchCount,
  });

  const result: DemoSeedResult = {
    adminLogin: { email: adminEmail, password: adminPassword, role: "admin" },
    teacherLogin: {
      email: teacherEmail,
      password: teacherPassword,
      role: "teacher",
      classLabel: classDefs[1].label,
    },
    vaultPassphrase,
    recoveryKey,
    samplePupil: samplePupil!,
    counts: {
      classes: classDefs.length,
      pupils: pupilMeta.length,
      batches: batchCount,
    },
  };

  return noStoreJson(result, 201);
}

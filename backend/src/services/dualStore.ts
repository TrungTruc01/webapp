import fs from 'fs';
import path from 'path';
import { query } from '../config/db';
import { getAdminFirestore } from '../utils';

type FirestoreOperation = () => Promise<void>;
type MySQLOperation = () => Promise<void>;

interface ReplicationTask {
  id: string;
  createdAt: string;
  attempts: number;
  maxAttempts: number;
  firestore?: {
    description: string;
  };
  mysql?: {
    description: string;
  };
  run: {
    firestore?: string; // serialized key for idempotency
    mysql?: string;     // serialized key for idempotency
  };
}

const QUEUE_FILE = path.join(process.cwd(), 'backend', 'replication-queue.json');
const RETRY_INTERVAL_MS = 15_000;

function readQueue(): ReplicationTask[] {
  try {
    if (!fs.existsSync(QUEUE_FILE)) return [];
    const raw = fs.readFileSync(QUEUE_FILE, 'utf8');
    return JSON.parse(raw) as ReplicationTask[];
  } catch {
    return [];
  }
}

function writeQueue(tasks: ReplicationTask[]) {
  try {
    fs.mkdirSync(path.dirname(QUEUE_FILE), { recursive: true });
    fs.writeFileSync(QUEUE_FILE, JSON.stringify(tasks, null, 2), 'utf8');
  } catch {}
}

function addToQueue(task: ReplicationTask) {
  const tasks = readQueue();
  tasks.push(task);
  writeQueue(tasks);
}

async function processTask(task: ReplicationTask, ops: { firestore?: FirestoreOperation; mysql?: MySQLOperation }) {
  let fsOk = !ops.firestore;
  let sqlOk = !ops.mysql;

  if (ops.firestore) {
    try {
      await ops.firestore();
      fsOk = true;
    } catch {}
  }
  if (ops.mysql) {
    try {
      await ops.mysql();
      sqlOk = true;
    } catch {}
  }
  return { fsOk, sqlOk };
}

let retryTimer: NodeJS.Timer | null = null;

function ensureRetryLoop() {
  if (retryTimer) return;
  retryTimer = setInterval(async () => {
    const tasks = readQueue();
    if (!tasks.length) return;

    const remaining: ReplicationTask[] = [];
    for (const task of tasks) {
      const ops = resolveSerializedOps(task);
      const { fsOk, sqlOk } = await processTask(task, ops);

      if (fsOk && sqlOk) {
        continue;
      }
      const attempts = task.attempts + 1;
      if (attempts >= task.maxAttempts) {
        continue;
      }
      remaining.push({ ...task, attempts });
    }
    writeQueue(remaining);
  }, RETRY_INTERVAL_MS);
}

function resolveSerializedOps(task: ReplicationTask): { firestore?: FirestoreOperation; mysql?: MySQLOperation } {
  // Very conservative resolver for common keys we create below
  const db = getAdminFirestore();
  const run: { firestore?: FirestoreOperation; mysql?: MySQLOperation } = {};

  if (task.run.firestore) {
    try {
      const parsed = JSON.parse(task.run.firestore);
      if (parsed.type === 'firestore.set') {
        const ref = db.collection(parsed.collection).doc(parsed.docId);
        const data = parsed.data as Record<string, unknown>;
        const options = parsed.merge ? { merge: true } : undefined;
        run.firestore = () => ref.set(data, options as any).then(() => {});
      }
      if (parsed.type === 'firestore.add') {
        const col = db.collection(parsed.collection);
        const data = parsed.data as Record<string, unknown>;
        run.firestore = () => col.add(data).then(() => {});
      }
    } catch {}
  }

  if (task.run.mysql) {
    try {
      const parsed = JSON.parse(task.run.mysql);
      if (parsed.type === 'mysql.query') {
        const sql = parsed.sql as string;
        const params = parsed.params as any[] | undefined;
        run.mysql = async () => {
          await query(sql, params);
        };
      }
    } catch {}
  }

  return run;
}

export async function dualWrite(options: {
  id: string; // logical id for the entity being written (e.g., userId or composite key)
  firestore?: { op: FirestoreOperation; description: string; serialize?: any };
  mysql?: { op: MySQLOperation; description: string; serialize?: any };
  maxAttempts?: number;
}): Promise<{ firestoreOk: boolean; mysqlOk: boolean }> {
  ensureRetryLoop();
  const maxAttempts = options.maxAttempts ?? 10;
  let firestoreOk = !options.firestore;
  let mysqlOk = !options.mysql;

  await Promise.all([
    (async () => {
      if (!options.firestore) return;
      try {
        await options.firestore.op();
        firestoreOk = true;
      } catch {
        firestoreOk = false;
      }
    })(),
    (async () => {
      if (!options.mysql) return;
      try {
        await options.mysql.op();
        mysqlOk = true;
      } catch {
        mysqlOk = false;
      }
    })()
  ]);

  if (!firestoreOk || !mysqlOk) {
    const task: ReplicationTask = {
      id: options.id,
      createdAt: new Date().toISOString(),
      attempts: 0,
      maxAttempts,
      firestore: options.firestore ? { description: options.firestore.description } : undefined,
      mysql: options.mysql ? { description: options.mysql.description } : undefined,
      run: {
        firestore: options.firestore?.serialize ? JSON.stringify(options.firestore.serialize) : undefined,
        mysql: options.mysql?.serialize ? JSON.stringify(options.mysql.serialize) : undefined
      }
    };
    addToQueue(task);
  }

  return { firestoreOk, mysqlOk };
}





















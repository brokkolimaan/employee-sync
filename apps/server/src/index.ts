import express from 'express';
import cors from 'cors';
import Database from 'better-sqlite3';
import multer from 'multer';
import fs from 'node:fs';
import { PlatformClient } from './platform/PlatformClient.js';
import { parseExcel } from './matching/parseExcel.js';
import { syncEmployees } from './matching/sync.js';

if (!fs.existsSync('uploads')) fs.mkdirSync('uploads', { recursive: true });

const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({ dest: 'uploads/' });

const db = new Database('mapping.db');
db.pragma('journal_mode = WAL');
db.exec(`
  CREATE TABLE IF NOT EXISTS mapping (
    external_key TEXT PRIMARY KEY,
    internal_id INTEGER NOT NULL,
    last_email TEXT,
    last_sync TEXT
  )
`);

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.get('/api/mapping', (req, res) => {
  res.json(db.prepare('SELECT * FROM mapping').all());
});

let platformClient: PlatformClient | null = null;

app.post('/api/platform/connect', async (req, res) => {
  try {
    const { baseUrl, username, password, insecure } = req.body;
    if (!baseUrl || !username || !password) {
      return res.status(400).json({ error: 'Заполните адрес, логин и пароль' });
    }
    if (!/^https?:\/\//i.test(baseUrl)) {
      return res.status(400).json({ error: 'Укажите протокол: http:// или https://' });
    }
    const client = new PlatformClient(baseUrl, { insecure: Boolean(insecure) });
    await client.init();
    await client.login(username, password);
    platformClient = client;
    res.json({ status: 'connected' });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    if (msg.includes('Login failed: 422') || msg.includes('Login failed: 401') || msg.includes('Login failed: 403')) {
      return res.status(401).json({ error: 'Неверный логин или пароль' });
    }
    if (msg.includes('fetch failed') || msg.includes('aborted')) {
      return res.status(500).json({ error: 'Не удалось подключиться к серверу. Проверьте адрес и сеть.' });
    }
    res.status(500).json({ error: msg });
  }
});

app.get('/api/platform/employees', async (req, res) => {
  try {
    if (!platformClient) return res.status(400).json({ error: 'Not connected' });
    res.json(await platformClient.listEmployees());
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
  }
});

app.post('/api/match', upload.single('file'), async (req, res) => {
  try {
    if (!platformClient) return res.status(400).json({ error: 'Not connected to platform' });
    const filePath = req.file?.path || './test-fixtures/targetsnew.xlsx';
    const newRecords = parseExcel(filePath);
    if (req.file) fs.unlinkSync(req.file.path);
    const summary = await syncEmployees(db, platformClient, newRecords, { dryRun: true });
    res.json(summary);
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
  }
});

app.post('/api/sync', upload.single('file'), async (req, res) => {
  try {
    if (!platformClient) return res.status(400).json({ error: 'Not connected to platform' });
    const filePath = req.file?.path || './test-fixtures/targetsnew.xlsx';
    const newRecords = parseExcel(filePath);
    if (req.file) fs.unlinkSync(req.file.path);
    const summary = await syncEmployees(db, platformClient, newRecords, { dryRun: false });
    res.json(summary);
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
  }
});

const PORT = 3001;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
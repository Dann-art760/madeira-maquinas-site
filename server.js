const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const app = express();
const PORT = Number(process.env.PORT || 8080);
const DATA_FILE = path.join(__dirname, 'data.json');

app.use(express.json());
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});
app.use(express.static(__dirname));

function readData() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({ users: [] }, null, 2));
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

function hashPassword(password) {
  return crypto.pbkdf2Sync(password, 'madeira-marcenaria-salt', 100000, 64, 'sha512').toString('hex');
}

function verifyPassword(storedPassword, inputPassword) {
  if (!storedPassword) {
    return false;
  }

  if (storedPassword === inputPassword) {
    return true;
  }

  return hashPassword(inputPassword) === storedPassword;
}

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.post('/api/register', (req, res) => {
  const { name, email, password } = req.body;
  const data = readData();

  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: 'Preencha todos os campos.' });
  }

  const existing = data.users.find((user) => user.email === email);
  if (existing) {
    return res.status(409).json({ success: false, message: 'Este e-mail já está cadastrado.' });
  }

  data.users.push({ name, email, password: hashPassword(password) });
  writeData(data);
  res.json({ success: true, message: 'Cadastro realizado com sucesso!' });
});

app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  const data = readData();

  const user = data.users.find((entry) => entry.email === email && verifyPassword(entry.password, password));
  if (!user) {
    return res.status(401).json({ success: false, message: 'E-mail ou senha inválidos.' });
  }

  res.json({ success: true, message: 'Login realizado com sucesso!', user: { name: user.name, email: user.email } });
});

app.post('/api/visit', (req, res) => {
  res.json({ success: true, message: 'Você entrou como visitante.', user: { name: 'Visitante', email: 'visitante@local' } });
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});

const express = require('express');
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = supabaseUrl && supabaseKey
  ? createClient(supabaseUrl, supabaseKey)
  : null;

let usersStore = [];

function loadUsers() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (error) {
    console.warn('Não foi possível carregar data.json, iniciando vazio.', error.message);
  }
  return [];
}

function saveUsers() {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(usersStore, null, 2));
  } catch (error) {
    console.warn('Não foi possível salvar data.json.', error.message);
  }
}

usersStore = loadUsers();

app.use(express.json());
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ success: false, message: 'JSON inválido.' });
  }
  next(err);
});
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

async function getUsers() {
  if (supabase) {
    const { data, error } = await supabase.from('users').select('*');
    if (error) {
      throw error;
    }
    return data || [];
  }

  return usersStore;
}

async function createUser(user) {
  if (supabase) {
    const { data, error } = await supabase.from('users').insert([user]).select();
    if (error) {
      throw error;
    }
    return data?.[0] || null;
  }

  usersStore.push(user);
  saveUsers();
  return user;
}

async function findUserByEmail(email) {
  if (supabase) {
    const { data, error } = await supabase.from('users').select('*').eq('email', email).maybeSingle();
    if (error) {
      throw error;
    }
    return data;
  }

  return usersStore.find((user) => user.email === email) || null;
}

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.post('/api/register', async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: 'Preencha todos os campos.' });
  }

  try {
    const existing = await findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ success: false, message: 'Este e-mail já está cadastrado.' });
    }

    const created = await createUser({ name, email, password_hash: password });
    if (!created) {
      return res.status(503).json({ success: false, message: 'Não foi possível salvar o usuário.' });
    }

    res.json({ success: true, message: 'Cadastro realizado com sucesso!' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao cadastrar usuário.' });
  }
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await findUserByEmail(email);
    if (!user || user.password_hash !== password) {
      return res.status(401).json({ success: false, message: 'E-mail ou senha inválidos.' });
    }

    res.json({ success: true, message: 'Login realizado com sucesso!', user: { name: user.name, email: user.email } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Erro ao realizar login.' });
  }
});

app.post('/api/visit', (req, res) => {
  res.json({ success: true, message: 'Você entrou como visitante.', user: { name: 'Visitante', email: 'visitante@local' } });
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});

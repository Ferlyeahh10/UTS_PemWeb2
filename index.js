const express = require('express');
const pool = require('./db');
require('dotenv').config();

const app = express();
app.use(express.json());

// ✅ MIDDLEWARE LOGGING
app.use((req, res, next) => {
  const waktu = new Date().toISOString();
  console.log(`[${waktu}] ${req.method} ${req.url}`);
  next();
});

// ✅ GET /tasks - Ambil semua tugas
app.get('/tasks', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM tasks ORDER BY id ASC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ✅ GET /tasks/:id - Ambil satu tugas
app.get('/tasks/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM tasks WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: `Task dengan ID ${id} tidak ditemukan` });
    }

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ✅ POST /tasks - Tambah tugas baru
app.post('/tasks', async (req, res) => {
  try {
    const { title, description } = req.body;

    // Validasi title tidak boleh kosong/spasi
    if (!title || title.trim() === '') {
      return res.status(400).json({ message: 'Field title tidak boleh kosong' });
    }

    const result = await pool.query(
      'INSERT INTO tasks (title, description) VALUES ($1, $2) RETURNING *',
      [title.trim(), description]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ✅ PUT /tasks/:id - Update tugas
app.put('/tasks/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, is_completed } = req.body;

    const existing = await pool.query('SELECT * FROM tasks WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ message: `Task dengan ID ${id} tidak ditemukan` });
    }

    const result = await pool.query(
      `UPDATE tasks 
       SET title = COALESCE($1, title), 
           description = COALESCE($2, description), 
           is_completed = COALESCE($3, is_completed)
       WHERE id = $4 RETURNING *`,
      [title, description, is_completed, id]
    );

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ✅ DELETE /tasks/:id - Hapus tugas
app.delete('/tasks/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'DELETE FROM tasks WHERE id = $1 RETURNING *',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: `Task dengan ID ${id} tidak ditemukan` });
    }

    res.json({ message: `Task ID ${id} berhasil dihapus` });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Jalankan server
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});
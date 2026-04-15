require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const apiRoutes = require('./routes/api');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files
app.use(express.static(path.join(__dirname, '..', 'public')));

// API routes
app.use('/api', apiRoutes);

// Serve customer page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// Serve admin page
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'admin.html'));
});

// ── Auto-copy generated images on startup ──
function setupAssets() {
  const brainDir = path.join(__dirname, '..', '..', '..', 'brain', '6741c91a-239c-4818-8bba-a52e92bc36e9');
  const assetsDir = path.join(__dirname, '..', 'public', 'assets');
  const stampsDir = path.join(assetsDir, 'stamps');

  // Create directories
  fs.mkdirSync(stampsDir, { recursive: true });

  // Image mapping: source filename pattern → destination
  const imageMap = {
    'go_foodies_logo': path.join(assetsDir, 'logo.png'),
    'stamp_deidara': path.join(stampsDir, 'stamp-1.png'),
    'stamp_sasori': path.join(stampsDir, 'stamp-2.png'),
    'stamp_hidan': path.join(stampsDir, 'stamp-3.png'),
    'stamp_kakuzu': path.join(stampsDir, 'stamp-4.png'),
    'stamp_kisame': path.join(stampsDir, 'stamp-5.png'),
    'stamp_konan': path.join(stampsDir, 'stamp-6.png'),
    'stamp_zetsu': path.join(stampsDir, 'stamp-7.png'),
    'stamp_tobi': path.join(stampsDir, 'stamp-8.png'),
    'stamp_pain': path.join(stampsDir, 'stamp-9.png'),
    'stamp_itachi': path.join(stampsDir, 'stamp-10.png')
  };

  try {
    if (!fs.existsSync(brainDir)) {
      console.log('📂 Brain directory not found, skipping asset copy.');
      console.log('   Expected:', brainDir);
      return;
    }

    const files = fs.readdirSync(brainDir);
    let copied = 0;

    for (const [pattern, dest] of Object.entries(imageMap)) {
      // Skip if already exists
      if (fs.existsSync(dest)) {
        copied++;
        continue;
      }

      const sourceFile = files.find(f => f.startsWith(pattern) && f.endsWith('.png'));
      if (sourceFile) {
        fs.copyFileSync(path.join(brainDir, sourceFile), dest);
        copied++;
      }
    }

    console.log(`🖼️  Assets: ${copied}/${Object.keys(imageMap).length} images ready`);
  } catch (err) {
    console.log('⚠️  Could not auto-copy assets:', err.message);
    console.log('   You can manually copy images from the brain directory to public/assets/');
  }
}

// Run asset setup
setupAssets();

// Start Express server first (so non-DB endpoints like change-pin always work)
const server = app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════╗
║     🍜 GO FOODIES — GOD OF FOODIES 🍜     ║
║═══════════════════════════════════════════║
║  Server running on http://localhost:${PORT}   ║
║  Admin panel: http://localhost:${PORT}/admin  ║
╚═══════════════════════════════════════════╝
  `);
});
server.on('error', (err) => {
  console.error('❌ Server failed to start:', err.message);
  process.exit(1);
});

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('🔥 Connected to MongoDB');
  })
  .catch(err => {
    console.error('❌ MongoDB connection failed:', err.message);
    console.log('💡 Make sure MongoDB is running or update MONGODB_URI in .env');
    console.log('⚠️  Server is still running — admin PIN changes will work, but stamp features need MongoDB.');
  });

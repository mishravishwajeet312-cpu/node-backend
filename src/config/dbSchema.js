const db = require('../config/database');
const bcrypt = require('bcryptjs');

const initializeDatabase = () => {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Users table
      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username TEXT UNIQUE NOT NULL,
          password TEXT NOT NULL,
          role TEXT NOT NULL CHECK(role IN ('coach', 'viewer')),
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `, (err) => {
        if (err) reject(err);
      });

      // Athletes table
      db.run(`
        CREATE TABLE IF NOT EXISTS athletes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          age INTEGER,
          sport TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `, (err) => {
        if (err) reject(err);
      });

      // Test Types table
      db.run(`
        CREATE TABLE IF NOT EXISTS test_types (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT UNIQUE NOT NULL,
          unit TEXT NOT NULL,
          description TEXT,
          lower_is_better INTEGER DEFAULT 1
        )
      `, (err) => {
        if (err) reject(err);
      });

      // Scores table
      db.run(`
        CREATE TABLE IF NOT EXISTS scores (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          athlete_id INTEGER NOT NULL,
          test_type_id INTEGER NOT NULL,
          value REAL NOT NULL,
          normalized_score REAL,
          recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (athlete_id) REFERENCES athletes(id) ON DELETE CASCADE,
          FOREIGN KEY (test_type_id) REFERENCES test_types(id)
        )
      `, (err) => {
        if (err) reject(err);
      });

      // Insert default test types
      const testTypes = [
        { name: '30m Sprint', unit: 'seconds', description: 'Time to complete 30 meter sprint', lower_is_better: 1 },
        { name: 'Vertical Jump', unit: 'cm', description: 'Maximum vertical jump height', lower_is_better: 0 },
        { name: '1 Mile Run', unit: 'minutes', description: 'Time to complete 1 mile run', lower_is_better: 1 },
        { name: 'Bench Press', unit: 'kg', description: 'Maximum bench press weight', lower_is_better: 0 }
      ];

      const insertTestType = db.prepare(`
        INSERT OR IGNORE INTO test_types (name, unit, description, lower_is_better)
        VALUES (?, ?, ?, ?)
      `);

      testTypes.forEach(test => {
        insertTestType.run(test.name, test.unit, test.description, test.lower_is_better);
      });
      insertTestType.finalize();

      // Create default users (coach and viewer)
      bcrypt.hash('coach123', 10, (err, hashedCoach) => {
        if (err) {
          reject(err);
          return;
        }
        
        bcrypt.hash('viewer123', 10, (err, hashedViewer) => {
          if (err) {
            reject(err);
            return;
          }

          const insertUser = db.prepare(`
            INSERT OR IGNORE INTO users (username, password, role)
            VALUES (?, ?, ?)
          `);

          insertUser.run('coach', hashedCoach, 'coach');
          insertUser.run('viewer', hashedViewer, 'viewer');
          insertUser.finalize((err) => {
            if (err) reject(err);
            else {
              console.log('Database initialized successfully');
              console.log('Default users created:');
              console.log('  Coach - username: coach, password: coach123');
              console.log('  Viewer - username: viewer, password: viewer123');
              resolve();
            }
          });
        });
      });
    });
  });
};

module.exports = { initializeDatabase };

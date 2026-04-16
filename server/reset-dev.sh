#!/bin/bash

echo "⚠️ RESETTING DEVELOPMENT DATABASE..."

# Load environment variables
source .env

echo "🧹 Wiping database tables..."

psql -h $DB_HOST -U $DB_USER -d $DB_NAME <<EOF

TRUNCATE TABLE
users,
roles,
user_roles,
permissions,
role_permissions,
domains,
assessments,
questions,
candidates
CASCADE;

EOF

echo "✅ Database wiped"

echo "🌱 Seeding RBAC roles..."

node src/scripts/seed_rbac.js

echo "👑 Creating SUPER_ADMIN users..."

node <<'NODE'
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcrypt');
const { Pool } = require('pg');
require('dotenv').config();

(async () => {

const pool = new Pool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT
});

const passwordHash = await bcrypt.hash('Admin@123', 10);

// get SUPER_ADMIN role id
const roleResult = await pool.query(
  "SELECT id FROM roles WHERE name='SUPER_ADMIN' LIMIT 1"
);

if (!roleResult.rows.length) {
  console.error("❌ SUPER_ADMIN role not found.");
  process.exit(1);
}

const roleId = roleResult.rows[0].id;

const users = [
  "dekshith.m1404@gmail.com",
  "madhu@xevyte.com"
];

for (const email of users) {

  const userId = uuidv4();

  await pool.query(
    `INSERT INTO users (id,email,password_hash,is_verified)
     VALUES ($1,$2,$3,true)`,
    [userId,email,passwordHash]
  );

  await pool.query(
    `INSERT INTO user_roles (id,user_id,role_id)
     VALUES ($1,$2,$3)`,
    [uuidv4(),userId,roleId]
  );

  console.log("✅ SUPER_ADMIN created:", email);
}

console.log("🔑 Password for both users: Admin@123");

process.exit();

})();
NODE

echo "🔁 Restarting backend..."

sudo systemctl restart asseshub-backend

echo "🚀 DEV RESET COMPLETE"
echo "Users available:"
echo " - dekshith.m1404@gmail.com"
echo " - madhu@xevyte.com"
echo "Password: Admin@123"
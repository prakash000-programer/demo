import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { stdin, stdout } from 'node:process';
import { pool, query } from '../db.js';

const [emailArg, nameArg, roleArg] = process.argv.slice(2);
const email = emailArg?.trim().toLowerCase();
const name = nameArg?.trim();
const role = roleArg?.trim().toUpperCase();

async function readPassword() {
  if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
    throw new Error('Run this command in an interactive terminal to enter the password securely.');
  }
  stdout.write('Password (minimum 12 characters): ');
  stdin.setRawMode(true);
  stdin.resume();
  stdin.setEncoding('utf8');
  return new Promise((resolve, reject) => {
    let password = '';
    const cleanup = () => {
      stdin.removeListener('data', onData);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write('\n');
    };
    const onData = (key) => {
      if (key === '\u0003') {
        cleanup();
        reject(new Error('User creation cancelled.'));
      } else if (key === '\r' || key === '\n') {
        cleanup();
        resolve(password);
      } else if (key === '\u007f' || key === '\b') {
        password = password.slice(0, -1);
      } else {
        password += key;
      }
    };
    stdin.on('data', onData);
  });
}

if (!email || !name || !['ADMIN', 'ASSOCIATE', 'TRAINER'].includes(role)) {
  console.error('Usage: npm run user:create -- <email> "<full name>" <ADMIN|ASSOCIATE|TRAINER>');
  process.exitCode = 2;
} else {
  try {
    const password = await readPassword();
    if (password.length < 12) throw new Error('Use a password with at least 12 characters.');
    const hash = await bcrypt.hash(password, 12);
    const { rows } = await query(
      `INSERT INTO users (email, full_name, role, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id, email, full_name AS name, role`,
      [email, name, role, hash]
    );
    console.log(`Created ${rows[0].role} user ${rows[0].email} (${rows[0].id}).`);
  } catch (error) {
    console.error('User creation failed:', error.code === '23505' ? 'That email already exists.' : error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

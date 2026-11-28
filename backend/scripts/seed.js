import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { Genero, Usuario } from '../src/models.js';
const generos = ['Electrónica','Rock','Indie','Clásica','Pop','Jazz','Hip-hop','Ambient / Chill','Regional mexicano'];
if (!process.env.MONGODB_URI) throw new Error('Configura MONGODB_URI en backend/.env');
await mongoose.connect(process.env.MONGODB_URI);
try {
  for (const nombre of generos) await Genero.updateOne({ nombre }, { $setOnInsert: { nombre, activo: true } }, { upsert: true });
  console.log('9 géneros creados o verificados.');
  const correo = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const clave = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  if (correo && clave && clave.length >= 12) {
    const existing = await Usuario.findOne({ correo });
    if (!existing) {
      await Usuario.create({ nombre: 'Administrador principal', correo, passwordHash: await bcrypt.hash(clave, 12), rol:'superadmin' });
      console.log('Superadmin inicial creado. Elimina las credenciales BOOTSTRAP_* del .env después.');
    } else console.log('El usuario admin ya existe; no se cambió contraseña o rol.');
  } else console.log('No se creó superadmin; define BOOTSTRAP_ADMIN_EMAIL y BOOTSTRAP_ADMIN_PASSWORD (12+ caracteres).');
} finally { await mongoose.disconnect(); }

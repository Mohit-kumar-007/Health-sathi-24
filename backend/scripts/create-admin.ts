// Creates an admin, or sets a new password for one that lost it. There is deliberately no HTTP route for either.
// Usage: npm run create-admin -- --id <loginId> --name "<Display Name>"
//        npm run reset-admin-password -- --id <loginId>
//   --local   use the database started by `npm run dev:local`
// Password: set ADMIN_PASSWORD (12+ characters) or leave it unset to get a generated one, shown once.
import { parseArgs } from 'node:util'

const MIN_ADMIN_PASSWORD_LENGTH = 12
const GENERATED_PASSWORD_LENGTH = 16
const LOCAL_DB_URI = 'mongodb://127.0.0.1:27018/healthsathi24'

const { values } = parseArgs({
  options: {
    id: { type: 'string' },
    name: { type: 'string' },
    reset: { type: 'boolean', default: false },
    local: { type: 'boolean', default: false },
  },
})

const loginId = values.id?.trim().toLowerCase()
if (!loginId || !/^[a-z0-9._-]{3,64}$/.test(loginId)) {
  console.error('Provide --id with 3-64 letters, numbers, dots, dashes or underscores.')
  process.exit(1)
}

const suppliedPassword = process.env.ADMIN_PASSWORD
if (suppliedPassword && suppliedPassword.length < MIN_ADMIN_PASSWORD_LENGTH) {
  console.error(`ADMIN_PASSWORD must be at least ${MIN_ADMIN_PASSWORD_LENGTH} characters.`)
  process.exit(1)
}

if (values.local) {
  process.env.MONGODB_URI = LOCAL_DB_URI
  process.env.SESSION_SECRET ??= 'local-development-only-session-secret-0123456789'
}

// Loaded after the environment is final, because config.ts reads it on import.
const mongoose = (await import('mongoose')).default
const { config } = await import('../src/config')
const { generatePassword, hashPassword } = await import('../src/lib/password')
const { User } = await import('../src/models/User')

await mongoose.connect(config.MONGODB_URI)

const existing = await User.findOne({ loginId }).select('+passwordHash')
const problem = values.reset
  ? existing?.role !== 'admin' && `No admin with ID "${loginId}" was found.`
  : existing && `A user with ID "${loginId}" already exists.`
if (problem) {
  console.error(`${problem} Nothing was changed.`)
  await mongoose.disconnect()
  process.exit(1)
}

const password = suppliedPassword || generatePassword(GENERATED_PASSWORD_LENGTH)
const passwordHash = await hashPassword(password)
if (existing) {
  existing.passwordHash = passwordHash
  await existing.save()
  await mongoose.connection.collection('sessions').deleteMany({ 'session.userId': existing.id })
  console.log(`Password reset for admin "${loginId}". Any existing logins for it were signed out.`)
} else {
  await User.create({ loginId, displayName: values.name?.trim() || 'Administrator', passwordHash, role: 'admin' })
  console.log(`Admin "${loginId}" created.`)
}
if (!suppliedPassword) console.log(`Password (shown once, save it now): ${password}`)
await mongoose.disconnect()

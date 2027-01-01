// Sets the password for admin or hr. The password is typed, never passed on the command line.
import { createInterface } from 'node:readline';
import { openStore } from './store.mjs';
import { settings } from './server.mjs';
const role = process.argv[2]; if (!['admin', 'hr'].includes(role)) { console.error('Use: npm run password -- admin   or   npm run password -- hr'); process.exit(1); }
const tty = process.stdin.isTTY, rl = createInterface({ input: process.stdin, output: tty ? process.stdout : undefined, terminal: tty });
if (tty) rl._writeToOutput = t => { if (/password/i.test(t)) process.stdout.write(t); };
const lines = rl[Symbol.asyncIterator](), ask = async q => { process.stdout.write(q); return (await lines.next()).value ?? ''; };
const a = await ask(`New password for ${role} (at least 12 characters): `), b = await ask('\nType the password again: '); rl.close(); console.log('');
if (a.length < 12) { console.error('Too short. Nothing was changed.'); process.exit(1); } if (a !== b) { console.error('The two passwords differ. Nothing was changed.'); process.exit(1); }
const s = openStore(settings().data); s.setPassword(role, a); s.close(); console.log(`Password saved for ${role}. Old sign-ins were ended.`);

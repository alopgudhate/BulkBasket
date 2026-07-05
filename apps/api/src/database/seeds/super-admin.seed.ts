import 'dotenv/config';
import * as bcrypt from 'bcrypt';
import dataSource from '../data-source';
import { SuperAdmin } from '../../auth/entities/super-admin.entity';

async function seedSuperAdmin() {
  const username = process.env.SEED_SUPER_ADMIN_USERNAME ?? 'admin';
  const password = process.env.SEED_SUPER_ADMIN_PASSWORD ?? 'changeme123';

  await dataSource.initialize();
  const repo = dataSource.getRepository(SuperAdmin);

  const existing = await repo.findOne({ where: { username } });
  if (existing) {
    console.log(`Super admin "${username}" already exists — skipping.`);
    await dataSource.destroy();
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await repo.save(repo.create({ username, passwordHash }));
  console.log(`Seeded super admin "${username}".`);

  await dataSource.destroy();
}

seedSuperAdmin().catch((error) => {
  console.error(error);
  process.exit(1);
});

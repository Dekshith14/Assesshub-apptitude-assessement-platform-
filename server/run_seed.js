import { seedRBAC } from './src/scripts/seed_rbac.js';

seedRBAC()
    .then(() => {
        console.log('Seed successful');
        process.exit(0);
    })
    .catch((err) => {
        console.error('Seed failed:', err);
        process.exit(1);
    });

import axios from 'axios';

const api = axios.create({
    baseURL: 'http://localhost:5000/api',
});

// Mock login logic or use a known token if needed
// For now, let's just check the assessments endpoint if it was public (it's not)
// Actually, let's check the assessmentController.js again.

console.log('Checking controller logic...');

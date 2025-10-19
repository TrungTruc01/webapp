/**
 * Check if backend is running
 */

const http = require('http');

console.log('🔍 Checking if backend is running...');

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/db/diagnostics',
  method: 'GET',
  timeout: 5000
};

const req = http.request(options, (res) => {
  console.log('✅ Backend is running!');
  console.log('📊 Status:', res.statusCode);
  
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    console.log('📊 Response:', data);
  });
});

req.on('error', (e) => {
  console.log('❌ Backend is not running');
  console.log('💡 Please run: npm run dev');
});

req.on('timeout', () => {
  console.log('⏰ Request timeout - backend might be starting');
  req.destroy();
});

req.end();

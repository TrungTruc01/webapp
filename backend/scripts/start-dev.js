const { exec } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

async function killProcessOnPort(port) {
  try {
    console.log(`Checking for processes on port ${port}...`);
    
    // Get processes using the port
    const { stdout } = await execAsync(`netstat -ano | findstr :${port}`);
    
    if (stdout.trim()) {
      console.log(`Found processes using port ${port}:`);
      console.log(stdout);
      
      // Extract PIDs and kill them
      const lines = stdout.trim().split('\n');
      const pids = new Set();
      
      for (const line of lines) {
        const parts = line.trim().split(/\s+/);
        if (parts.length >= 5) {
          const pid = parts[4];
          if (pid && pid !== '0') {
            pids.add(pid);
          }
        }
      }
      
      for (const pid of pids) {
        try {
          console.log(`Killing process ${pid}...`);
          await execAsync(`taskkill /PID ${pid} /F`);
          console.log(`Successfully killed process ${pid}`);
        } catch (err) {
          console.log(`Could not kill process ${pid}: ${err.message}`);
        }
      }
      
      // Wait a bit for processes to fully terminate
      await new Promise(resolve => setTimeout(resolve, 1000));
    } else {
      console.log(`No processes found on port ${port}`);
    }
  } catch (err) {
    console.log(`No processes found on port ${port}`);
  }
}

async function startDev() {
  const port = process.env.PORT || '3000';
  
  console.log('Starting T-Zone Backend...');
  console.log(`Port: ${port}`);
  
  // Kill any existing processes on the port
  await killProcessOnPort(port);
  
  // Start the development server
  console.log('Starting development server...');
  const { spawn } = require('child_process');
  
  const child = spawn('npm', ['run', 'dev'], {
    stdio: 'inherit',
    shell: true,
    cwd: process.cwd()
  });
  
  child.on('error', (err) => {
    console.error('Failed to start development server:', err);
    process.exit(1);
  });
  
  child.on('exit', (code) => {
    console.log(`Development server exited with code ${code}`);
    process.exit(code);
  });
  
  // Handle Ctrl+C
  process.on('SIGINT', () => {
    console.log('\nShutting down development server...');
    child.kill('SIGINT');
    process.exit(0);
  });
}

startDev().catch(console.error);

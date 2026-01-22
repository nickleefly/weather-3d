/**
 * Development script that injects the local API key and starts the server
 * Run with: npm run dev
 */
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const configPath = path.join(__dirname, '..', 'js', 'config.js');
const localConfigPath = path.join(__dirname, '..', 'js', 'config.local.js');

// Read original config
const originalConfig = fs.readFileSync(configPath, 'utf8');

// Check if local config exists
if (!fs.existsSync(localConfigPath)) {
    console.log('⚠️  No js/config.local.js found. Using free public endpoints.');
    console.log('   To use your API key, create js/config.local.js with:');
    console.log('   export const API_KEY = "your-api-key-here";\n');
} else {
    // Extract API key from local config
    const localConfig = fs.readFileSync(localConfigPath, 'utf8');
    const match = localConfig.match(/API_KEY\s*=\s*['"]([^'"]+)['"]/);

    if (match) {
        const apiKey = match[1];
        const updatedConfig = originalConfig.replace('__OPEN_METEO_API_KEY__', apiKey);
        fs.writeFileSync(configPath, updatedConfig);
        console.log('✅ Injected API key from config.local.js');
    }
}

// Start the server
console.log('🚀 Starting dev server at http://localhost:3000\n');
const server = spawn('npx', ['-y', 'serve', '.', '-p', '3000'], {
    stdio: 'inherit',
    shell: true,
    cwd: path.join(__dirname, '..')
});

// Restore original config on exit
const cleanup = () => {
    fs.writeFileSync(configPath, originalConfig);
    console.log('\n🔄 Restored original config.js');
    process.exit();
};

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
server.on('close', cleanup);

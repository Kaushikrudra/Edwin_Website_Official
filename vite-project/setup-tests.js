#!/usr/bin/env node

/**
 * React Testing Auto-Setup CLI
 * Ek command mein sab setup + test files generate + report
 * Usage: node setup-tests.js <your-project-path>
 */

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

// ─── Colors ───────────────────────────────────────────────────────────────────
const C = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
};

const log = {
  ok:   (m) => console.log(`${C.green}✔${C.reset} ${m}`),
  fail: (m) => console.log(`${C.red}✘${C.reset} ${m}`),
  info: (m) => console.log(`${C.cyan}ℹ${C.reset} ${m}`),
  warn: (m) => console.log(`${C.yellow}⚠${C.reset} ${m}`),
  head: (m) => console.log(`\n${C.bold}${C.cyan}━━━ ${m} ━━━${C.reset}`),
  dim:  (m) => console.log(`${C.dim}  ${m}${C.reset}`),
};

// ─── Args ─────────────────────────────────────────────────────────────────────
const projectPath = process.argv[2] || process.cwd();
const absPath = path.resolve(projectPath);

if (!fs.existsSync(absPath)) {
  log.fail(`Path nahi mila: ${absPath}`);
  process.exit(1);
}

console.log(`\n${C.bold}${C.cyan}╔════════════════════════════════════════╗`);
console.log(`║   React Auto-Tester Setup v1.0         ║`);
console.log(`╚════════════════════════════════════════╝${C.reset}\n`);

log.info(`Project: ${absPath}`);

// ─── Report collector ─────────────────────────────────────────────────────────
const report = {
  projectPath: absPath,
  timestamp: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
  steps: [],
  components: [],
  testFiles: [],
  errors: [],
};

function addStep(name, status, detail = '') {
  report.steps.push({ name, status, detail });
}

// ─── STEP 1: Check package.json ───────────────────────────────────────────────
log.head('STEP 1: Project Check');

const pkgPath = path.join(absPath, 'package.json');
if (!fs.existsSync(pkgPath)) {
  log.fail('package.json nahi mila! React project folder choose karo.');
  process.exit(1);
}

const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
log.ok(`Project: ${pkg.name || 'Unknown'} (v${pkg.version || '?'})`);

const isVite = !!pkg.devDependencies?.vite || !!pkg.dependencies?.vite;
const isCRA  = !!pkg.dependencies?.['react-scripts'];
log.ok(`Setup detected: ${isVite ? 'Vite + React' : isCRA ? 'Create React App' : 'Unknown'}`);
addStep('Project detect', 'ok', isVite ? 'Vite' : isCRA ? 'CRA' : 'Unknown');

// ─── STEP 2: Scan components ──────────────────────────────────────────────────
log.head('STEP 2: Components Scan');

const srcDir = path.join(absPath, 'src');
if (!fs.existsSync(srcDir)) {
  log.fail('src/ folder nahi mila!');
  process.exit(1);
}

function scanComponents(dir, base = '') {
  const found = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const rel = path.join(base, entry.name);
    const full = path.join(dir, entry.name);
    if (entry.isDirectory() && !entry.name.includes('node_modules')) {
      found.push(...scanComponents(full, rel));
    } else if (
      entry.isFile() &&
      (entry.name.endsWith('.jsx') || entry.name.endsWith('.tsx')) &&
      !entry.name.includes('.test.') &&
      !entry.name.includes('.spec.')
    ) {
      found.push({ name: entry.name.replace(/\.(jsx|tsx)$/, ''), rel, full });
    }
  }
  return found;
}

const components = scanComponents(srcDir);
report.components = components.map(c => c.rel);

if (components.length === 0) {
  log.warn('Koi .jsx/.tsx component nahi mila src/ mein');
} else {
  log.ok(`${components.length} components mile:`);
  components.forEach(c => log.dim(c.rel));
}
addStep('Component scan', 'ok', `${components.length} files`);

// ─── STEP 3: Install packages ─────────────────────────────────────────────────
log.head('STEP 3: Dependencies Install');

const requiredPkgs = [
  '@testing-library/react',
  '@testing-library/jest-dom',
  '@testing-library/user-event',
  'vitest',
  'jsdom',
];

const allDeps = {
  ...pkg.dependencies,
  ...pkg.devDependencies,
};

const missing = requiredPkgs.filter(p => !allDeps[p]);

if (missing.length === 0) {
  log.ok('Sab packages already installed hain!');
  addStep('Install packages', 'ok', 'Already present');
} else {
  log.info(`Installing: ${missing.join(', ')}`);
  try {
    execSync(`cd "${absPath}" && npm install --save-dev ${missing.join(' ')}`, {
      stdio: 'inherit',
    });
    log.ok('Packages install ho gaye!');
    addStep('Install packages', 'ok', missing.join(', '));
  } catch (e) {
    log.fail('Install fail hua! Internet check karo ya manually run karo.');
    addStep('Install packages', 'fail', e.message);
    report.errors.push('npm install fail: ' + e.message);
  }
}

// ─── STEP 4: vite.config update ───────────────────────────────────────────────
log.head('STEP 4: Vite Config Update');

const viteConfigPath = path.join(absPath, 'vite.config.js') ||
                       path.join(absPath, 'vite.config.ts');
const viteCfgJs = path.join(absPath, 'vite.config.js');
const viteCfgTs = path.join(absPath, 'vite.config.ts');
const vitePath  = fs.existsSync(viteCfgTs) ? viteCfgTs : viteCfgJs;

if (fs.existsSync(vitePath)) {
  const content = fs.readFileSync(vitePath, 'utf-8');
  if (content.includes('test:')) {
    log.ok('vite.config already mein test config hai!');
    addStep('Vite config', 'ok', 'Already configured');
  } else {
    // Backup
    fs.writeFileSync(vitePath + '.backup', content);
    log.info('Backup bana diya: ' + vitePath + '.backup');

    const updated = content.replace(
      /export default defineConfig\(\{/,
      `export default defineConfig({\n  test: {\n    globals: true,\n    environment: 'jsdom',\n    setupFiles: './src/setupTests.js',\n  },`
    );
    fs.writeFileSync(vitePath, updated);
    log.ok('vite.config update ho gaya!');
    addStep('Vite config', 'ok', 'Updated with test config');
  }
} else {
  // Create fresh vite.config.js
  const freshConfig = `import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/setupTests.js',
  },
})
`;
  fs.writeFileSync(viteCfgJs, freshConfig);
  log.ok('vite.config.js naya banaya!');
  addStep('Vite config', 'ok', 'Created fresh');
}

// ─── STEP 5: setupTests.js ────────────────────────────────────────────────────
log.head('STEP 5: Setup File');

const setupPath = path.join(srcDir, 'setupTests.js');
if (!fs.existsSync(setupPath)) {
  fs.writeFileSync(setupPath, `import '@testing-library/jest-dom'\n`);
  log.ok('src/setupTests.js banaya!');
  addStep('setupTests.js', 'ok', 'Created');
} else {
  log.ok('setupTests.js already exist karta hai!');
  addStep('setupTests.js', 'ok', 'Already exists');
}

// ─── STEP 6: package.json scripts update ──────────────────────────────────────
log.head('STEP 6: package.json Scripts');

const pkgFresh = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
let scriptsUpdated = false;

if (!pkgFresh.scripts?.test || pkgFresh.scripts.test === 'vitest') {
  pkgFresh.scripts = pkgFresh.scripts || {};
  pkgFresh.scripts['test']         = 'vitest run';
  pkgFresh.scripts['test:watch']   = 'vitest';
  pkgFresh.scripts['test:ui']      = 'vitest --ui';
  pkgFresh.scripts['test:report']  = 'vitest run --reporter=verbose';
  fs.writeFileSync(pkgPath, JSON.stringify(pkgFresh, null, 2));
  log.ok('Scripts add ho gaye: test, test:watch, test:report');
  scriptsUpdated = true;
  addStep('package.json scripts', 'ok', 'Added test scripts');
} else {
  log.ok('Test scripts already hain!');
  addStep('package.json scripts', 'ok', 'Already present');
}

// ─── STEP 7: Auto-generate test files ─────────────────────────────────────────
log.head('STEP 7: Test Files Generate');

function generateTestContent(compName, relPath) {
  const importPath = `./${compName}`;
  return `/**
 * Auto-generated test for: ${compName}
 * Generated by: React Auto-Tester
 * Date: ${new Date().toLocaleDateString('en-IN')}
 * 
 * TODO: Apne component ke hisaab se customize karo
 */

import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import ${compName} from '${importPath}'

describe('${compName} Component', () => {

  // ✅ TEST 1: Component render hota hai ya nhi
  it('renders without crash', () => {
    // Agar props chahiye toh yahan add karo
    render(<${compName} />)
    // Component crash nahi kiya = pass
    expect(document.body).toBeTruthy()
  })

  // ✅ TEST 2: Component DOM mein exist karta hai
  it('mounts successfully in DOM', () => {
    const { container } = render(<${compName} />)
    expect(container.firstChild).toBeTruthy()
  })

  // ✅ TEST 3: Button click test (agar button ho toh)
  // it('button click kaam karta hai', () => {
  //   const mockFn = vi.fn()
  //   render(<${compName} onClick={mockFn} />)
  //   const btn = screen.getByRole('button')
  //   fireEvent.click(btn)
  //   expect(mockFn).toHaveBeenCalledTimes(1)
  // })

  // ✅ TEST 4: Text content check (apna text daalo)
  // it('sahi text dikhata hai', () => {
  //   render(<${compName} />)
  //   expect(screen.getByText('Apna Text Yahan')).toBeInTheDocument()
  // })

  // ✅ TEST 5: Input field test (agar form ho toh)
  // it('input mein type hota hai', () => {
  //   render(<${compName} />)
  //   const input = screen.getByRole('textbox')
  //   fireEvent.change(input, { target: { value: 'test value' } })
  //   expect(input.value).toBe('test value')
  // })

})
`;
}

let testFilesCreated = 0;
let testFilesSkipped = 0;

for (const comp of components) {
  const compDir  = path.dirname(comp.full);
  const testFile = path.join(compDir, `${comp.name}.test.jsx`);

  if (fs.existsSync(testFile)) {
    log.dim(`Skip (already hai): ${comp.name}.test.jsx`);
    testFilesSkipped++;
  } else {
    fs.writeFileSync(testFile, generateTestContent(comp.name, comp.rel));
    log.ok(`Banaya: ${path.relative(srcDir, testFile)}`);
    report.testFiles.push(path.relative(srcDir, testFile));
    testFilesCreated++;
  }
}

log.info(`Test files: ${testFilesCreated} naye banaye, ${testFilesSkipped} skip`);
addStep('Test files generate', 'ok', `${testFilesCreated} created, ${testFilesSkipped} skipped`);

// ─── STEP 8: Run tests + capture output ───────────────────────────────────────
log.head('STEP 8: Tests Run Karo');

let testOutput = '';
let testPassed = 0;
let testFailed = 0;
let testTotal  = 0;

try {
  log.info('Tests chal rahe hain...');
  testOutput = execSync(`cd "${absPath}" && npm run test -- --reporter=verbose 2>&1`, {
    encoding: 'utf-8',
    timeout: 120000,
  });

  // Parse results
  const passMatch = testOutput.match(/(\d+) passed/);
  const failMatch = testOutput.match(/(\d+) failed/);
  testPassed = passMatch ? parseInt(passMatch[1]) : 0;
  testFailed = failMatch ? parseInt(failMatch[1]) : 0;
  testTotal  = testPassed + testFailed;

  if (testFailed === 0) {
    log.ok(`Sab tests pass! ${testPassed}/${testTotal} ✔`);
    addStep('Run tests', 'ok', `${testPassed} passed`);
  } else {
    log.warn(`${testFailed} tests fail hue, ${testPassed} pass`);
    addStep('Run tests', 'warn', `${testFailed} failed, ${testPassed} passed`);
  }
} catch (e) {
  testOutput = e.stdout || e.message;
  const failMatch = testOutput.match(/(\d+) failed/);
  testFailed = failMatch ? parseInt(failMatch[1]) : 0;
  log.warn('Kuch tests fail hue (expected — template tests hain, customize karo)');
  addStep('Run tests', 'warn', 'Some failures - customize tests');
}

// ─── STEP 9: Generate HTML Report ─────────────────────────────────────────────
log.head('STEP 9: Report Generate');

const htmlReport = `<!DOCTYPE html>
<html lang="hi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>React Test Report — ${pkg.name || 'Project'}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', system-ui, sans-serif; background: #0f0f1a; color: #e0e0e0; min-height: 100vh; }
    .header { background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%); padding: 40px; border-bottom: 2px solid #533483; }
    .header h1 { font-size: 28px; font-weight: 700; color: #fff; }
    .header h1 span { color: #e94560; }
    .header p { color: #888; margin-top: 6px; font-size: 14px; }
    .container { max-width: 1000px; margin: 0 auto; padding: 30px 20px; }
    .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; margin-bottom: 30px; }
    .card { background: #1a1a2e; border: 1px solid #2a2a4a; border-radius: 12px; padding: 20px; text-align: center; }
    .card .num { font-size: 36px; font-weight: 800; }
    .card .lbl { font-size: 12px; color: #888; margin-top: 4px; text-transform: uppercase; letter-spacing: 1px; }
    .green { color: #4ade80; } .red { color: #f87171; } .yellow { color: #fbbf24; } .blue { color: #60a5fa; } .purple { color: #c084fc; }
    .section { background: #1a1a2e; border: 1px solid #2a2a4a; border-radius: 12px; padding: 24px; margin-bottom: 20px; }
    .section h2 { font-size: 16px; font-weight: 600; color: #c084fc; margin-bottom: 16px; display: flex; align-items: center; gap: 8px; }
    .step-row { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px solid #2a2a4a; }
    .step-row:last-child { border-bottom: none; }
    .badge { font-size: 11px; padding: 3px 10px; border-radius: 20px; font-weight: 600; }
    .badge-ok { background: #14532d; color: #4ade80; }
    .badge-fail { background: #450a0a; color: #f87171; }
    .badge-warn { background: #451a03; color: #fbbf24; }
    .step-name { flex: 1; font-size: 14px; }
    .step-detail { font-size: 12px; color: #666; }
    .file-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 8px; }
    .file-chip { background: #0f0f1a; border: 1px solid #2a2a4a; border-radius: 8px; padding: 8px 12px; font-size: 12px; font-family: monospace; color: #60a5fa; }
    pre { background: #0a0a14; border: 1px solid #2a2a4a; border-radius: 8px; padding: 16px; font-size: 12px; overflow-x: auto; color: #ccc; white-space: pre-wrap; max-height: 400px; overflow-y: auto; }
    .cmd-box { background: #0a0a14; border-left: 3px solid #533483; padding: 14px 16px; border-radius: 0 8px 8px 0; font-family: monospace; font-size: 13px; color: #a78bfa; margin: 8px 0; }
    .footer { text-align: center; padding: 30px; color: #444; font-size: 12px; }
    .tag { display: inline-block; background: #1a1a2e; border: 1px solid #533483; color: #a78bfa; border-radius: 6px; padding: 2px 8px; font-size: 11px; margin: 2px; }
  </style>
</head>
<body>
  <div class="header">
    <div style="max-width:1000px;margin:0 auto">
      <h1>React Auto-Tester <span>Report</span></h1>
      <p>Project: ${pkg.name || 'Unknown'} &nbsp;|&nbsp; Generated: ${report.timestamp} &nbsp;|&nbsp; Path: ${absPath}</p>
    </div>
  </div>

  <div class="container">

    <!-- Stats Cards -->
    <div class="cards">
      <div class="card">
        <div class="num green">${components.length}</div>
        <div class="lbl">Components Found</div>
      </div>
      <div class="card">
        <div class="num blue">${testFilesCreated}</div>
        <div class="lbl">Test Files Created</div>
      </div>
      <div class="card">
        <div class="num green">${testPassed}</div>
        <div class="lbl">Tests Passed</div>
      </div>
      <div class="card">
        <div class="num ${testFailed > 0 ? 'yellow' : 'green'}">${testFailed}</div>
        <div class="lbl">Tests Failed*</div>
      </div>
      <div class="card">
        <div class="num purple">${report.steps.filter(s=>s.status==='ok').length}/${report.steps.length}</div>
        <div class="lbl">Steps Success</div>
      </div>
    </div>

    <!-- Steps -->
    <div class="section">
      <h2>⚙️ Setup Steps</h2>
      ${report.steps.map(s => `
        <div class="step-row">
          <span class="badge badge-${s.status}">${s.status.toUpperCase()}</span>
          <span class="step-name">${s.name}</span>
          <span class="step-detail">${s.detail}</span>
        </div>
      `).join('')}
    </div>

    <!-- Components Found -->
    <div class="section">
      <h2>🔍 Components Scanned (${components.length})</h2>
      <div class="file-grid">
        ${components.map(c => `<div class="file-chip">📄 ${c.rel}</div>`).join('')}
      </div>
    </div>

    <!-- Test Files Created -->
    ${testFilesCreated > 0 ? `
    <div class="section">
      <h2>🧪 Test Files Created (${testFilesCreated})</h2>
      <div class="file-grid">
        ${report.testFiles.map(f => `<div class="file-chip" style="color:#4ade80">✅ ${f}</div>`).join('')}
      </div>
      <p style="color:#888;font-size:12px;margin-top:12px">* Template tests hain — apne component ke hisaab se customize karo</p>
    </div>
    ` : ''}

    <!-- Next Steps -->
    <div class="section">
      <h2>🚀 Ab Kya Karna Hai</h2>
      <p style="color:#888;font-size:13px;margin-bottom:12px">Yeh commands run karo apne project mein:</p>
      <div class="cmd-box">npm test &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; # ek baar run</div>
      <div class="cmd-box">npm run test:watch &nbsp; # watch mode (save pe auto-run)</div>
      <div class="cmd-box">npm run test:report &nbsp;# verbose output</div>
      <br>
      <p style="color:#888;font-size:13px;margin-bottom:8px">Generated test files customize karo:</p>
      ${report.testFiles.slice(0,3).map(f => `
        <div class="cmd-box">src/${f}</div>
      `).join('')}
    </div>

    <!-- Test Output -->
    <div class="section">
      <h2>📋 Test Output Log</h2>
      <pre>${testOutput.substring(0, 3000) || 'No output captured'}</pre>
    </div>

    <!-- Errors -->
    ${report.errors.length > 0 ? `
    <div class="section">
      <h2>❌ Errors</h2>
      ${report.errors.map(e => `<div style="color:#f87171;font-size:13px;padding:6px 0">⚠ ${e}</div>`).join('')}
    </div>
    ` : ''}

  </div>

  <div class="footer">
    React Auto-Tester &nbsp;•&nbsp; Vite + React Testing Library &nbsp;•&nbsp; ${report.timestamp}
  </div>
</body>
</html>`;

const reportPath = path.join(absPath, 'test-report.html');
fs.writeFileSync(reportPath, htmlReport);
log.ok(`Report save hua: ${reportPath}`);
addStep('HTML Report', 'ok', 'test-report.html');

// ─── Final Summary ─────────────────────────────────────────────────────────────
console.log(`\n${C.bold}${C.green}╔═══════════════════════════════════════╗`);
console.log(`║        SETUP COMPLETE! 🎉              ║`);
console.log(`╚═══════════════════════════════════════╝${C.reset}\n`);

log.ok(`Components found:     ${components.length}`);
log.ok(`Test files created:   ${testFilesCreated}`);
log.ok(`Tests passed:         ${testPassed}`);
testFailed > 0 && log.warn(`Tests failed:         ${testFailed} (customize karo)`);
log.ok(`Report:               ${absPath}/test-report.html`);

console.log(`\n${C.cyan}${C.bold}Ab karo:${C.reset}`);
console.log(`  ${C.yellow}cd ${absPath}${C.reset}`);
console.log(`  ${C.yellow}npm test${C.reset}         — tests run karo`);
console.log(`  ${C.yellow}npm run test:watch${C.reset} — watch mode`);
console.log(`\n  Browser mein kholo: ${C.cyan}test-report.html${C.reset}\n`);




/*
# Option 1: project folder ke andar se run karo
node setup-tests.js .

# Option 2: kisi bhi project pe run karo path de ke
node setup-tests.js C:/Users/tera-naam/my-react-app

# Option 3: agar type:module warning aaye toh
node --input-type=module < setup-tests.js .

*/









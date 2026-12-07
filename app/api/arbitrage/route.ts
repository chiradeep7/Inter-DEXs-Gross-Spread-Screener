import { NextRequest, NextResponse } from 'next/server';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs/promises';
import path from 'node:path';
import { runNativeArbitrageEngine, type ScanExecutionResult } from '@/lib/polygon_engine';

const execFileAsync = promisify(execFile);

const PYTHON_CANDIDATE_BINS = [
  'python3',
  '/usr/bin/python3',
  '/usr/local/bin/python3',
  'python',
  '/usr/bin/python',
];

async function tryRunPythonScript(
  scriptPath: string,
  args: string[]
): Promise<ScanExecutionResult | null> {
  for (const bin of PYTHON_CANDIDATE_BINS) {
    try {
      const { stdout } = await execFileAsync(bin, [scriptPath, ...args], {
        timeout: 40000,
        maxBuffer: 10 * 1024 * 1024,
      });
      const trimmed = stdout.trim();
      if (trimmed) {
        return JSON.parse(trimmed) as ScanExecutionResult;
      }
    } catch (err: unknown) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      // Only try next candidate binary path when the binary itself does not exist
      if (code === 'ENOENT') {
        continue;
      }
      break;
    }
  }
  return null;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const minSpread = Number(searchParams.get('minSpread')) || 1.0;
    const minTokenTvl = Number(searchParams.get('minTokenTvl')) || 10.0;
    const minUsdtTvl = Number(searchParams.get('minUsdtTvl')) || 10.0;
    const tradeSize = Number(searchParams.get('tradeSize')) || 2000.0;
    const minNetProfit = Number(searchParams.get('minNetProfit')) || 2.0;

    const scriptPath = path.join(process.cwd(), 'scripts', 'polygon_dex_arbitrage.py');
    let pythonSourceCode = '';
    try {
      pythonSourceCode = await fs.readFile(scriptPath, 'utf-8');
    } catch {
      pythonSourceCode = '# scripts/polygon_dex_arbitrage.py';
    }

    const cliArgs = [
      '--min-spread',
      String(minSpread),
      '--min-token-tvl',
      String(minTokenTvl),
      '--min-usdt-tvl',
      String(minUsdtTvl),
      '--trade-size',
      String(tradeSize),
      '--min-net-profit',
      String(minNetProfit),
      '--json',
    ];

    // 1. Attempt execution via local Python 3 interpreter if present in container
    let parsedResult = await tryRunPythonScript(scriptPath, cliArgs);

    // 2. Seamless fallback to native runtime engine (prevents `spawn python3 ENOENT` in slim containers)
    if (!parsedResult) {
      parsedResult = await runNativeArbitrageEngine(
        minSpread,
        minTokenTvl,
        minUsdtTvl,
        tradeSize,
        minNetProfit
      );
    }

    return NextResponse.json({
      ok: true,
      result: parsedResult,
      pythonSourceCode,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown execution error';
    return NextResponse.json(
      {
        ok: false,
        error: message,
      },
      { status: 500 }
    );
  }
}

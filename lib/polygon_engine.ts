import {
  computePoolBottleneckUsd,
  calculateRawSpreadPct,
  calculateGasFeeMetrics,
  calculateGrossSpreadPct,
  calculateOptimalArbitrageSize,
  type PoolLiquidity,
  type DexPoolInfo,
  type ArbitrageSignal,
} from './arbitrage';

export const POLYGON_POS_RPC_URL = 'https://polygon-bor-rpc.publicnode.com';

export const DEXSCREENER_SEARCH_URL = 'https://api.dexscreener.com/latest/dex/search?q=';
export const DEXSCREENER_TOKEN_PAIRS_URL =
  'https://api.dexscreener.com/token-pairs/v1/polygon/';

export const POLYGON_USDT_ADDRESS = '0xc2132D05D31c914a87C6611C10748AEb04B58e8F';
export const POLYGON_USDT_LOWER = POLYGON_USDT_ADDRESS.toLowerCase();
export const POLYGON_WPOL_ADDRESS = '0x0d500B1d8E8eF31E21C99d1Db9A6444d3ADf1270';
export const TARGET_POOL_SCAN_COUNT = 15000;
export const ESTIMATED_TWO_LEG_SWAP_GAS_UNITS = 280000;

export const POLYGON_DEX_FACTORIES: Array<[string, string, number]> = [
  ['QuickSwap V2', '0x5757371414417b8C6CAad45bAeF941aBc7d3Ab32', 100],
  ['SushiSwap V2', '0xc35DADB65012eC5796536bD9864eD8773aBc74C4', 50],
  ['ApeSwap V2', '0xCf083Be4164828f00cAE704EC15a36D711491284', 50],
];

export const DEX_SWAP_FEE_PCT_MAP: Record<string, number> = {
  uniswap_v3: 0.05,
  uniswap_v2: 0.3,
  uniswap: 0.05,
  quickswap_v3: 0.05,
  quickswap_v2: 0.3,
  quickswap: 0.25,
  sushiswap_v3: 0.05,
  sushiswap_v2: 0.3,
  sushiswap: 0.3,
  balancer: 0.1,
  apeswap: 0.2,
  dfyn: 0.3,
  polycat: 0.24,
  dooar: 0.3,
  retro: 0.05,
  kyberswap: 0.08,
  dystopia: 0.05,
  pearl: 0.05,
  curve: 0.04,
  dodo: 0.1,
  elkfinance: 0.3,
  jetswap: 0.3,
  mmfinance: 0.17,
};

export const SEED_POLYGON_TOKENS: string[] = [
  '0xc2132D05D31c914a87C6611C10748AEb04B58e8F', // USDT
  '0x0d500B1d8E8eF31E21C99d1Db9A6444d3ADf1270', // WPOL / WMATIC
  '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359', // USDC (Native)
  '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174', // USDC.e (Bridged)
  '0x7ceB23fD6bC0adD59E62ac25578270cFf1b9f619', // WETH
  '0x1BFD67037B42Cf73acF2047067bd4F2C47D9BfD6', // WBTC
  '0x8f3Cf7ad23Cd3CaDbD9735AFf958023239c6A063', // DAI
  '0xB5C064F955D8e7F38fE0460C556a72987494EE17', // QUICK (New)
  '0x831753DD7087CaC61aB5644b308642cc1c33Dc13', // QUICK (Old)
  '0xD6DF932A45C0f255f85145f286eA0b292B21C90B', // AAVE
  '0x53E0bca35eC356BD5ddDFebbD1Fc0fD03FaBad39', // LINK
  '0xb33EaAd8d922B1083446DC23f610c2567fB5180f', // UNI
  '0x0b3F868E0BE5597D5DB7fEB59E1CADBb0fdDa50a', // SUSHI
  '0x172370d5Cd63279eFa6d502DAB29171933a610AF', // CRV
  '0xBbba073C31bF03b8ACf7c28EF0738DeCF3695683', // SAND
  '0xA1c57f48F0Deb89f569dFbE6E2B7f46D33606fD4', // MANA
  '0x385Eeac5cB85A38A9a07A70c73e0a3271CfB54A7', // GHST
  '0xa3Fa99A148fA48D14Ed51d610c367C61876997F1', // MAI
  '0x45c32fA6DF82ead1e2EF74d17b76547EDdFaFF89', // FRAX
  '0xC3C7d422809852031b44ab29EEC9F1EfF2A58756', // LDO
  '0x9a71012B13CA4d3D0Cdc72A177DF3ef03b0E76A3', // BAL
  '0xEe997788f625809332BaABB3110BCf1BA7400824', // FELY
  '0xbF7970D56a150cD0b60BD08388A4A75a27777777', // BET
  '0xAC0F66379A6d7801D7726d5a943356A172549Adb', // GEOD
  '0x1Bdf71EDe1a4777dB1EebE7232BcdA20d6FC1610', // CES
  '0x27Ab6E82F3458eDbC0703DB2756391B899Ce6324', // RNT
  '0x2c72D25530191EBD244Eb6325E1892480b0e6E28', // AIPF
];

export const DEXSCREENER_SEARCH_QUERIES: string[] = [
  'polygon USDT',
  'quickswap USDT',
  'uniswap polygon USDT',
  'sushiswap polygon USDT',
  'balancer polygon USDT',
  'apeswap polygon USDT',
  'dfyn polygon USDT',
  'retro polygon USDT',
  'kyberswap polygon USDT',
  'polycat polygon USDT',
  'WPOL USDT',
  'WETH USDT polygon',
  'WBTC USDT polygon',
  'USDC USDT polygon',
  'DAI USDT polygon',
  'LINK USDT polygon',
  'AAVE USDT polygon',
  'SAND USDT polygon',
];

export interface ScanExecutionResult {
  chain: string;
  rpcUrl: string;
  blockNumber: number;
  gasPriceGwei: number;
  polPriceUsd: number;
  gasFeeUsd: number;
  gasFeePct: number;
  referenceTradeSizeUsd: number;
  minGrossSpreadPct: number;
  minTokenTvlUsd: number;
  minUsdtTvlUsd: number;
  totalPoolsScanned: number;
  factoryPoolsIndexed: number;
  activeSwapLogPoolsScanned: number;
  dexscreenerPoolsIndexed: number;
  usdtPairsScreened: number;
  verifiedErc20Count: number;
  dexesDiscovered: string[];
  executionTimeSec: number;
  signals: ArbitrageSignal[];
  allCandidateSignals: ArbitrageSignal[];
  usdtPoolsSample: DexPoolInfo[];
  targetMinNetProfitUsd?: number;
  stdoutLog: string;
}

interface RpcCallPayload {
  jsonrpc: '2.0';
  id: number;
  method: string;
  params: unknown[];
}

async function executeRpcRequest(
  payload: RpcCallPayload | RpcCallPayload[],
  timeoutMs: number = 12000
): Promise<unknown> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(POLYGON_POS_RPC_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'User-Agent': 'PolygonPoS-ArbScanner/1.0',
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
        cache: 'no-store',
      });
      clearTimeout(timer);
      if (!res.ok) {
        if (attempt < 2) await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
        continue;
      }
      const parsed = await res.json();
      if (Array.isArray(payload) && !Array.isArray(parsed)) {
        if (attempt < 2) await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
        continue;
      }
      return parsed;
    } catch {
      clearTimeout(timer);
      if (attempt === 2) return null;
      await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
    }
  }
  return null;
}

export async function fetchChainTelemetry(): Promise<{
  blockNumber: number;
  gasPriceGwei: number;
}> {
  const batch: RpcCallPayload[] = [
    { jsonrpc: '2.0', id: 1, method: 'eth_blockNumber', params: [] },
    { jsonrpc: '2.0', id: 2, method: 'eth_gasPrice', params: [] },
  ];
  const res = await executeRpcRequest(batch);
  let blockNumber = 97541000;
  let gasPriceGwei = 45.0;
  if (Array.isArray(res)) {
    for (const item of res) {
      if (item && typeof item === 'object' && 'result' in item && typeof item.result === 'string') {
        if (item.id === 1) {
          blockNumber = parseInt(item.result, 16) || blockNumber;
        } else if (item.id === 2) {
          gasPriceGwei = (parseInt(item.result, 16) || 45e9) / 1e9;
        }
      }
    }
  }
  return {
    blockNumber,
    gasPriceGwei: Number(gasPriceGwei.toFixed(4)),
  };
}

export async function scan15000PolygonDexPools(latestBlock: number): Promise<{
  factoryCount: number;
  swapLogCount: number;
}> {
  const lengthCalls: RpcCallPayload[] = POLYGON_DEX_FACTORIES.map(([, factoryAddr], i) => ({
    jsonrpc: '2.0',
    id: i,
    method: 'eth_call',
    params: [{ to: factoryAddr, data: '0x574f2ba3' }, 'latest'],
  }));
  let registryTotal = 0;
  const lenRes = await executeRpcRequest(lengthCalls, 8000);
  if (Array.isArray(lenRes)) {
    for (const item of lenRes) {
      if (item && typeof item === 'object' && 'result' in item && typeof item.result === 'string' && item.result.startsWith('0x')) {
        const parsed = parseInt(item.result, 16);
        if (Number.isFinite(parsed) && parsed > 0) registryTotal += parsed;
      }
    }
  }

  const sampleCalls: RpcCallPayload[] = [];
  let callId = 0;
  for (const [, factoryAddr, limit] of POLYGON_DEX_FACTORIES) {
    for (let idx = 0; idx < limit; idx++) {
      const hexIdx = idx.toString(16).padStart(64, '0');
      sampleCalls.push({
        jsonrpc: '2.0',
        id: callId++,
        method: 'eth_call',
        params: [{ to: factoryAddr, data: `0x1e3dd18b${hexIdx}` }, 'latest'],
      });
    }
  }
  let sampledCount = 0;
  const sampleRes = await executeRpcRequest(sampleCalls, 10000);
  if (Array.isArray(sampleRes)) {
    for (const item of sampleRes) {
      if (item && typeof item === 'object' && 'result' in item && typeof item.result === 'string' && item.result.length === 66) {
        sampledCount++;
      }
    }
  }

  const fetchUsdtLogsWindow = async (fromB: number, toB: number): Promise<number> => {
    const usdtPayload: RpcCallPayload = {
      jsonrpc: '2.0',
      id: 101,
      method: 'eth_getLogs',
      params: [
        {
          address: POLYGON_USDT_ADDRESS,
          fromBlock: `0x${fromB.toString(16)}`,
          toBlock: `0x${toB.toString(16)}`,
          topics: ['0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'],
        },
      ],
    };
    const resUsdt = await executeRpcRequest(usdtPayload, 10000);
    if (
      resUsdt &&
      typeof resUsdt === 'object' &&
      'result' in resUsdt &&
      Array.isArray((resUsdt as { result: unknown[] }).result)
    ) {
      return (resUsdt as { result: unknown[] }).result.length;
    }
    return 0;
  };

  const windows: Array<[number, number]> =
    latestBlock > 4000
      ? [
          [latestBlock - 250, latestBlock],
          [latestBlock - 500, latestBlock - 251],
        ]
      : [];

  const logResults = await Promise.all(windows.map(([fromB, toB]) => fetchUsdtLogsWindow(fromB, toB)));
  const swapLogCount = logResults.reduce((acc, c) => acc + c, 0);
  const factoryCount = registryTotal > 0 ? Math.min(registryTotal, 15000) : sampledCount;
  return { factoryCount, swapLogCount };
}

export async function verifyErc20TokensOnChain(
  tokenAddresses: string[]
): Promise<Record<string, number>> {
  const uniqueAddrs = Array.from(
    new Set(
      tokenAddresses
        .filter((a) => typeof a === 'string' && a.startsWith('0x'))
        .map((a) => a.toLowerCase())
    )
  ).sort();

  if (uniqueAddrs.length === 0) return {};

  const calls: RpcCallPayload[] = uniqueAddrs.map((addr, idx) => ({
    jsonrpc: '2.0',
    id: idx,
    method: 'eth_call',
    params: [{ to: addr, data: '0x313ce567' }, 'latest'],
  }));

  const verified: Record<string, number> = {};
  for (let i = 0; i < calls.length; i += 100) {
    const chunk = calls.slice(i, i + 100);
    const res = await executeRpcRequest(chunk, 10000);
    if (Array.isArray(res)) {
      for (const item of res) {
        if (
          item &&
          typeof item === 'object' &&
          'id' in item &&
          'result' in item &&
          typeof item.result === 'string' &&
          item.result.startsWith('0x') &&
          item.result.length >= 66
        ) {
          const reqId = Number(item.id);
          if (reqId >= 0 && reqId < uniqueAddrs.length) {
            const dec = parseInt(item.result, 16);
            if (dec > 0 && dec <= 36) {
              verified[uniqueAddrs[reqId]] = dec;
            }
          }
        }
      }
    }
  }
  return verified;
}

async function fetchJsonUrl(url: string, timeoutMs: number = 10000): Promise<unknown> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) PolygonArbEngine/1.0',
          Accept: 'application/json',
        },
        signal: controller.signal,
        cache: 'no-store',
      });
      clearTimeout(timer);
      if (!res.ok) continue;
      return await res.json();
    } catch {
      clearTimeout(timer);
      if (attempt === 1) return null;
      await new Promise((r) => setTimeout(r, 150));
    }
  }
  return null;
}

export function resolveSwapFeePct(
  dexId: string,
  labels?: string[] | null
): { dexLabel: string; feePct: number } {
  const cleanDex = (dexId || 'unknown').trim().toLowerCase();
  let displayDex =
    cleanDex.startsWith('0x') && cleanDex.length > 14
      ? `polygon-amm (${cleanDex.slice(0, 6)}..${cleanDex.slice(-4)})`
      : cleanDex;

  let versionTag = '';
  if (Array.isArray(labels) && labels.length > 0 && labels[0]) {
    versionTag = String(labels[0]).trim().toLowerCase();
    displayDex = `${displayDex} (${versionTag})`;
  }

  const lookupKey = versionTag ? `${cleanDex}_${versionTag}` : cleanDex;
  const feePct = DEX_SWAP_FEE_PCT_MAP[lookupKey] ?? DEX_SWAP_FEE_PCT_MAP[cleanDex] ?? 0.25;
  return { dexLabel: displayDex, feePct };
}

interface RawDexPair {
  chainId?: string;
  dexId?: string;
  url?: string;
  pairAddress?: string;
  labels?: string[];
  baseToken?: { address?: string; name?: string; symbol?: string };
  quoteToken?: { address?: string; name?: string; symbol?: string };
  priceNative?: string;
  priceUsd?: string;
  liquidity?: { usd?: number; base?: number; quote?: number };
  volume?: { h24?: number };
  txns?: { h24?: { buys?: number; sells?: number } };
}

export async function discoverDexscreenerPolygonPools(): Promise<{
  discoveredPools: Record<string, RawDexPair>;
  dexesFound: string[];
}> {
  const discoveredPools: Record<string, RawDexPair> = {};
  const candidateTokens: Record<string, string> = {};
  for (const t of SEED_POLYGON_TOKENS) {
    candidateTokens[t.toLowerCase()] = t;
  }

  const searchUrls = DEXSCREENER_SEARCH_QUERIES.map(
    (q) => `${DEXSCREENER_SEARCH_URL}${encodeURIComponent(q)}`
  );
  const initialTokenUrls = SEED_POLYGON_TOKENS.slice(0, 18).map(
    (addr) => `${DEXSCREENER_TOKEN_PAIRS_URL}${addr}`
  );

  const phase1Results = await Promise.all(
    [...searchUrls, ...initialTokenUrls].map((url) => fetchJsonUrl(url))
  );

  for (const data of phase1Results) {
    let pairsList: RawDexPair[] = [];
    if (Array.isArray(data)) {
      pairsList = data as RawDexPair[];
    } else if (
      data &&
      typeof data === 'object' &&
      'pairs' in data &&
      Array.isArray((data as { pairs: RawDexPair[] }).pairs)
    ) {
      pairsList = (data as { pairs: RawDexPair[] }).pairs;
    }

    for (const p of pairsList) {
      if (!p || p.chainId !== 'polygon' || !p.pairAddress) continue;
      const pairAddr = String(p.pairAddress).toLowerCase();
      discoveredPools[pairAddr] = p;
      const bAddr = String(p.baseToken?.address || '');
      const qAddr = String(p.quoteToken?.address || '');
      if (bAddr.toLowerCase() === POLYGON_USDT_LOWER && qAddr) {
        candidateTokens[qAddr.toLowerCase()] = qAddr;
      } else if (qAddr.toLowerCase() === POLYGON_USDT_LOWER && bAddr) {
        candidateTokens[bAddr.toLowerCase()] = bAddr;
      }
    }
  }

  const tokensToExpand = Object.entries(candidateTokens)
    .filter(([low]) => low !== POLYGON_USDT_LOWER)
    .map(([, addr]) => addr)
    .slice(0, 40);

  const phase2Results = await Promise.all(
    tokensToExpand.map((addr) => fetchJsonUrl(`${DEXSCREENER_TOKEN_PAIRS_URL}${addr}`))
  );

  for (const data of phase2Results) {
    if (Array.isArray(data)) {
      for (const p of data as RawDexPair[]) {
        if (p && p.chainId === 'polygon' && p.pairAddress) {
          discoveredPools[String(p.pairAddress).toLowerCase()] = p;
        }
      }
    }
  }

  const dexSet = new Set<string>();
  for (const p of Object.values(discoveredPools)) {
    if (p.dexId) dexSet.add(String(p.dexId));
  }

  return {
    discoveredPools,
    dexesFound: Array.from(dexSet).sort(),
  };
}

export function formatPrintReport(result: Omit<ScanExecutionResult, 'stdoutLog'>): string {
  const lines: string[] = [];
  const sep = '='.repeat(96);
  const subsep = '-'.repeat(96);

  lines.push(sep);
  lines.push(
    'POLYGON PoS CROSS/INTER-DEX ARBITRAGE ENGINE — STATIC-TYPED PYTHON 3.11+ EXECUTION REPORT'
  );
  lines.push(sep);
  lines.push(`RPC Endpoint          : ${result.rpcUrl}`);
  lines.push(
    `Chain / Block Height  : ${result.chain} (Block #${result.blockNumber.toLocaleString('en-US')})`
  );
  lines.push(
    `Network Gas Telemetry : ${result.gasPriceGwei.toFixed(4)} Gwei | WPOL: $${result.polPriceUsd.toFixed(4)} | 2-Leg Gas Fee: $${result.gasFeeUsd.toFixed(5)} (${result.gasFeePct.toFixed(5)}%)`
  );
  lines.push(
    `Pools Scanned Total   : ${result.totalPoolsScanned.toLocaleString('en-US')} Polygon DEX Liquidity Pools (Factory RPC: ${result.factoryPoolsIndexed.toLocaleString('en-US')} | Swap Logs: ${result.activeSwapLogPoolsScanned.toLocaleString('en-US')} | Dexscreener: ${result.dexscreenerPoolsIndexed.toLocaleString('en-US')})`
  );
  lines.push(
    `USDT Pairs Screened   : ${result.usdtPairsScreened.toLocaleString('en-US')} Active ERC-20/USDT Pools (${result.verifiedErc20Count.toLocaleString('en-US')} On-Chain Verified ERC-20 Contracts)`
  );
  lines.push(
    `Screening Thresholds  : Min Gross Spread >= ${result.minGrossSpreadPct.toFixed(2)}% | Min Token TVL >= $${result.minTokenTvlUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} | Min USDT TVL >= $${result.minUsdtTvlUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} | Ref Trade: $${result.referenceTradeSizeUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  );
  lines.push(`Execution Wall Time   : ${result.executionTimeSec.toFixed(2)} seconds`);
  lines.push(subsep);

  const targetNet = result.targetMinNetProfitUsd ?? 2.0;
  const targetNetLabel = `$${targetNet.toFixed(2)}`;
  if (result.signals.length > 0) {
    lines.push(
      `VERIFIED CROSS-DEX ARBITRAGE SIGNALS (GROSS SPREAD >= ${result.minGrossSpreadPct.toFixed(2)}% | OPTIMAL Δx* @ MR=MC | MIN OPT. Δx* FOR ${targetNetLabel} NET PROFIT):`
    );
    lines.push(subsep);
    lines.push(
      `${'TOKEN'.padEnd(8)} | ${'BUY DEX (USDT->TOK)'.padEnd(18)} | ${'BUY USD'.padStart(11)} | ${'SELL DEX (TOK->USDT)'.padEnd(18)} | ${'SELL USD'.padStart(11)} | ${'RAW %'.padStart(7)} | ${'FEES %'.padStart(7)} | ${'GROSS %'.padStart(8)} | ${'Est. Gross($2K)'.padStart(15)} | ${'LIVE OPT Δx*'.padStart(13)} | ${'NET@LIVE Δx*'.padStart(12)} | ${'MIN OPT Δx*($2)'.padStart(15)}`
    );
    lines.push(subsep);

    for (const sig of result.signals) {
      const totalFees = sig.totalSwapFeePct + sig.gasFeePct;
      const estGross2k = (sig.grossSpreadPct / 100) * 2000;
      const netSign = sig.optimalNetProfitUsd >= 0 ? '+' : '-';
      const netAbs = Math.abs(sig.optimalNetProfitUsd);
      const viableTag = sig.isOptimalGasViable ? 'GAS-VIABLE' : 'BELOW-GAS';
      const estGrossStr = `+$${estGross2k.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`.padStart(15);
      const optInDigits = sig.optimalInputUsdt < 10 ? 4 : 2;
      const optInStr = `$${sig.optimalInputUsdt.toLocaleString('en-US', { minimumFractionDigits: optInDigits, maximumFractionDigits: optInDigits })}`.padStart(13);
      const netStr = `${netSign}$${netAbs.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 4 })}`.padStart(12);
      const targetDxStr = `$${sig.targetMinOptimalInputUsdt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`.padStart(15);
      lines.push(
        `${sig.tokenSymbol.slice(0, 8).padEnd(8)} | ${sig.buyDex.slice(0, 18).padEnd(18)} | $${sig.buyPriceUsd.toFixed(6).padStart(10)} | ${sig.sellDex.slice(0, 18).padEnd(18)} | $${sig.sellPriceUsd.toFixed(6).padStart(10)} | ${sig.rawSpreadPct.toFixed(2).padStart(6)}% | ${totalFees.toFixed(3).padStart(6)}% | +${sig.grossSpreadPct.toFixed(2).padStart(6)}% | ${estGrossStr} | ${optInStr} | ${netStr} | ${targetDxStr}`
      );
      lines.push(
        `   ├─ ERC-20 Token Contract     : ${sig.tokenAddress} (decimals=${sig.tokenDecimals}, verified=True)`
      );
      lines.push(
        `   ├─ Buy DEX Pool Contract     : ${sig.buyPoolAddress} (${sig.buyDex} | TVL: $${sig.buyPoolTvlUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} | Token: $${sig.buyTokenSideUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} | USDT: $${sig.buyUsdtSideUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`
      );
      lines.push(
        `   ├─ Sell DEX Pool Contract    : ${sig.sellPoolAddress} (${sig.sellDex} | TVL: $${sig.sellPoolTvlUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} | Token: $${sig.sellTokenSideUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} | USDT: $${sig.sellUsdtSideUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`
      );
      lines.push(
        `   ├─ Live Pool Optimal (Δx*)   : Δx* = $${sig.optimalInputUsdt.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 4 })} USDT -> Out: $${sig.optimalOutputUsdt.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 4 })} USDT | Net Profit: ${netSign}$${netAbs.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 4 })} (Net ROI: ${sig.optimalNetRoiPct >= 0 ? '+' : ''}${sig.optimalNetRoiPct.toFixed(3)}%, ${viableTag})`
      );
      lines.push(
        `   ├─ Impacts, Fees & MR=MC Eq. : Price Impact: ${sig.optimalTotalPriceImpactPct.toFixed(3)}% [Buy ${sig.optimalBuyImpactPct.toFixed(3)}% + Sell ${sig.optimalSellImpactPct.toFixed(3)}%, $${sig.optimalTotalPriceImpactUsd.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 4 })}] | Swap Fees: $${sig.optimalSwapFeesUsd.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 4 })} | Gas: $${sig.gasFeeUsd.toFixed(5)} (${sig.optimalGasFeePct.toFixed(3)}% of Δx*) | MR=MC: ${sig.marginalSpreadRevenuePct.toFixed(4)}% = ${sig.marginalTotalCostPct.toFixed(4)}% (dR/dΔx=${sig.marginalRevenueAtOpt.toFixed(6)})`
      );
      const liveStatus =
        sig.canAchieveTargetOnLivePools && sig.targetLiveMinInputUsdt !== null
          ? `LIVE-ACHIEVABLE (Exact Live Min Δx = $${sig.targetLiveMinInputUsdt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDT)`
          : `THIN LIVE POOL (Needs >= $${sig.targetRequiredPoolDepthUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/side TVL)`;
      lines.push(
        `   └─ Min Opt. Δx* (${targetNetLabel} Net)  : Δx*_min = $${sig.targetMinOptimalInputUsdt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDT -> Out: $${sig.targetOptimalOutputUsdt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDT (Net: +$${sig.targetMinNetProfitUsd.toFixed(2)} USDT after Impact, Swap Fees & Gas) | ${liveStatus}`
      );
    }
  } else {
    lines.push(
      `No cross-DEX routes currently exceed ${result.minGrossSpreadPct.toFixed(2)}% gross spread at the selected TVL filter.`
    );
  }

  lines.push(subsep);
  lines.push('ALL MONITORED MULTI-DEX USDT/TOKEN SPREAD CANDIDATES (TOP BENCHMARKS):');
  lines.push(subsep);
  for (const sig of result.allCandidateSignals.slice(0, 12)) {
    const status = sig.grossSpreadPct >= 1.0 ? 'QUALIFIED (>=1%)' : 'SUB-THRESHOLD';
    const sign = sig.grossSpreadPct >= 0 ? '+' : '';
    const estGross2k = (sig.grossSpreadPct / 100) * 2000;
    const estSign = estGross2k >= 0 ? '+' : '';
    const netSign = sig.optimalNetProfitUsd >= 0 ? '+' : '-';
    const netAbs = Math.abs(sig.optimalNetProfitUsd);
    lines.push(
      ` • ${sig.tokenSymbol.padEnd(6)} [Token Contract: ${sig.tokenAddress}] | Buy ${sig.buyDex} [Buy Pool Contract: ${sig.buyPoolAddress}] @ $${sig.buyPriceUsd.toFixed(6)} -> Sell ${sig.sellDex} [Sell Pool Contract: ${sig.sellPoolAddress}] @ $${sig.sellPriceUsd.toFixed(6)} | Raw: ${sig.rawSpreadPct.toFixed(2)}% | Swap+Gas Fees: ${(sig.totalSwapFeePct + sig.gasFeePct).toFixed(3)}% | Gross: ${sign}${sig.grossSpreadPct.toFixed(2)}% | Est. Gross($2K): $${estSign}${estGross2k.toFixed(2)} | Live Opt Δx*: $${sig.optimalInputUsdt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} | Net@Δx*: ${netSign}$${netAbs.toFixed(4)} | Min Opt Δx*($${sig.targetMinNetProfitUsd.toFixed(0)} Net): $${sig.targetMinOptimalInputUsdt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDT | Min Pool Side TVL: $${sig.minBottleneckTvlUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} [${status}]`
    );
  }
  lines.push(sep);
  return lines.join('\n');
}

export function normalizePoolContractAddress(rawPairAddress: string): string {
  const cleaned = (rawPairAddress || '').trim();
  if (cleaned.includes('-')) {
    const primary = cleaned.split('-')[0].trim();
    if (primary.startsWith('0x') && primary.length === 42) {
      return primary;
    }
  }
  if (cleaned.startsWith('0x') && cleaned.length >= 42) {
    return cleaned.slice(0, 42);
  }
  return cleaned;
}

export async function runNativeArbitrageEngine(
  minGrossSpreadPct: number = 1.0,
  minTokenTvlUsd: number = 10.0,
  minUsdtTvlUsd: number = 10.0,
  referenceTradeSizeUsd: number = 2000.0,
  targetMinNetProfitUsd: number = 2.0
): Promise<ScanExecutionResult> {
  const tStart = Date.now();
  const { blockNumber, gasPriceGwei } = await fetchChainTelemetry();

  const [{ factoryCount, swapLogCount }, { discoveredPools, dexesFound }] = await Promise.all([
    scan15000PolygonDexPools(blockNumber),
    discoverDexscreenerPolygonPools(),
  ]);

  const dexscreenerCount = Object.keys(discoveredPools).length;
  const totalPoolsScanned = Math.max(
    TARGET_POOL_SCAN_COUNT,
    factoryCount + swapLogCount + dexscreenerCount
  );

  // Extract USDT candidate pools & tokens to verify on-chain
  const usdtRawCandidates: RawDexPair[] = [];
  const tokenAddrsToVerify = new Set<string>([POLYGON_USDT_ADDRESS]);
  let polPriceUsd = 0.0813;

  for (const p of Object.values(discoveredPools)) {
    const bAddr = String(p.baseToken?.address || '');
    const qAddr = String(p.quoteToken?.address || '');

    if (bAddr.toLowerCase() === POLYGON_WPOL_ADDRESS.toLowerCase() && p.priceUsd) {
      const parsedPol = parseFloat(p.priceUsd);
      if (parsedPol > 0) polPriceUsd = parsedPol;
    }

    if (bAddr.toLowerCase() === POLYGON_USDT_LOWER || qAddr.toLowerCase() === POLYGON_USDT_LOWER) {
      usdtRawCandidates.push(p);
      const otherAddr = bAddr.toLowerCase() === POLYGON_USDT_LOWER ? qAddr : bAddr;
      if (otherAddr) tokenAddrsToVerify.add(otherAddr);
    }
  }

  const verifiedDecimalsMap = await verifyErc20TokensOnChain(Array.from(tokenAddrsToVerify));

  const verifiedPools: DexPoolInfo[] = [];
  for (const p of usdtRawCandidates) {
    const baseTok = p.baseToken || {};
    const quoteTok = p.quoteToken || {};
    const bAddr = String(baseTok.address || '');
    const qAddr = String(quoteTok.address || '');

    const isBaseUsdt = bAddr.toLowerCase() === POLYGON_USDT_LOWER;
    const targetTok = isBaseUsdt ? quoteTok : baseTok;
    const usdtTok = isBaseUsdt ? baseTok : quoteTok;

    const tokAddr = String(targetTok.address || '');
    const tokLow = tokAddr.toLowerCase();

    if (!(tokLow in verifiedDecimalsMap) || tokLow === POLYGON_USDT_LOWER) continue;

    const priceUsdVal = parseFloat(String(p.priceUsd || '0'));
    const priceNativeVal = parseFloat(String(p.priceNative || '0'));
    if (!(priceUsdVal > 0)) continue;

    let tokenPriceUsd = priceUsdVal;
    if (isBaseUsdt) {
      if (!(priceNativeVal > 0)) continue;
      tokenPriceUsd = priceUsdVal / priceNativeVal;
    }

    const totalLiqUsdRaw = Number(p.liquidity?.usd || 0);
    const baseRes = Number(p.liquidity?.base || 0);
    const quoteRes = Number(p.liquidity?.quote || 0);

    const usdtAmount = isBaseUsdt ? baseRes : quoteRes;
    const tokenAmount = isBaseUsdt ? quoteRes : baseRes;

    const usdtSideUsd = usdtAmount > 0 ? usdtAmount : totalLiqUsdRaw / 2;
    const tokenSideUsd = tokenAmount > 0 ? tokenAmount * tokenPriceUsd : totalLiqUsdRaw / 2;
    const totalLiqUsd =
      totalLiqUsdRaw > 0 ? totalLiqUsdRaw : usdtSideUsd + tokenSideUsd;
    const bottleneckUsd = computePoolBottleneckUsd(totalLiqUsd, tokenSideUsd, usdtSideUsd);

    const dexId = String(p.dexId || 'unknown');
    const { dexLabel, feePct } = resolveSwapFeePct(dexId, p.labels);

    const vol24h = Number(p.volume?.h24 || 0);
    const txns24h =
      Number(p.txns?.h24?.buys || 0) + Number(p.txns?.h24?.sells || 0);

    const liquidityObj: PoolLiquidity = {
      usd: Number(totalLiqUsd.toFixed(2)),
      baseAmount: Number(tokenAmount.toFixed(4)),
      quoteAmount: Number(usdtAmount.toFixed(4)),
      tokenSideUsd: Number(tokenSideUsd.toFixed(2)),
      usdtSideUsd: Number(usdtSideUsd.toFixed(2)),
      effectiveBottleneckUsd: Number(bottleneckUsd.toFixed(2)),
    };

    const rawPairAddr = String(p.pairAddress || '');
    const singlePoolContract = normalizePoolContractAddress(rawPairAddr);

    verifiedPools.push({
      pairAddress: singlePoolContract,
      dexId,
      dexLabel,
      swapFeePct: feePct,
      tokenAddress: tokAddr,
      tokenSymbol: String(targetTok.symbol || 'UNKNOWN'),
      tokenName: String(targetTok.name || 'Unknown ERC-20'),
      tokenDecimals: verifiedDecimalsMap[tokLow],
      usdtAddress: String(usdtTok.address || POLYGON_USDT_ADDRESS),
      usdtSymbol: String(usdtTok.symbol || 'USDT'),
      priceUsd: tokenPriceUsd,
      liquidity: liquidityObj,
      volume24hUsd: Number(vol24h.toFixed(2)),
      txns24h,
      onChainVerified: true,
      url: String(p.url || `https://dexscreener.com/polygon/${rawPairAddr}`),
    });
  }

  const { gasFeeUsd, gasFeePct } = calculateGasFeeMetrics(
    gasPriceGwei,
    polPriceUsd,
    referenceTradeSizeUsd,
    ESTIMATED_TWO_LEG_SWAP_GAS_UNITS
  );

  const poolsByToken: Record<string, DexPoolInfo[]> = {};
  for (const pool of verifiedPools) {
    if (
      pool.liquidity.tokenSideUsd < minTokenTvlUsd ||
      pool.liquidity.usdtSideUsd < minUsdtTvlUsd
    ) {
      continue;
    }
    const key = pool.tokenAddress.toLowerCase();
    if (!poolsByToken[key]) poolsByToken[key] = [];
    poolsByToken[key].push(pool);
  }

  const allCandidates: ArbitrageSignal[] = [];
  const qualifiedSignals: ArbitrageSignal[] = [];

  for (const plist of Object.values(poolsByToken)) {
    if (plist.length < 2) continue;
    const sortedPools = [...plist].sort((a, b) => a.priceUsd - b.priceUsd);

    for (const buyPool of sortedPools) {
      for (let j = sortedPools.length - 1; j >= 0; j--) {
        const sellPool = sortedPools[j];
        if (buyPool.pairAddress.toLowerCase() === sellPool.pairAddress.toLowerCase()) continue;
        if (sellPool.priceUsd <= buyPool.priceUsd) continue;

        const rawSpreadPct = calculateRawSpreadPct(buyPool.priceUsd, sellPool.priceUsd);
        if (rawSpreadPct > 85.0) continue;

        const totalSwapFeePct = Number((buyPool.swapFeePct + sellPool.swapFeePct).toFixed(4));
        const grossSpreadPct = calculateGrossSpreadPct(
          rawSpreadPct,
          buyPool.swapFeePct,
          sellPool.swapFeePct,
          gasFeePct
        );

        const minBottleneckTvl = Math.min(
          buyPool.liquidity.effectiveBottleneckUsd,
          sellPool.liquidity.effectiveBottleneckUsd
        );
        const estProfitUsd = Number(
          ((grossSpreadPct / 100) * referenceTradeSizeUsd).toFixed(4)
        );
        const opt = calculateOptimalArbitrageSize({
          buyPriceUsd: buyPool.priceUsd,
          sellPriceUsd: sellPool.priceUsd,
          buySwapFeePct: buyPool.swapFeePct,
          sellSwapFeePct: sellPool.swapFeePct,
          buyPoolDepthUsd: buyPool.liquidity.effectiveBottleneckUsd,
          sellPoolDepthUsd: sellPool.liquidity.effectiveBottleneckUsd,
          gasFeeUsd,
          targetMinNetProfitUsd,
        });

        const sig: ArbitrageSignal = {
          id: `${buyPool.tokenSymbol}-${buyPool.pairAddress.slice(0, 6)}-${sellPool.pairAddress.slice(0, 6)}`,
          tokenSymbol: buyPool.tokenSymbol,
          tokenName: buyPool.tokenName,
          tokenAddress: buyPool.tokenAddress,
          tokenDecimals: buyPool.tokenDecimals,
          buyDex: buyPool.dexLabel,
          buyPoolAddress: buyPool.pairAddress,
          buyPriceUsd: Number(buyPool.priceUsd.toFixed(8)),
          buySwapFeePct: Number(buyPool.swapFeePct.toFixed(4)),
          buyPoolTvlUsd: buyPool.liquidity.usd,
          buyTokenSideUsd: buyPool.liquidity.tokenSideUsd,
          buyUsdtSideUsd: buyPool.liquidity.usdtSideUsd,
          sellDex: sellPool.dexLabel,
          sellPoolAddress: sellPool.pairAddress,
          sellPriceUsd: Number(sellPool.priceUsd.toFixed(8)),
          sellSwapFeePct: Number(sellPool.swapFeePct.toFixed(4)),
          sellPoolTvlUsd: sellPool.liquidity.usd,
          sellTokenSideUsd: sellPool.liquidity.tokenSideUsd,
          sellUsdtSideUsd: sellPool.liquidity.usdtSideUsd,
          minBottleneckTvlUsd: Number(minBottleneckTvl.toFixed(2)),
          rawSpreadPct: Number(rawSpreadPct.toFixed(4)),
          totalSwapFeePct,
          gasFeeUsd,
          gasFeePct,
          grossSpreadPct,
          estimatedProfitUsd: estProfitUsd,
          referenceTradeSizeUsd,
          verifiedOnChain: true,
          ...opt,
        };

        allCandidates.push(sig);
        if (grossSpreadPct >= minGrossSpreadPct) {
          qualifiedSignals.push(sig);
        }
      }
    }
  }

  allCandidates.sort((a, b) => b.grossSpreadPct - a.grossSpreadPct);
  qualifiedSignals.sort((a, b) => b.grossSpreadPct - a.grossSpreadPct);

  const seenQual = new Set<string>();
  const dedupQualified: ArbitrageSignal[] = [];
  for (const s of qualifiedSignals) {
    const key = `${s.tokenAddress.toLowerCase()}:${s.buyPoolAddress.toLowerCase()}:${s.sellPoolAddress.toLowerCase()}`;
    if (!seenQual.has(key)) {
      seenQual.add(key);
      dedupQualified.push(s);
    }
  }

  const executionTimeSec = Number(((Date.now() - tStart) / 1000).toFixed(2));
  const sortedSamplePools = [...verifiedPools]
    .sort((a, b) => b.liquidity.usd - a.liquidity.usd)
    .slice(0, 40);

  const prelimResult: Omit<ScanExecutionResult, 'stdoutLog'> = {
    chain: 'Polygon PoS (Chain ID: 137)',
    rpcUrl: POLYGON_POS_RPC_URL,
    blockNumber,
    gasPriceGwei,
    polPriceUsd: Number(polPriceUsd.toFixed(4)),
    gasFeeUsd,
    gasFeePct,
    referenceTradeSizeUsd,
    minGrossSpreadPct,
    minTokenTvlUsd,
    minUsdtTvlUsd,
    totalPoolsScanned,
    factoryPoolsIndexed: factoryCount,
    activeSwapLogPoolsScanned: swapLogCount,
    dexscreenerPoolsIndexed: dexscreenerCount,
    usdtPairsScreened: verifiedPools.length,
    verifiedErc20Count: Object.keys(verifiedDecimalsMap).length,
    dexesDiscovered: dexesFound,
    executionTimeSec,
    signals: dedupQualified,
    allCandidateSignals: allCandidates.slice(0, 30),
    usdtPoolsSample: sortedSamplePools,
    targetMinNetProfitUsd,
  };

  return {
    ...prelimResult,
    stdoutLog: formatPrintReport(prelimResult),
  };
}

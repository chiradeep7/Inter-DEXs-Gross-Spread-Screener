import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePoolBottleneckUsd,
  calculateRawSpreadPct,
  calculateGasFeeMetrics,
  calculateGrossSpreadPct,
  calculateOptimalArbitrageSize,
  evaluateAndFilterSignals,
  type ArbitrageSignal,
} from './arbitrage';
import { resolveSwapFeePct, formatPrintReport, normalizePoolContractAddress } from './polygon_engine';

test('computePoolBottleneckUsd returns the minimum USD liquidity across token and USDT sides', () => {
  assert.equal(computePoolBottleneckUsd(10000, 4200, 5800), 4200);
  assert.equal(computePoolBottleneckUsd(10000, 6500, 3500), 3500);
  assert.equal(computePoolBottleneckUsd(10000, 0, 0), 5000);
});

test('calculateRawSpreadPct calculates accurate cross-DEX raw spread percentage', () => {
  const spread = calculateRawSpreadPct(1.0, 1.025);
  assert.ok(Math.abs(spread - 2.5) < 1e-6);
  assert.equal(calculateRawSpreadPct(1.05, 1.0), 0);
  assert.equal(calculateRawSpreadPct(0, 1.0), 0);
});

test('calculateGasFeeMetrics computes Polygon PoS gas fee USD and percentage accurately', () => {
  const { gasFeeUsd, gasFeePct } = calculateGasFeeMetrics(100, 0.1, 1000, 320000);
  assert.equal(gasFeeUsd, 0.0032);
  assert.equal(gasFeePct, 0.00032);
});

test('calculateGrossSpreadPct deducts swap fees and gas fee percentages without deducting price impact', () => {
  const gross = calculateGrossSpreadPct(2.2, 0.3, 0.3, 0.05);
  assert.equal(gross, 1.55);
});

test('calculateOptimalArbitrageSize satisfies MR = MC (dR/dΔx = 1), strict global profit max, and exact cost accounting', () => {
  const p1 = 1.0;
  const p2 = 1.025;
  const f1Pct = 0.05;
  const f2Pct = 0.05;
  const d1 = 10000;
  const d2 = 20000;
  const gasFeeUsd = 0.0059;

  const opt = calculateOptimalArbitrageSize({
    buyPriceUsd: p1,
    sellPriceUsd: p2,
    buySwapFeePct: f1Pct,
    sellSwapFeePct: f2Pct,
    buyPoolDepthUsd: d1,
    sellPoolDepthUsd: d2,
    gasFeeUsd,
  });

  // 1. Exact closed-form marginal revenue equals 1.000000 (MR = MC)
  assert.ok(Math.abs(opt.marginalRevenueAtOpt - 1.0) < 1e-6);
  assert.ok(Math.abs(opt.marginalSpreadRevenuePct - opt.marginalTotalCostPct) < 1e-4);
  assert.equal(opt.isOptimalGasViable, true);

  // 2. Verify strict global maximum by evaluating exact 2-pool AMM profit at Δx* ± $1
  const g1 = 1 - f1Pct / 100;
  const g2 = 1 - f2Pct / 100;
  const x1 = d1;
  const y1 = d1 / p1;
  const x2 = d2;
  const y2 = d2 / p2;
  const exactProfit = (dx: number) => {
    const dy = (y1 * g1 * dx) / (x1 + g1 * dx);
    const out = (x2 * g2 * dy) / (y2 + g2 * dy);
    return out - dx - gasFeeUsd;
  };

  const profitAtOpt = exactProfit(opt.optimalInputUsdt);
  const profitBelow = exactProfit(opt.optimalInputUsdt - 1.0);
  const profitAbove = exactProfit(opt.optimalInputUsdt + 1.0);
  assert.ok(profitAtOpt > profitBelow, 'Profit at Δx* must strictly exceed profit at Δx* - 1');
  assert.ok(profitAtOpt > profitAbove, 'Profit at Δx* must strictly exceed profit at Δx* + 1');
  assert.ok(Math.abs(profitAtOpt - opt.optimalNetProfitUsd) < 1e-4);

  // 3. Verify exact numerical central-difference derivative dR/d(Δx) == 1.0
  const eps = 1e-4;
  const rev = (dx: number) => exactProfit(dx) + dx + gasFeeUsd;
  const numericDerivative = (rev(opt.optimalInputUsdt + eps) - rev(opt.optimalInputUsdt - eps)) / (2 * eps);
  assert.ok(Math.abs(numericDerivative - 1.0) < 1e-5);

  // 4. Verify exact accounting identity: RawSpreadRev = SwapFees + PriceImpact + Gas + NetProfit
  const rawSpreadRevUsd = opt.optimalInputUsdt * (p2 / p1 - 1);
  const sumComponents =
    opt.optimalSwapFeesUsd + opt.optimalTotalPriceImpactUsd + gasFeeUsd + opt.optimalNetProfitUsd;
  assert.ok(Math.abs(rawSpreadRevUsd - sumComponents) < 1e-3);
});

test('calculateOptimalArbitrageSize flags gas-unviable dust pools accurately', () => {
  // Very thin $10 pool with 1.28% spread cannot pay $0.0059 gas after AMM price impact
  const opt = calculateOptimalArbitrageSize({
    buyPriceUsd: 0.03409,
    sellPriceUsd: 0.03456,
    buySwapFeePct: 0.05,
    sellSwapFeePct: 0.05,
    buyPoolDepthUsd: 10.17,
    sellPoolDepthUsd: 24.99,
    gasFeeUsd: 0.0059,
  });

  assert.ok(opt.optimalInputUsdt > 0);
  assert.ok(opt.optimalNetProfitUsd < 0);
  assert.equal(opt.isOptimalGasViable, false);
});

test('evaluateAndFilterSignals filters by minimum 1% gross spread, minimum TVL, and recomputes optimal Δx*', () => {
  const baseOpt = calculateOptimalArbitrageSize({
    buyPriceUsd: 0.4485,
    sellPriceUsd: 0.4565,
    buySwapFeePct: 0.05,
    sellSwapFeePct: 0.05,
    buyPoolDepthUsd: 662781,
    sellPoolDepthUsd: 6250,
    gasFeeUsd: 0.01,
  });

  const sampleSignals: ArbitrageSignal[] = [
    {
      id: 'sig-1',
      tokenSymbol: 'FELY',
      tokenName: 'Felicity Token',
      tokenAddress: '0xEe997788f625809332BaABB3110BCf1BA7400824',
      tokenDecimals: 18,
      buyDex: 'uniswap (v3)',
      buyPoolAddress: '0xc810868393de87e0daA3B1f4E90c6738192d2a06',
      buyPriceUsd: 0.4485,
      buySwapFeePct: 0.05,
      buyPoolTvlUsd: 1325562,
      buyTokenSideUsd: 662781,
      buyUsdtSideUsd: 662781,
      sellDex: 'sushiswap (v3)',
      sellPoolAddress: '0x436404A45b6E430C8dc07d70dEb78a81063d3115',
      sellPriceUsd: 0.4565,
      sellSwapFeePct: 0.05,
      sellPoolTvlUsd: 12500,
      sellTokenSideUsd: 6250,
      sellUsdtSideUsd: 6250,
      minBottleneckTvlUsd: 6250,
      rawSpreadPct: 1.7837,
      totalSwapFeePct: 0.1,
      gasFeeUsd: 0.01,
      gasFeePct: 0.001,
      grossSpreadPct: 1.6827,
      estimatedProfitUsd: 16.827,
      referenceTradeSizeUsd: 1000,
      verifiedOnChain: true,
      ...baseOpt,
    },
    {
      id: 'sig-2',
      tokenSymbol: 'WPOL',
      tokenName: 'Wrapped Polygon',
      tokenAddress: '0x0d500B1d8E8eF31E21C99d1Db9A6444d3ADf1270',
      tokenDecimals: 18,
      buyDex: 'uniswap (v3)',
      buyPoolAddress: '0x9B08288C3Be4F62bbf8d1C20Ac9C5e6f9467d8B7',
      buyPriceUsd: 0.0812,
      buySwapFeePct: 0.05,
      buyPoolTvlUsd: 1500000,
      buyTokenSideUsd: 750000,
      buyUsdtSideUsd: 750000,
      sellDex: 'quickswap (v2)',
      sellPoolAddress: '0x604229c960e5CACF2aaEAc8Be68Ac07BA9dF81c3',
      sellPriceUsd: 0.0815,
      sellSwapFeePct: 0.3,
      sellPoolTvlUsd: 107000,
      sellTokenSideUsd: 53500,
      sellUsdtSideUsd: 53500,
      minBottleneckTvlUsd: 53500,
      rawSpreadPct: 0.3695,
      totalSwapFeePct: 0.35,
      gasFeeUsd: 0.01,
      gasFeePct: 0.001,
      grossSpreadPct: 0.0185,
      estimatedProfitUsd: 0.185,
      referenceTradeSizeUsd: 1000,
      verifiedOnChain: true,
      ...baseOpt,
    },
  ];

  const filtered = evaluateAndFilterSignals(sampleSignals, {
    minGrossSpreadPct: 1.0,
    minTokenTvlUsd: 100,
    minUsdtTvlUsd: 100,
    referenceTradeSizeUsd: 2000,
  });

  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].tokenSymbol, 'FELY');
  assert.ok(filtered[0].grossSpreadPct >= 1.0);
  assert.ok(filtered[0].optimalInputUsdt > 40);
  assert.equal(filtered[0].isOptimalGasViable, true);
});

test('normalizePoolContractAddress extracts only the single pool contract address from composite DEX pair IDs', () => {
  const compositeBalancerId =
    '0xD9B84F68Af362159da621473eF0f979709734dB6-0x172370d5Cd63279eFa6d502DAB29171933a610AF-0xc2132D05D31c914a87C6611C10748AEb04B58e8F';
  assert.equal(
    normalizePoolContractAddress(compositeBalancerId),
    '0xD9B84F68Af362159da621473eF0f979709734dB6'
  );

  const singlePoolAddr = '0x515dEc2C0a12CEE7614E05Bbc120a407d6da2078';
  assert.equal(normalizePoolContractAddress(singlePoolAddr), singlePoolAddr);
});

test('resolveSwapFeePct maps Polygon DEXs and version labels to accurate fee tiers', () => {
  const uniV3 = resolveSwapFeePct('uniswap', ['v3']);
  assert.equal(uniV3.dexLabel, 'uniswap (v3)');
  assert.equal(uniV3.feePct, 0.05);

  const qsV2 = resolveSwapFeePct('quickswap', ['v2']);
  assert.equal(qsV2.dexLabel, 'quickswap (v2)');
  assert.equal(qsV2.feePct, 0.3);
});

test('formatPrintReport generates the full Python terminal execution report with optimal Δx* sizing', () => {
  const opt = calculateOptimalArbitrageSize({
    buyPriceUsd: 0.4485,
    sellPriceUsd: 0.4565,
    buySwapFeePct: 0.05,
    sellSwapFeePct: 0.05,
    buyPoolDepthUsd: 662781,
    sellPoolDepthUsd: 6250,
    gasFeeUsd: 0.0057,
  });

  const report = formatPrintReport({
    chain: 'Polygon PoS (Chain ID: 137)',
    rpcUrl: 'https://polygon-bor-rpc.publicnode.com',
    blockNumber: 97541000,
    gasPriceGwei: 250.0,
    polPriceUsd: 0.0815,
    gasFeeUsd: 0.0057,
    gasFeePct: 0.000285,
    referenceTradeSizeUsd: 2000,
    minGrossSpreadPct: 1.0,
    minTokenTvlUsd: 10,
    minUsdtTvlUsd: 10,
    totalPoolsScanned: 18200,
    factoryPoolsIndexed: 4000,
    activeSwapLogPoolsScanned: 13700,
    dexscreenerPoolsIndexed: 500,
    usdtPairsScreened: 120,
    verifiedErc20Count: 43,
    dexesDiscovered: ['uniswap', 'quickswap', 'sushiswap'],
    executionTimeSec: 4.5,
    signals: [
      {
        id: 'sig-test',
        tokenSymbol: 'FELY',
        tokenName: 'Felicity Token',
        tokenAddress: '0xEe997788f625809332BaABB3110BCf1BA7400824',
        tokenDecimals: 18,
        buyDex: 'uniswap',
        buyPoolAddress: '0xc810868393de87e0daA3B1f4E90c6738192d2a06',
        buyPriceUsd: 0.4485,
        buySwapFeePct: 0.05,
        buyPoolTvlUsd: 1325562,
        buyTokenSideUsd: 662781,
        buyUsdtSideUsd: 662781,
        sellDex: 'sushiswap (v3)',
        sellPoolAddress: '0x436404A45b6E430C8dc07d70dEb78a81063d3115',
        sellPriceUsd: 0.4565,
        sellSwapFeePct: 0.05,
        sellPoolTvlUsd: 12500,
        sellTokenSideUsd: 6250,
        sellUsdtSideUsd: 6250,
        minBottleneckTvlUsd: 6250,
        rawSpreadPct: 1.7837,
        totalSwapFeePct: 0.1,
        gasFeeUsd: 0.0057,
        gasFeePct: 0.000285,
        grossSpreadPct: 1.6834,
        estimatedProfitUsd: 33.668,
        referenceTradeSizeUsd: 2000,
        verifiedOnChain: true,
        ...opt,
      },
    ],
    allCandidateSignals: [],
    usdtPoolsSample: [],
  });
  assert.ok(report.includes('POLYGON PoS CROSS/INTER-DEX ARBITRAGE ENGINE'));
  assert.ok(report.includes('https://polygon-bor-rpc.publicnode.com'));
  assert.ok(report.includes('18,200 Polygon DEX Liquidity Pools'));
  assert.ok(report.includes('Buy DEX Pool Contract     : 0xc810868393de87e0daA3B1f4E90c6738192d2a06'));
  assert.ok(report.includes('Sell DEX Pool Contract    : 0x436404A45b6E430C8dc07d70dEb78a81063d3115'));
  assert.ok(report.includes('Live Pool Optimal (Δx*)'));
  assert.ok(report.includes('Min Opt. Δx* ($2.00 Net)'));
  assert.ok(report.includes('Impacts, Fees & MR=MC Eq.'));
  assert.ok(report.includes('dR/dΔx=1.000000'));
});

test('calculateOptimalArbitrageSize proves exact closed-form minimum optimal notional Δx*_min for $2.00 net USDT profit', () => {
  const p1 = 0.4485;
  const p2 = 0.4585; // ~2.23% raw spread
  const f1Pct = 0.05;
  const f2Pct = 0.05;
  const gasFeeUsd = 0.0052;
  const targetNet = 2.0;

  const optThin = calculateOptimalArbitrageSize({
    buyPriceUsd: p1,
    sellPriceUsd: p2,
    buySwapFeePct: f1Pct,
    sellSwapFeePct: f2Pct,
    buyPoolDepthUsd: 500,
    sellPoolDepthUsd: 500,
    gasFeeUsd,
    targetMinNetProfitUsd: targetNet,
  });

  // Thin $500 pools cannot achieve $2.00 net profit
  assert.equal(optThin.canAchieveTargetOnLivePools, false);
  assert.equal(optThin.targetLiveMinInputUsdt, null);
  assert.ok(optThin.targetMinOptimalInputUsdt > 0);
  assert.ok(optThin.targetRequiredPoolDepthUsd > 500);

  // Exact output identity: Out - In - Gas == +$2.0000 USDT
  assert.ok(
    Math.abs(
      optThin.targetOptimalOutputUsdt - optThin.targetMinOptimalInputUsdt - gasFeeUsd - targetNet
    ) < 1e-3
  );

  // Closure proof: feeding required symmetric pool depth D_req back into AMM calculus must produce
  // exact optimalInputUsdt == targetMinOptimalInputUsdt, optimalNetProfitUsd == 2.0000, and dR/dΔx == 1.000000
  const optAtRequiredDepth = calculateOptimalArbitrageSize({
    buyPriceUsd: p1,
    sellPriceUsd: p2,
    buySwapFeePct: f1Pct,
    sellSwapFeePct: f2Pct,
    buyPoolDepthUsd: optThin.targetRequiredPoolDepthUsd,
    sellPoolDepthUsd: optThin.targetRequiredPoolDepthUsd,
    gasFeeUsd,
    targetMinNetProfitUsd: targetNet,
  });

  assert.ok(
    Math.abs(optAtRequiredDepth.optimalInputUsdt - optThin.targetMinOptimalInputUsdt) < 1e-2,
    `Expected ${optAtRequiredDepth.optimalInputUsdt} to equal ${optThin.targetMinOptimalInputUsdt}`
  );
  assert.ok(
    Math.abs(optAtRequiredDepth.optimalNetProfitUsd - targetNet) < 1e-3,
    `Expected net profit ${optAtRequiredDepth.optimalNetProfitUsd} to equal ${targetNet}`
  );
  assert.ok(Math.abs(optAtRequiredDepth.marginalRevenueAtOpt - 1.0) < 1e-6);
});

test('calculateOptimalArbitrageSize solves exact live-pool minimum input quadratic root when live pools yield >= $2.00 net profit', () => {
  const p1 = 1.0;
  const p2 = 1.025; // 2.5% raw spread
  const f1Pct = 0.05;
  const f2Pct = 0.05;
  const d1 = 250000;
  const d2 = 250000;
  const gasFeeUsd = 0.0052;
  const targetNet = 2.0;

  const opt = calculateOptimalArbitrageSize({
    buyPriceUsd: p1,
    sellPriceUsd: p2,
    buySwapFeePct: f1Pct,
    sellSwapFeePct: f2Pct,
    buyPoolDepthUsd: d1,
    sellPoolDepthUsd: d2,
    gasFeeUsd,
    targetMinNetProfitUsd: targetNet,
  });

  assert.equal(opt.canAchieveTargetOnLivePools, true);
  assert.ok(opt.targetLiveMinInputUsdt !== null);
  assert.ok(opt.targetLiveMinInputUsdt! > 0);
  assert.ok(opt.targetLiveMinInputUsdt! < opt.optimalInputUsdt);

  // Evaluate exact two-pool constant-product AMM net profit at targetLiveMinInputUsdt
  const g1 = 1 - f1Pct / 100;
  const g2 = 1 - f2Pct / 100;
  const x1 = d1;
  const y1 = d1 / p1;
  const x2 = d2;
  const y2 = d2 / p2;
  const dxLive = opt.targetLiveMinInputUsdt!;
  const dy = (y1 * g1 * dxLive) / (x1 + g1 * dxLive);
  const out = (x2 * g2 * dy) / (y2 + g2 * dy);
  const exactLiveNetProfit = out - dxLive - gasFeeUsd;

  assert.ok(
    Math.abs(exactLiveNetProfit - targetNet) < 1e-3,
    `Expected exact AMM net profit ${exactLiveNetProfit} at live min input ${dxLive} to equal ${targetNet}`
  );
});




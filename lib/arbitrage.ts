// Pure static-typed arbitrage math & screening logic for Polygon PoS Cross-DEX Arbitrage Scanner

export interface PoolLiquidity {
  usd: number;
  baseAmount: number;
  quoteAmount: number;
  tokenSideUsd: number;
  usdtSideUsd: number;
  effectiveBottleneckUsd: number;
}

export interface DexPoolInfo {
  pairAddress: string;
  dexId: string;
  dexLabel: string;
  swapFeePct: number;
  tokenAddress: string;
  tokenSymbol: string;
  tokenName: string;
  tokenDecimals: number;
  usdtAddress: string;
  usdtSymbol: string;
  priceUsd: number;
  liquidity: PoolLiquidity;
  volume24hUsd: number;
  txns24h: number;
  onChainVerified: boolean;
  url: string;
}

export interface ArbitrageSignal {
  id: string;
  tokenSymbol: string;
  tokenName: string;
  tokenAddress: string;
  tokenDecimals: number;
  buyDex: string;
  buyPoolAddress: string;
  buyPriceUsd: number; // Buy DEX USDT/token price in USD
  buySwapFeePct: number;
  buyPoolTvlUsd: number;
  buyTokenSideUsd: number;
  buyUsdtSideUsd: number;
  sellDex: string;
  sellPoolAddress: string;
  sellPriceUsd: number; // Sell DEX token/USDT price in USD
  sellSwapFeePct: number;
  sellPoolTvlUsd: number;
  sellTokenSideUsd: number;
  sellUsdtSideUsd: number;
  minBottleneckTvlUsd: number; // Minimum possible USD amount of TVL liquidity across both token & USDT in both pools
  rawSpreadPct: number;
  totalSwapFeePct: number;
  gasFeeUsd: number;
  gasFeePct: number;
  grossSpreadPct: number; // After deducting swap fees % and gas fees %, BEFORE deducting price impact %
  estimatedProfitUsd: number;
  referenceTradeSizeUsd: number;
  verifiedOnChain: boolean;
  // Optimal cross-DEX arbitrage input notional USDT size (Δx*) where MR = MC (price impacts + swap fees + gas viability)
  optimalInputUsdt: number;
  optimalOutputUsdt: number;
  optimalBuyImpactPct: number;
  optimalSellImpactPct: number;
  optimalTotalPriceImpactPct: number;
  optimalTotalPriceImpactUsd: number;
  optimalSwapFeesUsd: number;
  optimalGasFeePct: number;
  optimalNetProfitUsd: number;
  optimalNetRoiPct: number;
  marginalRevenueAtOpt: number; // dR/d(Δx) at Δx*, identically 1.000000 when profitable
  marginalSpreadRevenuePct: number; // (P2/P1 - 1) * 100
  marginalTotalCostPct: number; // Marginal swap fees % + marginal price impact % at Δx*
  isOptimalGasViable: boolean; // True iff R(Δx*) - Δx* - gasFeeUsd > 0
  // Minimum optimal notional USDT sizing to guarantee >= targetMinNetProfitUsd (default $2.00 USDT net profit)
  targetMinNetProfitUsd: number;
  targetMinOptimalInputUsdt: number; // Exact Δx*_min = (targetNet + G) / (sqrt(M) - 1) at MR = MC
  targetOptimalOutputUsdt: number; // Exact USDT output at Δx*_min (= Δx*_min + targetNet + G)
  targetRequiredPoolDepthUsd: number; // Min symmetric per-side pool TVL to sustain Δx*_min at MR = MC
  targetLiveMinInputUsdt: number | null; // Exact live quadratic root Δx_live where Π(Δx_live) = targetNet, or null if live pools too thin
  canAchieveTargetOnLivePools: boolean; // True iff optimalNetProfitUsd >= targetMinNetProfitUsd on live reserves
}

export interface OptimalArbitrageSizing {
  optimalInputUsdt: number;
  optimalOutputUsdt: number;
  optimalBuyImpactPct: number;
  optimalSellImpactPct: number;
  optimalTotalPriceImpactPct: number;
  optimalTotalPriceImpactUsd: number;
  optimalSwapFeesUsd: number;
  optimalGasFeePct: number;
  optimalNetProfitUsd: number;
  optimalNetRoiPct: number;
  marginalRevenueAtOpt: number;
  marginalSpreadRevenuePct: number;
  marginalTotalCostPct: number;
  isOptimalGasViable: boolean;
  targetMinNetProfitUsd: number;
  targetMinOptimalInputUsdt: number;
  targetOptimalOutputUsdt: number;
  targetRequiredPoolDepthUsd: number;
  targetLiveMinInputUsdt: number | null;
  canAchieveTargetOnLivePools: boolean;
}

export interface ArbitrageFilterConfig {
  minGrossSpreadPct: number;
  minTokenTvlUsd: number;
  minUsdtTvlUsd: number;
  referenceTradeSizeUsd: number;
  targetMinNetProfitUsd?: number;
  selectedDex?: string;
  searchQuery?: string;
}

/**
 * Computes the minimum possible bottleneck TVL in USD across both token and USDT reserves
 * in a single liquidity pool.
 */
export function computePoolBottleneckUsd(
  totalTvlUsd: number,
  tokenSideUsd: number,
  usdtSideUsd: number
): number {
  const safeTokenUsd = tokenSideUsd > 0 ? tokenSideUsd : totalTvlUsd / 2;
  const safeUsdtUsd = usdtSideUsd > 0 ? usdtSideUsd : totalTvlUsd / 2;
  return Math.max(0, Math.min(safeTokenUsd, safeUsdtUsd));
}

/**
 * Computes raw cross-DEX spread percentage:
 * ((sellPriceUsd - buyPriceUsd) / buyPriceUsd) * 100
 */
export function calculateRawSpreadPct(buyPriceUsd: number, sellPriceUsd: number): number {
  if (buyPriceUsd <= 0 || sellPriceUsd <= buyPriceUsd) {
    return 0;
  }
  return ((sellPriceUsd - buyPriceUsd) / buyPriceUsd) * 100;
}

/**
 * Computes Polygon PoS gas fee in USD for a 2-leg cross-DEX ERC-20/USDT swap
 * and converts it to a percentage of the reference trade size.
 */
export function calculateGasFeeMetrics(
  gasPriceGwei: number,
  polPriceUsd: number,
  referenceTradeSizeUsd: number,
  estimatedGasUnits: number = 320000
): { gasFeeUsd: number; gasFeePct: number } {
  if (gasPriceGwei <= 0 || polPriceUsd <= 0 || referenceTradeSizeUsd <= 0) {
    return { gasFeeUsd: 0, gasFeePct: 0 };
  }
  const gasFeePol = (gasPriceGwei * 1e-9) * estimatedGasUnits;
  const gasFeeUsd = gasFeePol * polPriceUsd;
  const gasFeePct = (gasFeeUsd / referenceTradeSizeUsd) * 100;
  return {
    gasFeeUsd: Number(gasFeeUsd.toFixed(6)),
    gasFeePct: Number(gasFeePct.toFixed(6)),
  };
}

/**
 * Computes the accurate Gross Spread Percentage:
 * Gross Spread % = Raw Spread % - (Buy Swap Fee % + Sell Swap Fee %) - Gas Fee %
 * (Explicitly deducting swap fees % and gas fees %, without deducting price impact %)
 */
export function calculateGrossSpreadPct(
  rawSpreadPct: number,
  buySwapFeePct: number,
  sellSwapFeePct: number,
  gasFeePct: number
): number {
  const totalDeductions = buySwapFeePct + sellSwapFeePct + gasFeePct;
  return Number((rawSpreadPct - totalDeductions).toFixed(4));
}

/**
 * Computes the exact closed-form optimal cross-DEX arbitrage input notional USDT size (Δx*)
 * on a 2-pool constant-product AMM path (USDT -> Token on Pool 1, Token -> USDT on Pool 2)
 * where Marginal Revenue strictly equals Marginal Total Execution Cost (Price Impacts + Swap Fees)
 * and evaluates exact Net Profit after total gas fees G:
 *
 *   Pool 1 (Buy):  X1 = D1, Y1 = D1 / P1, fee multiplier γ1 = 1 - f1
 *   Pool 2 (Sell): X2 = D2, Y2 = D2 / P2, fee multiplier γ2 = 1 - f2
 *   R(Δx) = (γ1 γ2 X2 Y1 Δx) / (X1 Y2 + γ1 (Y2 + γ2 Y1) Δx)
 *   dR/d(Δx) = 1  ==>  Δx* = (sqrt(γ1 γ2 X1 Y1 X2 Y2) - X1 Y2) / (γ1 (Y2 + γ2 Y1))
 *   Net Profit Π(Δx*) = R(Δx*) - Δx* - G
 */
export function calculateOptimalArbitrageSize(params: {
  buyPriceUsd: number;
  sellPriceUsd: number;
  buySwapFeePct: number;
  sellSwapFeePct: number;
  buyPoolDepthUsd: number;
  sellPoolDepthUsd: number;
  gasFeeUsd: number;
  targetMinNetProfitUsd?: number;
}): OptimalArbitrageSizing {
  const {
    buyPriceUsd: p1,
    sellPriceUsd: p2,
    buySwapFeePct,
    sellSwapFeePct,
    buyPoolDepthUsd: d1,
    sellPoolDepthUsd: d2,
    gasFeeUsd,
    targetMinNetProfitUsd = 2.0,
  } = params;

  const safeTargetNetUsd = Math.max(0, targetMinNetProfitUsd);
  const safeGasUsd = Math.max(0, gasFeeUsd);

  const zeroResult: OptimalArbitrageSizing = {
    optimalInputUsdt: 0,
    optimalOutputUsdt: 0,
    optimalBuyImpactPct: 0,
    optimalSellImpactPct: 0,
    optimalTotalPriceImpactPct: 0,
    optimalTotalPriceImpactUsd: 0,
    optimalSwapFeesUsd: 0,
    optimalGasFeePct: 0,
    optimalNetProfitUsd: Number((-safeGasUsd).toFixed(6)),
    optimalNetRoiPct: 0,
    marginalRevenueAtOpt: 0,
    marginalSpreadRevenuePct: 0,
    marginalTotalCostPct: 0,
    isOptimalGasViable: false,
    targetMinNetProfitUsd: Number(safeTargetNetUsd.toFixed(4)),
    targetMinOptimalInputUsdt: 0,
    targetOptimalOutputUsdt: 0,
    targetRequiredPoolDepthUsd: 0,
    targetLiveMinInputUsdt: null,
    canAchieveTargetOnLivePools: false,
  };

  if (p1 <= 0 || p2 <= p1 || d1 <= 0 || d2 <= 0) {
    return zeroResult;
  }

  const f1 = Math.max(0, buySwapFeePct) / 100;
  const f2 = Math.max(0, sellSwapFeePct) / 100;
  const g1 = 1 - f1;
  const g2 = 1 - f2;
  if (g1 <= 0 || g2 <= 0) {
    return zeroResult;
  }

  const priceRatio = p2 / p1;
  const feeAdjustedMult = g1 * g2 * priceRatio; // Zero-slippage fee-adjusted multiplier M
  const marginalSpreadRevenuePct = (priceRatio - 1) * 100;

  if (feeAdjustedMult <= 1.0) {
    return {
      ...zeroResult,
      marginalSpreadRevenuePct: Number(marginalSpreadRevenuePct.toFixed(4)),
    };
  }

  // Exact virtual constant-product reserves anchored at exact live spot prices P1 and P2
  const x1 = d1;
  const y1 = d1 / p1;
  const x2 = d2;
  const y2 = d2 / p2;

  const numCoeff = g1 * g2 * x2 * y1;
  const denConst = x1 * y2;
  const denSlope = g1 * (y2 + g2 * y1);

  const optimalDeltaX = (Math.sqrt(numCoeff * denConst) - denConst) / denSlope;
  if (!(optimalDeltaX > 0)) {
    return zeroResult;
  }

  // Exact Leg 1 execution: USDT -> Token
  const dxEff = g1 * optimalDeltaX;
  const dyOut = (y1 * dxEff) / (x1 + dxEff);
  const buyImpactPct = (dxEff / (x1 + dxEff)) * 100;

  // Exact Leg 2 execution: Token -> USDT
  const dyEff = g2 * dyOut;
  const usdtOut = (x2 * dyEff) / (y2 + dyEff);
  const sellImpactPct = (dyEff / (y2 + dyEff)) * 100;

  // Exact derivative dR/d(Δx) evaluated at Δx* (analytically 1.000000)
  const denomAtOpt = denConst + denSlope * optimalDeltaX;
  const marginalRevenueAtOpt = (numCoeff * denConst) / (denomAtOpt * denomAtOpt);

  // Exact accounting decomposition:
  // RawSpreadRevenueUsd = SwapFeesUsd + TotalPriceImpactUsd + GasFeeUsd + NetProfitUsd
  const swapFeesUsd = optimalDeltaX * priceRatio * (1 - g1 * g2);
  const feeAdjustedIdealOut = optimalDeltaX * feeAdjustedMult;
  const totalPriceImpactUsd = Math.max(0, feeAdjustedIdealOut - usdtOut);
  const totalPriceImpactPct = (1 - usdtOut / feeAdjustedIdealOut) * 100;

  const netProfitUsd = usdtOut - optimalDeltaX - safeGasUsd;
  const netRoiPct = (netProfitUsd / optimalDeltaX) * 100;
  const optimalGasFeePct = (safeGasUsd / optimalDeltaX) * 100;

  // At Δx*, marginal swap fee drag % + marginal price impact % = (P2/P1 - dR/dΔx) * 100 = (P2/P1 - 1) * 100
  const marginalTotalCostPct = (priceRatio - marginalRevenueAtOpt) * 100;

  // Exact minimum optimal notional USDT Δx*_min required to generate >= targetMinNetProfitUsd
  // At any MR=MC optimum, Π(Δx*) = Δx* * (sqrt(M) - 1) - G = targetNet  ==>  Δx*_min = (targetNet + G) / (sqrt(M) - 1)
  const sqrtM = Math.sqrt(feeAdjustedMult);
  const requiredPreGasProfit = safeTargetNetUsd + safeGasUsd;
  const targetMinOptimalInputUsdt = requiredPreGasProfit / (sqrtM - 1);
  const targetOptimalOutputUsdt = targetMinOptimalInputUsdt * sqrtM;
  const targetRequiredPoolDepthUsd =
    ((g1 + feeAdjustedMult) * requiredPreGasProfit) / ((sqrtM - 1) * (sqrtM - 1));

  // If current live pools can already yield >= targetMinNetProfitUsd, solve exact live quadratic root:
  // alpha * (Δx)^2 - ((M - 1) - alpha * K) * Δx + K = 0
  const alpha = denSlope / denConst;
  const bCoeff = feeAdjustedMult - 1 - alpha * requiredPreGasProfit;
  const discriminant = bCoeff * bCoeff - 4 * alpha * requiredPreGasProfit;
  const canAchieveTargetOnLivePools = netProfitUsd >= safeTargetNetUsd - 1e-9 && discriminant >= -1e-12;
  const targetLiveMinInputUsdt = canAchieveTargetOnLivePools
    ? Number(((bCoeff - Math.sqrt(Math.max(0, discriminant))) / (2 * alpha)).toFixed(4))
    : null;

  return {
    optimalInputUsdt: Number(optimalDeltaX.toFixed(4)),
    optimalOutputUsdt: Number(usdtOut.toFixed(4)),
    optimalBuyImpactPct: Number(buyImpactPct.toFixed(4)),
    optimalSellImpactPct: Number(sellImpactPct.toFixed(4)),
    optimalTotalPriceImpactPct: Number(totalPriceImpactPct.toFixed(4)),
    optimalTotalPriceImpactUsd: Number(totalPriceImpactUsd.toFixed(6)),
    optimalSwapFeesUsd: Number(swapFeesUsd.toFixed(6)),
    optimalGasFeePct: Number(optimalGasFeePct.toFixed(4)),
    optimalNetProfitUsd: Number(netProfitUsd.toFixed(6)),
    optimalNetRoiPct: Number(netRoiPct.toFixed(4)),
    marginalRevenueAtOpt: Number(marginalRevenueAtOpt.toFixed(6)),
    marginalSpreadRevenuePct: Number(marginalSpreadRevenuePct.toFixed(4)),
    marginalTotalCostPct: Number(marginalTotalCostPct.toFixed(4)),
    isOptimalGasViable: netProfitUsd > 0,
    targetMinNetProfitUsd: Number(safeTargetNetUsd.toFixed(4)),
    targetMinOptimalInputUsdt: Number(targetMinOptimalInputUsdt.toFixed(4)),
    targetOptimalOutputUsdt: Number(targetOptimalOutputUsdt.toFixed(4)),
    targetRequiredPoolDepthUsd: Number(targetRequiredPoolDepthUsd.toFixed(2)),
    targetLiveMinInputUsdt,
    canAchieveTargetOnLivePools,
  };
}

/**
 * Recomputes a signal's gross spread, estimated profit, and optimal AMM input size (Δx*)
 * for a custom reference trade size and checks whether it passes the user's filter criteria.
 */
export function evaluateAndFilterSignals(
  signals: ArbitrageSignal[],
  config: ArbitrageFilterConfig,
  gasFeeUsdOverride?: number
): ArbitrageSignal[] {
  const tradeSize = Math.max(10, config.referenceTradeSizeUsd);

  return signals
    .map((sig) => {
      const gasUsd = gasFeeUsdOverride !== undefined ? gasFeeUsdOverride : sig.gasFeeUsd;
      const gasFeePct = Number(((gasUsd / tradeSize) * 100).toFixed(4));
      const grossSpreadPct = calculateGrossSpreadPct(
        sig.rawSpreadPct,
        sig.buySwapFeePct,
        sig.sellSwapFeePct,
        gasFeePct
      );
      const estimatedProfitUsd = Number(((grossSpreadPct / 100) * tradeSize).toFixed(4));

      const buyDepth = computePoolBottleneckUsd(
        sig.buyPoolTvlUsd,
        sig.buyTokenSideUsd,
        sig.buyUsdtSideUsd
      );
      const sellDepth = computePoolBottleneckUsd(
        sig.sellPoolTvlUsd,
        sig.sellTokenSideUsd,
        sig.sellUsdtSideUsd
      );
      const opt = calculateOptimalArbitrageSize({
        buyPriceUsd: sig.buyPriceUsd,
        sellPriceUsd: sig.sellPriceUsd,
        buySwapFeePct: sig.buySwapFeePct,
        sellSwapFeePct: sig.sellSwapFeePct,
        buyPoolDepthUsd: buyDepth,
        sellPoolDepthUsd: sellDepth,
        gasFeeUsd: gasUsd,
        targetMinNetProfitUsd: config.targetMinNetProfitUsd ?? 2.0,
      });

      return {
        ...sig,
        gasFeeUsd: gasUsd,
        gasFeePct,
        grossSpreadPct,
        estimatedProfitUsd,
        referenceTradeSizeUsd: tradeSize,
        ...opt,
      };
    })
    .filter((sig) => {
      if (sig.grossSpreadPct < config.minGrossSpreadPct) return false;
      if (sig.buyTokenSideUsd < config.minTokenTvlUsd || sig.sellTokenSideUsd < config.minTokenTvlUsd) {
        return false;
      }
      if (sig.buyUsdtSideUsd < config.minUsdtTvlUsd || sig.sellUsdtSideUsd < config.minUsdtTvlUsd) {
        return false;
      }
      if (config.selectedDex && config.selectedDex !== 'ALL') {
        const dexMatch =
          sig.buyDex.toLowerCase().includes(config.selectedDex.toLowerCase()) ||
          sig.sellDex.toLowerCase().includes(config.selectedDex.toLowerCase());
        if (!dexMatch) return false;
      }
      if (config.searchQuery && config.searchQuery.trim() !== '') {
        const q = config.searchQuery.trim().toLowerCase();
        const matches =
          sig.tokenSymbol.toLowerCase().includes(q) ||
          sig.tokenName.toLowerCase().includes(q) ||
          sig.tokenAddress.toLowerCase().includes(q) ||
          sig.buyDex.toLowerCase().includes(q) ||
          sig.sellDex.toLowerCase().includes(q) ||
          sig.buyPoolAddress.toLowerCase().includes(q) ||
          sig.sellPoolAddress.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    })
    .sort((a, b) => b.grossSpreadPct - a.grossSpreadPct);
}

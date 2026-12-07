'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Play,
  Copy,
  Check,
  Download,
  Search,
  RefreshCw,
  Terminal,
  Code2,
  Layers,
  TrendingUp,
  ExternalLink,
  SlidersHorizontal,
  ArrowRight,
  ShieldCheck,
  Database,
} from 'lucide-react';
import {
  evaluateAndFilterSignals,
  type ArbitrageSignal,
  type DexPoolInfo,
} from '@/lib/arbitrage';

interface ScanExecutionResult {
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
  targetMinNetProfitUsd?: number;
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
  stdoutLog: string;
}

type ActiveTab = 'signals' | 'terminal' | 'python' | 'pools';

export default function ArbitrageDashboard() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('signals');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<ScanExecutionResult | null>(null);
  const [pythonCode, setPythonCode] = useState<string>('');

  // Interactive Screening Parameters
  const [minGrossSpreadPct, setMinGrossSpreadPct] = useState<number>(1.0);
  const [minTokenTvlUsd, setMinTokenTvlUsd] = useState<number>(10);
  const [minUsdtTvlUsd, setMinUsdtTvlUsd] = useState<number>(10);
  const [referenceTradeSizeUsd, setReferenceTradeSizeUsd] = useState<number>(2000);
  const [targetMinNetProfitUsd, setTargetMinNetProfitUsd] = useState<number>(2.0);
  const [selectedDex, setSelectedDex] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showSubThreshold, setShowSubThreshold] = useState<boolean>(false);

  // Copy states
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [copiedStdout, setCopiedStdout] = useState<boolean>(false);
  const [copiedAddress, setCopiedAddress] = useState<string | null>(null);

  const runLivePythonEngine = useCallback(
    async (
      spread: number,
      tokTvl: number,
      usdtTvl: number,
      tradeSize: number,
      minNetProfit: number
    ) => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          minSpread: String(spread),
          minTokenTvl: String(tokTvl),
          minUsdtTvl: String(usdtTvl),
          tradeSize: String(tradeSize),
          minNetProfit: String(minNetProfit),
        });
        const res = await fetch(`/api/arbitrage?${params.toString()}`);
        const data = await res.json();
        if (!res.ok || !data.ok) {
          throw new Error(data.error || 'Failed to execute Python arbitrage scanner');
        }
        setScanResult(data.result);
        setPythonCode(data.pythonSourceCode || '');
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Execution failed');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    let active = true;
    fetch('/api/arbitrage?minSpread=1&minTokenTvl=10&minUsdtTvl=10&tradeSize=2000&minNetProfit=2')
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (!data.ok) {
          throw new Error(data.error || 'Failed to execute Python arbitrage scanner');
        }
        setScanResult(data.result);
        setPythonCode(data.pythonSourceCode || '');
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Execution failed');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Real-time client-side recalculation of signals when parameters are adjusted
  const displayedSignals = useMemo(() => {
    if (!scanResult) return [];
    const sourceSignals = showSubThreshold
      ? scanResult.allCandidateSignals
      : scanResult.allCandidateSignals;
    return evaluateAndFilterSignals(
      sourceSignals,
      {
        minGrossSpreadPct: showSubThreshold ? -10 : minGrossSpreadPct,
        minTokenTvlUsd,
        minUsdtTvlUsd,
        referenceTradeSizeUsd,
        targetMinNetProfitUsd,
        selectedDex,
        searchQuery,
      },
      scanResult.gasFeeUsd
    );
  }, [
    scanResult,
    showSubThreshold,
    minGrossSpreadPct,
    minTokenTvlUsd,
    minUsdtTvlUsd,
    referenceTradeSizeUsd,
    targetMinNetProfitUsd,
    selectedDex,
    searchQuery,
  ]);

  const filteredPools = useMemo(() => {
    if (!scanResult) return [];
    return scanResult.usdtPoolsSample.filter((p) => {
      if (p.liquidity.tokenSideUsd < minTokenTvlUsd) return false;
      if (p.liquidity.usdtSideUsd < minUsdtTvlUsd) return false;
      if (selectedDex !== 'ALL' && !p.dexLabel.toLowerCase().includes(selectedDex.toLowerCase())) {
        return false;
      }
      if (searchQuery.trim() !== '') {
        const q = searchQuery.trim().toLowerCase();
        return (
          p.tokenSymbol.toLowerCase().includes(q) ||
          p.tokenName.toLowerCase().includes(q) ||
          p.tokenAddress.toLowerCase().includes(q) ||
          p.pairAddress.toLowerCase().includes(q) ||
          p.dexLabel.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [scanResult, minTokenTvlUsd, minUsdtTvlUsd, selectedDex, searchQuery]);

  const handleCopyCode = async () => {
    if (!pythonCode) return;
    await navigator.clipboard.writeText(pythonCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyStdout = async () => {
    if (!scanResult?.stdoutLog) return;
    await navigator.clipboard.writeText(scanResult.stdoutLog);
    setCopiedStdout(true);
    setTimeout(() => setCopiedStdout(false), 2000);
  };

  const handleCopyAddress = async (addr: string) => {
    await navigator.clipboard.writeText(addr);
    setCopiedAddress(addr);
    setTimeout(() => setCopiedAddress(null), 1500);
  };

  const handleDownloadPython = () => {
    if (!pythonCode) return;
    const blob = new Blob([pythonCode], { type: 'text/x-python;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'polygon_dex_arbitrage.py');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadCsv = () => {
    if (!displayedSignals.length) return;
    const headers = [
      'Token Symbol',
      'Token Address',
      'Decimals',
      'Buy DEX',
      'Buy Pool Address',
      'Buy Price USD (USDT/Token)',
      'Buy Swap Fee %',
      'Buy Token TVL USD',
      'Buy USDT TVL USD',
      'Sell DEX',
      'Sell Pool Address',
      'Sell Price USD (Token/USDT)',
      'Sell Swap Fee %',
      'Sell Token TVL USD',
      'Sell USDT TVL USD',
      'Raw Spread %',
      'Total Swap Fee %',
      'Gas Fee %',
      'Gross Spread %',
      'Min Bottleneck TVL USD',
      'Est. Gross($2K)',
      'Optimal Input Size dx* (USDT)',
      'Optimal Output (USDT)',
      'Buy Impact % @ dx*',
      'Sell Impact % @ dx*',
      'Total Price Impact % @ dx*',
      'Total Price Impact USD @ dx*',
      'Swap Fees USD @ dx*',
      'Gas Fee USD',
      'Gas Fee % of dx*',
      'Net Profit USD @ dx*',
      'Net ROI % @ dx*',
      'Marginal Revenue dR/d(dx)',
      'Marginal Spread Revenue %',
      'Marginal Total Cost %',
      'Gas Viable',
      'Target Min Net Profit (USDT)',
      'Min Opt Input dx* @ Target (USDT)',
      'Min Opt Output @ Target (USDT)',
      'Required Per-Side Pool TVL (USD)',
      'Live Pool Achievable',
      'Live Pool Min Input @ Target (USDT)',
    ];
    const rows = displayedSignals.map((s) => [
      s.tokenSymbol,
      s.tokenAddress,
      s.tokenDecimals,
      `"${s.buyDex}"`,
      s.buyPoolAddress,
      s.buyPriceUsd,
      s.buySwapFeePct,
      s.buyTokenSideUsd,
      s.buyUsdtSideUsd,
      `"${s.sellDex}"`,
      s.sellPoolAddress,
      s.sellPriceUsd,
      s.sellSwapFeePct,
      s.sellTokenSideUsd,
      s.sellUsdtSideUsd,
      s.rawSpreadPct,
      s.totalSwapFeePct,
      s.gasFeePct,
      s.grossSpreadPct,
      s.minBottleneckTvlUsd,
      s.estimatedProfitUsd,
      s.optimalInputUsdt,
      s.optimalOutputUsdt,
      s.optimalBuyImpactPct,
      s.optimalSellImpactPct,
      s.optimalTotalPriceImpactPct,
      s.optimalTotalPriceImpactUsd,
      s.optimalSwapFeesUsd,
      s.gasFeeUsd,
      s.optimalGasFeePct,
      s.optimalNetProfitUsd,
      s.optimalNetRoiPct,
      s.marginalRevenueAtOpt,
      s.marginalSpreadRevenuePct,
      s.marginalTotalCostPct,
      s.isOptimalGasViable,
      s.targetMinNetProfitUsd,
      s.targetMinOptimalInputUsdt,
      s.targetOptimalOutputUsdt,
      s.targetRequiredPoolDepthUsd,
      s.canAchieveTargetOnLivePools,
      s.targetLiveMinInputUsdt ?? '',
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'polygon_pos_arbitrage_signals.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const formatUsd = (val: number) => {
    if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(2)}M`;
    if (val >= 1_000) return `$${(val / 1_000).toFixed(2)}K`;
    return `$${val.toFixed(2)}`;
  };

  const formatPrice = (val: number) => {
    if (val < 0.0001) return `$${val.toFixed(8)}`;
    if (val < 1) return `$${val.toFixed(5)}`;
    return `$${val.toFixed(4)}`;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F19] text-slate-100">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="flex items-center justify-between gap-8 px-6 py-4 border-b border-slate-800/80 bg-[#0B0F19]/95 sticky top-0 z-30 backdrop-blur-md">
        <a
          href="#top"
          className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          PolygonArb Engine
        </a>

        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400"
        >
          <button
            type="button"
            onClick={() => setActiveTab('signals')}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
              activeTab === 'signals'
                ? 'text-white border-b-2 border-emerald-500'
                : 'border-b-2 border-transparent'
            }`}
          >
            Arbitrage Signals
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('terminal')}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
              activeTab === 'terminal'
                ? 'text-white border-b-2 border-emerald-500'
                : 'border-b-2 border-transparent'
            }`}
          >
            Python Print Output
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('python')}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
              activeTab === 'python'
                ? 'text-white border-b-2 border-emerald-500'
                : 'border-b-2 border-transparent'
            }`}
          >
            Static-Typed Python Stack
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pools')}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
              activeTab === 'pools'
                ? 'text-white border-b-2 border-emerald-500'
                : 'border-b-2 border-transparent'
            }`}
          >
            Verified USDT Pools
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() =>
              runLivePythonEngine(
                minGrossSpreadPct,
                minTokenTvlUsd,
                minUsdtTvlUsd,
                referenceTradeSizeUsd,
                targetMinNetProfitUsd
              )
            }
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current" />
            )}
            <span>{loading ? 'Executing Python Scan...' : 'Run Python Engine'}</span>
          </button>
        </div>
      </header>

      <main id="top" className="flex-1 max-w-[1440px] w-full mx-auto px-6 py-8 space-y-8">
        {/* Hero & Execution Telemetry Header */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-slate-800/80">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono tabular-nums">
              <span>Polygon PoS Mainnet (Chain ID 137)</span>
              <span aria-hidden="true">·</span>
              <span>PublicNode JSON-RPC Verified</span>
              <span aria-hidden="true">·</span>
              <span>USDT (0xc2132D..8e8F) Cross-DEX Spreads</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white text-balance">
              Polygon PoS Cross-DEX Arbitrage &amp; Static-Typed Python Execution Stack
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed">
              Scans 15,000+ Polygon DEX liquidity pools via PublicNode RPC
              (polygon-bor-rpc.publicnode.com) and Dexscreener APIs, verifies ERC-20 token
              contracts on-chain, computes gross arbitrage spreads, solves exact optimal live-pool
              notional USDT (&Delta;x*) where MR = MC, and derives the exact minimum optimal
              notional USDT (&Delta;x*_min) required to always generate at least $
              {targetMinNetProfitUsd.toFixed(2)} net USDT profit after price impact, swap fees, and
              Polygon gas.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadPython}
              disabled={!pythonCode}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-200 bg-slate-900 hover:bg-slate-800 border border-slate-700/80 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Python (.py)</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
              disabled={!displayedSignals.length}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-200 bg-slate-900 hover:bg-slate-800 border border-slate-700/80 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Signals CSV</span>
            </button>
          </div>
        </section>

        {/* Live Telemetry Metrics Bar */}
        <section
          aria-label="Polygon PoS Execution Telemetry"
          className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4"
        >
          <div className="p-4 bg-slate-900/60 border border-slate-800/90 rounded-lg">
            <div className="text-xs text-slate-400">DEX Pools Scanned</div>
            <div className="mt-1 text-xl font-bold font-mono tabular-nums text-white">
              {scanResult ? scanResult.totalPoolsScanned.toLocaleString() : '15,000+'}
            </div>
            <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              {scanResult
                ? `${scanResult.factoryPoolsIndexed.toLocaleString()} Factory · ${scanResult.activeSwapLogPoolsScanned.toLocaleString()} Logs`
                : 'PublicNode RPC + Dexscreener'}
            </div>
          </div>

          <div className="p-4 bg-slate-900/60 border border-slate-800/90 rounded-lg">
            <div className="text-xs text-slate-400">Verified ERC-20 / USDT Pools</div>
            <div className="mt-1 text-xl font-bold font-mono tabular-nums text-white">
              {scanResult ? `${scanResult.usdtPairsScreened} Pools` : '—'}
            </div>
            <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              {scanResult
                ? `${scanResult.verifiedErc20Count} On-Chain ERC-20s`
                : 'eth_call decimals() verified'}
            </div>
          </div>

          <div className="p-4 bg-slate-900/60 border border-slate-800/90 rounded-lg">
            <div className="text-xs text-slate-400">Qualified Signals (&ge; {minGrossSpreadPct.toFixed(1)}%)</div>
            <div className="mt-1 text-xl font-bold font-mono tabular-nums text-emerald-400">
              {scanResult
                ? displayedSignals.filter((s) => s.grossSpreadPct >= minGrossSpreadPct).length
                : '—'}
            </div>
            <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              {scanResult && displayedSignals.length > 0
                ? `Peak: +${displayedSignals[0].grossSpreadPct.toFixed(2)}% Gross`
                : 'After Swap & Gas Fees'}
            </div>
          </div>

          <div className="p-4 bg-slate-900/60 border border-slate-800/90 rounded-lg">
            <div className="text-xs text-slate-400">Polygon Block Height</div>
            <div className="mt-1 text-xl font-bold font-mono tabular-nums text-white">
              {scanResult ? `#${scanResult.blockNumber.toLocaleString()}` : '—'}
            </div>
            <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              WPOL: ${scanResult ? scanResult.polPriceUsd.toFixed(4) : '0.0813'}
            </div>
          </div>

          <div className="p-4 bg-slate-900/60 border border-slate-800/90 rounded-lg">
            <div className="text-xs text-slate-400">2-Leg Swap Gas Fee</div>
            <div className="mt-1 text-xl font-bold font-mono tabular-nums text-white">
              {scanResult ? `$${scanResult.gasFeeUsd.toFixed(4)}` : '—'}
            </div>
            <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              {scanResult
                ? `${scanResult.gasPriceGwei.toFixed(1)} Gwei (${(
                    (scanResult.gasFeeUsd / referenceTradeSizeUsd) *
                    100
                  ).toFixed(4)}%)`
                : '280,000 gas units'}
            </div>
          </div>

          <div className="p-4 bg-slate-900/60 border border-slate-800/90 rounded-lg">
            <div className="text-xs text-slate-400">Python Scan Time</div>
            <div className="mt-1 text-xl font-bold font-mono tabular-nums text-white">
              {scanResult ? `${scanResult.executionTimeSec.toFixed(2)}s` : '—'}
            </div>
            <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              {scanResult ? `${scanResult.dexesDiscovered.length} Polygon DEXs` : 'Python 3.11+'}
            </div>
          </div>
        </section>

        {/* Screening & Liquidity Filter Controls */}
        <section
          aria-label="Arbitrage Screening Controls"
          className="p-5 bg-slate-900/40 border border-slate-800/90 rounded-lg space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
              <SlidersHorizontal className="w-4 h-4 text-emerald-400" />
              <span>Gross Spread &amp; Pool Side TVL Screening Controls</span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showSubThreshold}
                  onChange={(e) => setShowSubThreshold(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
                />
                <span>Include Sub-1% Benchmark Routes</span>
              </label>

              <button
                type="button"
                onClick={() => {
                  setMinGrossSpreadPct(1.0);
                  setMinTokenTvlUsd(10);
                  setMinUsdtTvlUsd(10);
                  setReferenceTradeSizeUsd(2000);
                  setTargetMinNetProfitUsd(2.0);
                  setSelectedDex('ALL');
                  setSearchQuery('');
                  setShowSubThreshold(false);
                }}
                className="px-3 py-1.5 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3 pt-1">
            <div>
              <label
                htmlFor="min-spread-input"
                className="block text-xs font-medium text-slate-400 mb-1.5"
              >
                Min Gross Spread (%)
              </label>
              <input
                id="min-spread-input"
                type="number"
                step="0.1"
                min="0"
                max="50"
                value={minGrossSpreadPct}
                onChange={(e) => setMinGrossSpreadPct(Math.max(0, Number(e.target.value)))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-950 border border-slate-800 rounded-md text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label
                htmlFor="min-net-profit-input"
                className="block text-xs font-medium text-emerald-400/90 mb-1.5"
              >
                Min Net Profit (USDT)
              </label>
              <input
                id="min-net-profit-input"
                type="number"
                step="0.5"
                min="0.1"
                value={targetMinNetProfitUsd}
                onChange={(e) => setTargetMinNetProfitUsd(Math.max(0.1, Number(e.target.value)))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-950 border border-emerald-800/80 rounded-md text-emerald-300 focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div>
              <label
                htmlFor="min-token-tvl-input"
                className="block text-xs font-medium text-slate-400 mb-1.5"
              >
                Min Token Side TVL ($)
              </label>
              <input
                id="min-token-tvl-input"
                type="number"
                step="50"
                min="0"
                value={minTokenTvlUsd}
                onChange={(e) => setMinTokenTvlUsd(Math.max(0, Number(e.target.value)))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-950 border border-slate-800 rounded-md text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label
                htmlFor="min-usdt-tvl-input"
                className="block text-xs font-medium text-slate-400 mb-1.5"
              >
                Min USDT Side TVL ($)
              </label>
              <input
                id="min-usdt-tvl-input"
                type="number"
                step="50"
                min="0"
                value={minUsdtTvlUsd}
                onChange={(e) => setMinUsdtTvlUsd(Math.max(0, Number(e.target.value)))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-950 border border-slate-800 rounded-md text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label
                htmlFor="trade-size-input"
                className="block text-xs font-medium text-slate-400 mb-1.5"
              >
                Ref Trade Size ($)
              </label>
              <input
                id="trade-size-input"
                type="number"
                step="100"
                min="10"
                value={referenceTradeSizeUsd}
                onChange={(e) => setReferenceTradeSizeUsd(Math.max(10, Number(e.target.value)))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-950 border border-slate-800 rounded-md text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label
                htmlFor="dex-filter-select"
                className="block text-xs font-medium text-slate-400 mb-1.5"
              >
                Polygon DEX Filter
              </label>
              <select
                id="dex-filter-select"
                value={selectedDex}
                onChange={(e) => setSelectedDex(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-md text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="ALL">All Polygon DEXs</option>
                <option value="uniswap">Uniswap (V2 / V3)</option>
                <option value="quickswap">QuickSwap (V2 / V3)</option>
                <option value="sushiswap">SushiSwap (V2 / V3)</option>
                <option value="apeswap">ApeSwap</option>
                <option value="dooar">DOOAR</option>
                <option value="polycat">Polycat</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="token-search-input"
                className="block text-xs font-medium text-slate-400 mb-1.5"
              >
                Search Token / Pool
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="token-search-input"
                  type="text"
                  placeholder="Symbol or 0x address..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 text-sm bg-slate-950 border border-slate-800 rounded-md text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Workspace Mode Switcher Tabs (Mobile + Desktop Accessible) */}
        <div className="flex items-center justify-between border-b border-slate-800">
          <div role="tablist" aria-label="Workspace Views" className="flex items-center gap-2">
            <button
              role="tab"
              aria-selected={activeTab === 'signals'}
              type="button"
              onClick={() => setActiveTab('signals')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'signals'
                  ? 'border-emerald-400 text-emerald-400 bg-slate-900/60'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Verified Arbitrage Signals ({displayedSignals.length})</span>
            </button>

            <button
              role="tab"
              aria-selected={activeTab === 'terminal'}
              type="button"
              onClick={() => setActiveTab('terminal')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'terminal'
                  ? 'border-emerald-400 text-emerald-400 bg-slate-900/60'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Python Execution Print Output</span>
            </button>

            <button
              role="tab"
              aria-selected={activeTab === 'python'}
              type="button"
              onClick={() => setActiveTab('python')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'python'
                  ? 'border-emerald-400 text-emerald-400 bg-slate-900/60'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>Static-Typed Python Code Stack</span>
            </button>

            <button
              role="tab"
              aria-selected={activeTab === 'pools'}
              type="button"
              onClick={() => setActiveTab('pools')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'pools'
                  ? 'border-emerald-400 text-emerald-400 bg-slate-900/60'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>Screened Polygon USDT Pools ({filteredPools.length})</span>
            </button>
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div
            role="alert"
            className="p-4 bg-red-950/50 border border-red-800/80 rounded-lg flex items-center justify-between gap-4 text-sm text-red-200"
          >
            <span>Error running Python arbitrage engine: {error}</span>
            <button
              type="button"
              onClick={() =>
                runLivePythonEngine(
                  minGrossSpreadPct,
                  minTokenTvlUsd,
                  minUsdtTvlUsd,
                  referenceTradeSizeUsd,
                  targetMinNetProfitUsd
                )
              }
              className="px-3 py-1.5 text-xs font-semibold bg-red-900 hover:bg-red-800 text-white rounded-md whitespace-nowrap shrink-0"
            >
              Retry Scan
            </button>
          </div>
        )}

        {/* Loading State */}
        {loading && !scanResult && (
          <div className="p-12 border border-slate-800/80 rounded-lg bg-slate-900/30 text-center space-y-3">
            <RefreshCw className="w-6 h-6 text-emerald-400 animate-spin mx-auto" />
            <div className="text-sm font-medium text-slate-200">
              Executing Static-Typed Python 3.11 Arbitrage Engine on Polygon PoS...
            </div>
            <div className="text-xs text-slate-400 max-w-md mx-auto font-mono">
              Scanning 15,000+ DEX liquidity pools via PublicNode RPC (eth_call &amp; eth_getLogs)
              and Dexscreener Polygon endpoints...
            </div>
          </div>
        )}

        {/* TAB 1: VERIFIED ARBITRAGE SIGNALS TABLE + TERMINAL PREVIEW */}
        {activeTab === 'signals' && scanResult && (
          <div className="space-y-8">
            <div className="border border-slate-800/90 rounded-lg overflow-hidden bg-slate-900/30">
              <div className="px-5 py-3.5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-900/70">
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    Verified Cross-DEX ERC-20 / USDT Arbitrage Signals &amp; Min Optimal Notional
                    (&ge; ${targetMinNetProfitUsd.toFixed(2)} Net USDT)
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Gross Spread % = Raw &minus; Swap &minus; Gas &nbsp;|&nbsp; Live &Delta;x*
                    solves dR/d(&Delta;x) = 1 &nbsp;|&nbsp; Min Opt. &Delta;x* ($
                    {targetMinNetProfitUsd.toFixed(2)} Net) = (${targetMinNetProfitUsd.toFixed(2)}{' '}
                    + Gas) / (&radic;M &minus; 1)
                  </p>
                </div>
                <div className="text-xs text-slate-400 font-mono tabular-nums">
                  Showing {displayedSignals.length} route{displayedSignals.length === 1 ? '' : 's'}
                </div>
              </div>

              {displayedSignals.length === 0 ? (
                <div className="p-10 text-center space-y-3">
                  <div className="text-sm font-medium text-slate-300">
                    No cross-DEX routes match the current TVL or Gross Spread threshold.
                  </div>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    Try lowering the Min Token/USDT Side TVL filter or enable &ldquo;Include Sub-1%
                    Benchmark Routes&rdquo; to inspect tight blue-chip spreads (e.g., WPOL/USDT).
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setMinGrossSpreadPct(1.0);
                      setMinTokenTvlUsd(10);
                      setMinUsdtTvlUsd(10);
                      setShowSubThreshold(true);
                    }}
                    className="px-4 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors cursor-pointer"
                  >
                    Show All Monitored Multi-DEX Routes
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-[11px] font-semibold text-slate-400 bg-slate-950/60">
                        <th className="py-3 px-3">Verified ERC-20 Token</th>
                        <th className="py-3 px-3">Buy DEX &amp; Pool</th>
                        <th className="py-3 px-3">Sell DEX &amp; Pool</th>
                        <th className="py-3 px-3 text-right">Raw / Fees</th>
                        <th className="py-3 px-3 text-right">Gross Spread %</th>
                        <th className="py-3 px-3 text-right text-emerald-300">
                          Min Opt. &Delta;x* (${targetMinNetProfitUsd.toFixed(2)} Net)
                        </th>
                        <th className="py-3 px-3 text-right">Live Opt. &Delta;x*</th>
                        <th className="py-3 px-3 text-right">Impact + Fees @ &Delta;x*</th>
                        <th className="py-3 px-3 text-right">Live Net @ &Delta;x*</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70 text-xs font-mono tabular-nums">
                      {displayedSignals.map((sig) => {
                        const isQualified = sig.grossSpreadPct >= 1.0;
                        const totalFeePct = sig.totalSwapFeePct + sig.gasFeePct;
                        return (
                          <tr
                            key={sig.id}
                            className="hover:bg-slate-800/40 transition-colors group"
                          >
                            <td className="py-3.5 px-3 font-sans">
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-white">{sig.tokenSymbol}</span>
                                <span className="text-slate-500">·</span>
                                <span className="text-slate-400 truncate max-w-[96px]">
                                  {sig.tokenName}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 mt-1 text-[11px] font-mono text-slate-400">
                                <button
                                  type="button"
                                  onClick={() => handleCopyAddress(sig.tokenAddress)}
                                  title={`Copy ERC-20 Token Address: ${sig.tokenAddress}`}
                                  className="hover:text-emerald-300 transition-colors cursor-pointer inline-flex items-center gap-1"
                                >
                                  <span>
                                    {sig.tokenAddress.slice(0, 6)}...{sig.tokenAddress.slice(-4)}
                                  </span>
                                  {copiedAddress === sig.tokenAddress ? (
                                    <Check className="w-3 h-3 text-emerald-400" />
                                  ) : (
                                    <Copy className="w-3 h-3 opacity-60" />
                                  )}
                                </button>
                                <span>·</span>
                                <span>d={sig.tokenDecimals}</span>
                              </div>
                            </td>

                            <td className="py-3.5 px-3 font-sans">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-medium text-slate-200">{sig.buyDex}</span>
                                <span className="font-mono text-slate-100 font-semibold">
                                  {formatPrice(sig.buyPriceUsd)}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 mt-1 text-[11px] font-mono text-emerald-300/90">
                                <span className="text-slate-500">Pool:</span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyAddress(sig.buyPoolAddress)}
                                  title={`Copy Buy DEX Liquidity Pool Contract Address: ${sig.buyPoolAddress}`}
                                  className="hover:text-emerald-200 transition-colors cursor-pointer inline-flex items-center gap-1"
                                >
                                  <span>
                                    {sig.buyPoolAddress.slice(0, 6)}...{sig.buyPoolAddress.slice(-4)}
                                  </span>
                                  {copiedAddress === sig.buyPoolAddress ? (
                                    <Check className="w-3 h-3 text-emerald-400" />
                                  ) : (
                                    <Copy className="w-3 h-3 opacity-60" />
                                  )}
                                </button>
                                <a
                                  href={`https://dexscreener.com/polygon/${sig.buyPoolAddress}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={`View Buy Pool ${sig.buyPoolAddress} on Dexscreener`}
                                  className="text-slate-400 hover:text-emerald-300 transition-colors"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              </div>
                              <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                                Tok: {formatUsd(sig.buyTokenSideUsd)} · USDT:{' '}
                                {formatUsd(sig.buyUsdtSideUsd)}
                              </div>
                            </td>

                            <td className="py-3.5 px-3 font-sans">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-medium text-slate-200">{sig.sellDex}</span>
                                <span className="font-mono text-slate-100 font-semibold">
                                  {formatPrice(sig.sellPriceUsd)}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 mt-1 text-[11px] font-mono text-emerald-300/90">
                                <span className="text-slate-500">Pool:</span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyAddress(sig.sellPoolAddress)}
                                  title={`Copy Sell DEX Liquidity Pool Contract Address: ${sig.sellPoolAddress}`}
                                  className="hover:text-emerald-200 transition-colors cursor-pointer inline-flex items-center gap-1"
                                >
                                  <span>
                                    {sig.sellPoolAddress.slice(0, 6)}...
                                    {sig.sellPoolAddress.slice(-4)}
                                  </span>
                                  {copiedAddress === sig.sellPoolAddress ? (
                                    <Check className="w-3 h-3 text-emerald-400" />
                                  ) : (
                                    <Copy className="w-3 h-3 opacity-60" />
                                  )}
                                </button>
                                <a
                                  href={`https://dexscreener.com/polygon/${sig.sellPoolAddress}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={`View Sell Pool ${sig.sellPoolAddress} on Dexscreener`}
                                  className="text-slate-400 hover:text-emerald-300 transition-colors"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              </div>
                              <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                                Tok: {formatUsd(sig.sellTokenSideUsd)} · USDT:{' '}
                                {formatUsd(sig.sellUsdtSideUsd)}
                              </div>
                            </td>

                            <td className="py-3.5 px-3 text-right">
                              <div className="text-slate-200">+{sig.rawSpreadPct.toFixed(2)}%</div>
                              <div className="text-[11px] text-amber-400 mt-0.5">
                                &minus;{totalFeePct.toFixed(3)}%
                              </div>
                              <div className="text-[10px] text-slate-500">
                                ({sig.buySwapFeePct}%+{sig.sellSwapFeePct}%+gas)
                              </div>
                            </td>

                            <td className="py-3.5 px-3 text-right font-bold">
                              <span
                                className={
                                  isQualified
                                    ? 'text-emerald-400'
                                    : sig.grossSpreadPct > 0
                                    ? 'text-amber-300'
                                    : 'text-slate-400'
                                }
                              >
                                {sig.grossSpreadPct >= 0 ? '+' : ''}
                                {sig.grossSpreadPct.toFixed(2)}%
                              </span>
                              <div className="text-[10px] font-normal text-slate-300 mt-0.5">
                                Est($2K): {sig.estimatedProfitUsd >= 0 ? '+' : ''}$
                                {sig.estimatedProfitUsd.toFixed(2)}
                              </div>
                              <div className="text-[10px] font-sans font-normal text-slate-500">
                                {isQualified ? 'Verified >= 1%' : 'Sub-1% Route'}
                              </div>
                            </td>

                            <td className="py-3.5 px-3 text-right bg-emerald-950/15">
                              {sig.targetMinOptimalInputUsdt > 0 ? (
                                <>
                                  <div className="font-bold text-emerald-300">
                                    $
                                    {sig.targetMinOptimalInputUsdt.toLocaleString('en-US', {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })}{' '}
                                    <span className="text-[10px] font-normal text-emerald-400/80">
                                      USDT
                                    </span>
                                  </div>
                                  <div className="text-[10px] text-slate-300 mt-0.5">
                                    Out: $
                                    {sig.targetOptimalOutputUsdt.toLocaleString('en-US', {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })}
                                  </div>
                                  {sig.canAchieveTargetOnLivePools &&
                                  sig.targetLiveMinInputUsdt !== null ? (
                                    <div className="text-[10px] font-sans text-emerald-400">
                                      Live Min: $
                                      {sig.targetLiveMinInputUsdt.toLocaleString('en-US', {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2,
                                      })}
                                    </div>
                                  ) : (
                                    <div className="text-[10px] font-sans text-amber-300/90">
                                      Req TVL: {formatUsd(sig.targetRequiredPoolDepthUsd)}/side
                                    </div>
                                  )}
                                </>
                              ) : (
                                <div className="text-slate-500 text-[11px]">Spread &le; Fees</div>
                              )}
                            </td>

                            <td className="py-3.5 px-3 text-right">
                              <div className="font-bold text-cyan-300">
                                $
                                {sig.optimalInputUsdt.toLocaleString('en-US', {
                                  minimumFractionDigits: sig.optimalInputUsdt < 10 ? 4 : 2,
                                  maximumFractionDigits: sig.optimalInputUsdt < 10 ? 4 : 2,
                                })}{' '}
                                <span className="text-[10px] font-normal text-cyan-400/80">
                                  USDT
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-400 mt-0.5">
                                Out: $
                                {sig.optimalOutputUsdt.toLocaleString('en-US', {
                                  minimumFractionDigits: sig.optimalOutputUsdt < 10 ? 4 : 2,
                                  maximumFractionDigits: sig.optimalOutputUsdt < 10 ? 4 : 2,
                                })}
                              </div>
                              <div className="text-[10px] text-slate-500">
                                dR/d&Delta;x={sig.marginalRevenueAtOpt.toFixed(4)}
                              </div>
                            </td>

                            <td className="py-3.5 px-3 text-right">
                              <div className="text-amber-300">
                                Impact: {sig.optimalTotalPriceImpactPct.toFixed(3)}%
                              </div>
                              <div className="text-[10px] text-slate-400 mt-0.5">
                                Buy {sig.optimalBuyImpactPct.toFixed(2)}% · Sell{' '}
                                {sig.optimalSellImpactPct.toFixed(2)}%
                              </div>
                              <div className="text-[10px] text-slate-500">
                                Fee ${sig.optimalSwapFeesUsd.toFixed(4)} · Gas $
                                {sig.gasFeeUsd.toFixed(4)}
                              </div>
                            </td>

                            <td className="py-3.5 px-3 text-right">
                              <div
                                className={`font-bold ${
                                  sig.isOptimalGasViable ? 'text-emerald-400' : 'text-rose-400'
                                }`}
                              >
                                {sig.optimalNetProfitUsd >= 0 ? '+' : '-'}$
                                {Math.abs(sig.optimalNetProfitUsd).toFixed(4)}
                              </div>
                              <div className="text-[10px] text-slate-400 mt-0.5">
                                ROI: {sig.optimalNetRoiPct >= 0 ? '+' : ''}
                                {sig.optimalNetRoiPct.toFixed(3)}%
                              </div>
                              <div
                                className={`text-[10px] font-sans ${
                                  sig.isOptimalGasViable ? 'text-emerald-400/90' : 'text-rose-400/90'
                                }`}
                              >
                                {sig.isOptimalGasViable ? 'Gas-Viable' : 'Below Gas Fee'}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Live Python Print Output Console Directly Below Signals */}
            <div className="border border-slate-800/90 rounded-lg overflow-hidden bg-[#070A12]">
              <div className="px-5 py-3 border-b border-slate-800 flex items-center justify-between gap-4 bg-slate-900/70">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                  <Terminal className="w-4 h-4 text-emerald-400" />
                  <span>
                    Live Executed Python Console Print Output (scripts/polygon_dex_arbitrage.py)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyStdout}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded transition-colors cursor-pointer"
                >
                  {copiedStdout ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied Output</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Print Output</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-5 text-xs font-mono text-emerald-300/95 overflow-x-auto leading-relaxed whitespace-pre">
                {scanResult.stdoutLog}
              </pre>
            </div>
          </div>
        )}

        {/* TAB 2: FULL PYTHON PRINT OUTPUT VIEW */}
        {activeTab === 'terminal' && scanResult && (
          <div className="border border-slate-800/90 rounded-lg overflow-hidden bg-[#070A12]">
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-4 bg-slate-900/70">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Executed Python 3.11+ Terminal Print Output
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Direct stdout from executing{' '}
                  <code className="text-emerald-300 font-mono">
                    python3 scripts/polygon_dex_arbitrage.py
                  </code>{' '}
                  against Polygon PoS PublicNode RPC (polygon-bor-rpc.publicnode.com)
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyStdout}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors cursor-pointer"
              >
                {copiedStdout ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Terminal Output</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-6 text-xs font-mono text-emerald-300 overflow-x-auto leading-relaxed whitespace-pre">
              {scanResult.stdoutLog}
            </pre>
          </div>
        )}

        {/* TAB 3: STATIC-TYPED PYTHON SOURCE CODE VIEW */}
        {activeTab === 'python' && (
          <div className="border border-slate-800/90 rounded-lg overflow-hidden bg-[#070A12]">
            <div className="px-5 py-3.5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/70">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Static-Typed Python 3.11+ Arbitrage Code Stack (scripts/polygon_dex_arbitrage.py)
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Uses strict <code className="font-mono text-slate-300">from __future__ import annotations</code>,{' '}
                  <code className="font-mono text-slate-300">@dataclass(frozen=True)</code>,{' '}
                  <code className="font-mono text-slate-300">TypedDict</code>,{' '}
                  <code className="font-mono text-slate-300">Final</code>, batched PublicNode
                  JSON-RPC, and concurrent Dexscreener Polygon indexing.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors cursor-pointer"
                >
                  {copiedCode ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied Python Code</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Python Code</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPython}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-md transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .py</span>
                </button>
              </div>
            </div>
            <pre className="p-6 text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed max-h-[720px] overflow-y-auto">
              <code>{pythonCode}</code>
            </pre>
          </div>
        )}

        {/* TAB 4: VERIFIED USDT LIQUIDITY POOLS TABLE */}
        {activeTab === 'pools' && scanResult && (
          <div className="border border-slate-800/90 rounded-lg overflow-hidden bg-slate-900/30">
            <div className="px-5 py-3.5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-900/70">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  On-Chain Verified Polygon PoS ERC-20 / USDT Liquidity Pools
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Every listed token is verified on Polygon Mainnet via PublicNode RPC{' '}
                  <code className="font-mono text-slate-300">eth_call decimals()</code> and paired
                  with canonical Polygon USDT.
                </p>
              </div>
              <div className="text-xs text-slate-400 font-mono tabular-nums">
                Showing {filteredPools.length} verified USDT pools
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-[11px] font-semibold text-slate-400 bg-slate-950/60">
                    <th className="py-3 px-4">Token / Pair</th>
                    <th className="py-3 px-4">Polygon DEX</th>
                    <th className="py-3 px-4 text-right">Swap Fee</th>
                    <th className="py-3 px-4 text-right">Token Price (USD)</th>
                    <th className="py-3 px-4 text-right">Token Side TVL</th>
                    <th className="py-3 px-4 text-right">USDT Side TVL</th>
                    <th className="py-3 px-4 text-right">Total Pool TVL</th>
                    <th className="py-3 px-4 text-right">24h Volume</th>
                    <th className="py-3 px-4 text-right">Pool Contract</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 text-xs font-mono tabular-nums">
                  {filteredPools.map((pool) => (
                    <tr key={pool.pairAddress} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4 font-sans">
                        <div className="font-bold text-white">
                          {pool.tokenSymbol} / {pool.usdtSymbol}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate max-w-[180px]">
                          {pool.tokenName} (dec={pool.tokenDecimals})
                        </div>
                      </td>
                      <td className="py-3 px-4 font-sans text-slate-200">{pool.dexLabel}</td>
                      <td className="py-3 px-4 text-right text-slate-300">
                        {pool.swapFeePct.toFixed(2)}%
                      </td>
                      <td className="py-3 px-4 text-right text-white font-medium">
                        {formatPrice(pool.priceUsd)}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-300">
                        {formatUsd(pool.liquidity.tokenSideUsd)}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-300">
                        {formatUsd(pool.liquidity.usdtSideUsd)}
                      </td>
                      <td className="py-3 px-4 text-right text-emerald-400 font-medium">
                        {formatUsd(pool.liquidity.usd)}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-300">
                        {formatUsd(pool.volume24hUsd)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <a
                          href={pool.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-slate-400 hover:text-emerald-400 transition-colors"
                        >
                          <span>
                            {pool.pairAddress.slice(0, 6)}...{pool.pairAddress.slice(-4)}
                          </span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-slate-800/80 py-6 px-6 text-xs text-slate-500">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            Polygon PoS Cross-DEX Arbitrage Scanner · Static-Typed Python 3.11+ &amp; PublicNode
            JSON-RPC Verification (polygon-bor-rpc.publicnode.com)
          </div>
          <div className="font-mono tabular-nums">
            Target Token Quote: Canonical Polygon USDT (0xc2132D05D31c914a87C6611C10748AEb04B58e8F)
          </div>
        </div>
      </footer>
    </div>
  );
}

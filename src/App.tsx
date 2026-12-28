/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Layers,
  Cpu,
  Calendar,
  Play,
  CheckCircle2,
  AlertTriangle,
  DollarSign,
  FileText,
  Download,
  Shield,
  UserCheck,
  Search,
  Plus,
  ArrowRight,
  RefreshCw,
  Box,
  Truck,
  ExternalLink,
  Sliders,
  Check,
  X,
  FileSpreadsheet
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'boms' | 'mps' | 'mrp' | 'actions' | 'public' | 'audit'>('dashboard');
  const [currentUserRole, setCurrentUserRole] = useState<'ADMIN' | 'MRP_PLANNER' | 'FINANCE'>('ADMIN');
  const [currentUserEmail, setCurrentUserEmail] = useState('admin@example.com');
  
  // App Data State
  const [metadata, setMetadata] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [mrpResult, setMrpResult] = useState<any>(null);
  const [runningMrp, setRunningMrp] = useState(false);
  const [publicSkuInput, setPublicSkuInput] = useState('FG-TURBO-01');
  const [publicBomData, setPublicBomData] = useState<any>(null);
  const [publicLoading, setPublicLoading] = useState(false);

  // New BOM Form State
  const [newBomSku, setNewBomSku] = useState('FG-TURBO-01');
  const [newBomVersion, setNewBomVersion] = useState('v1.3');
  const [newBomNotes, setNewBomNotes] = useState('Updated engineering specs');

  // New MPS Form State
  const [mpsSku, setMpsSku] = useState('FG-TURBO-01');
  const [mpsDate, setMpsDate] = useState('2026-03-30');
  const [mpsQty, setMpsQty] = useState(50);
  const [mpsType, setMpsType] = useState<'CUSTOMER_ORDER' | 'FORECAST'>('CUSTOMER_ORDER');

  const fetchMetadata = async () => {
    try {
      const res = await fetch('/api/metadata', {
        headers: { 'x-user-email': currentUserEmail }
      });
      const data = await res.json();
      setMetadata(data);
      setLoading(false);
    } catch (err) {
      console.error('Failed to fetch metadata:', err);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetadata();
  }, [currentUserEmail]);

  const handleRunMrp = async () => {
    setRunningMrp(true);
    try {
      const res = await fetch('/api/mrp/run', {
        method: 'POST',
        headers: { 'x-user-email': currentUserEmail }
      });
      const data = await res.json();
      setMrpResult(data);
      await fetchMetadata();
      setActiveTab('actions');
    } catch (err) {
      console.error('MRP run failed:', err);
    } finally {
      setRunningMrp(false);
    }
  };

  const handleApproveAction = async (actionId: string) => {
    try {
      await fetch(`/api/mrp/actions/${actionId}/approve`, {
        method: 'POST',
        headers: { 'x-user-email': currentUserEmail }
      });
      await fetchMetadata();
    } catch (err) {
      console.error('Failed to approve action:', err);
    }
  };

  const handlePublicLookup = async (sku: string) => {
    setPublicLoading(true);
    try {
      const res = await fetch(`/api/public/bom/${sku}`);
      const data = await res.json();
      setPublicBomData(data);
    } catch (err) {
      console.error('Public lookup failed:', err);
    } finally {
      setPublicLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'public') {
      handlePublicLookup(publicSkuInput);
    }
  }, [activeTab]);

  if (loading || !metadata) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        <div className="flex items-center space-x-3">
          <RefreshCw className="w-8 h-8 animate-spin text-cyan-400" />
          <span className="text-lg font-mono">Loading Open BOM & MRP Engine...</span>
        </div>
      </div>
    );
  }

  const canEditBOM = currentUserRole === 'ADMIN' || currentUserRole === 'MRP_PLANNER';
  const canViewFinancials = currentUserRole === 'ADMIN' || currentUserRole === 'FINANCE';

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans">
      {/* Top Header */}
      <header className="bg-slate-950 border-b border-slate-800 px-6 py-4 flex items-center justify-between shadow-lg">
        <div className="flex items-center space-x-3">
          <div className="bg-cyan-600 p-2 rounded-lg text-white shadow-md shadow-cyan-500/20">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center space-x-2">
              <span>Open BOM & MRP Planner</span>
              <span className="text-xs px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-mono border border-cyan-500/30">v1.0-PRO</span>
            </h1>
            <p className="text-xs text-slate-400">Enterprise Bill of Materials & Material Requirements Planning Engine</p>
          </div>
        </div>

        {/* RBAC & Role Switcher */}
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800">
            <Shield className="w-4 h-4 text-emerald-400" />
            <span className="text-xs text-slate-400">Active Role:</span>
            <select
              value={currentUserRole}
              onChange={(e) => {
                const role = e.target.value as any;
                setCurrentUserRole(role);
                if (role === 'ADMIN') setCurrentUserEmail('admin@example.com');
                else if (role === 'MRP_PLANNER') setCurrentUserEmail('planner@example.com');
                else setCurrentUserEmail('finance@example.com');
              }}
              className="bg-slate-800 text-xs font-semibold text-cyan-300 rounded px-2 py-1 border border-slate-700 focus:outline-none focus:ring-1 focus:ring-cyan-500"
            >
              <option value="ADMIN">ADMIN (Full Access)</option>
              <option value="MRP_PLANNER">MRP PLANNER (BOM & MRP)</option>
              <option value="FINANCE">FINANCE (Cost & Valuation)</option>
            </select>
          </div>

          <button
            onClick={handleRunMrp}
            disabled={runningMrp}
            className="flex items-center space-x-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white px-4 py-2 rounded-lg text-sm font-semibold shadow-lg shadow-cyan-500/20 transition disabled:opacity-50"
          >
            {runningMrp ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-white" />}
            <span>Run MRP Explosion</span>
          </button>
        </div>
      </header>

      {/* Navigation Bar */}
      <nav className="bg-slate-900 border-b border-slate-800 px-6 flex space-x-1 overflow-x-auto">
        {[
          { id: 'dashboard', label: 'Dashboard', icon: Cpu },
          { id: 'boms', label: 'BOM Builder & Cost Rollup', icon: Layers },
          { id: 'mps', label: 'MPS & Demand Schedule', icon: Calendar },
          { id: 'mrp', label: 'Time-Phased MRP', icon: RefreshCw },
          { id: 'actions', label: 'Action Workbench', icon: CheckCircle2 },
          { id: 'public', label: 'Public BOM Inspector', icon: Search },
          { id: 'audit', label: 'Immutable Audit Log', icon: Shield },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center space-x-2 px-4 py-3 text-sm font-medium border-b-2 transition whitespace-nowrap ${
                isActive
                  ? 'border-cyan-500 text-cyan-400 bg-slate-800/50'
                  : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/30'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 p-6 overflow-y-auto">
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 shadow-md">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-400">Total SKUs Tracked</span>
                  <Box className="w-5 h-5 text-cyan-400" />
                </div>
                <div className="text-3xl font-bold mt-2 text-white">{metadata.items.length}</div>
                <p className="text-xs text-emerald-400 mt-1">4 Multi-Level Assemblies</p>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 shadow-md">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-400">Active BOM Headers</span>
                  <Layers className="w-5 h-5 text-blue-400" />
                </div>
                <div className="text-3xl font-bold mt-2 text-white">{metadata.bomHeaders.length}</div>
                <p className="text-xs text-blue-400 mt-1">Up to 3 levels deep</p>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 shadow-md">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-400">Open Purchase Orders</span>
                  <Truck className="w-5 h-5 text-amber-400" />
                </div>
                <div className="text-3xl font-bold mt-2 text-white">
                  {metadata.scheduledReceipts.filter((sr: any) => sr.status === 'OPEN').length}
                </div>
                <p className="text-xs text-amber-400 mt-1">Inbound scheduled receipts</p>
              </div>

              {canViewFinancials ? (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 shadow-md">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-400">Inventory Valuation</span>
                    <DollarSign className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div className="text-3xl font-bold mt-2 text-white">
                    ${metadata.items.reduce((sum: number, i: any) => sum + (i.onHand * i.unitCost), 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <p className="text-xs text-emerald-400 mt-1">Across 30 active items</p>
                </div>
              ) : (
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 shadow-md flex flex-col justify-center">
                  <span className="text-xs text-slate-500 uppercase tracking-wider">Financial Valuation</span>
                  <div className="text-sm font-semibold text-slate-400 mt-2 italic">Restricted (Finance Role Only)</div>
                </div>
              )}
            </div>

            {/* Quick Action Banner */}
            <div className="bg-gradient-to-r from-cyan-950/60 to-blue-950/60 border border-cyan-800/50 rounded-xl p-6 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-cyan-200">Ready to execute time-phased MRP?</h2>
                <p className="text-sm text-slate-300 mt-1">Explode multi-level BOMs backward by lead times, compute net requirements, and generate procurement suggestions instantly.</p>
              </div>
              <button
                onClick={handleRunMrp}
                disabled={runningMrp}
                className="bg-cyan-600 hover:bg-cyan-500 text-white px-6 py-3 rounded-xl font-semibold shadow-lg shadow-cyan-600/30 transition flex items-center space-x-2"
              >
                <Play className="w-5 h-5 fill-white" />
                <span>Run MRP Engine Now</span>
              </button>
            </div>

            {/* Recent Planned Actions Preview */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-6">
              <h3 className="text-md font-semibold text-white mb-4 flex items-center space-x-2">
                <CheckCircle2 className="w-5 h-5 text-cyan-400" />
                <span>Latest Planned Purchase Requisitions & Work Orders</span>
              </h3>
              {metadata.plannedActions.length === 0 ? (
                <p className="text-sm text-slate-400 italic">No MRP run executed yet. Click 'Run MRP Explosion' above.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-900 text-slate-400 uppercase text-xs">
                      <tr>
                        <th className="p-3">Type</th>
                        <th className="p-3">SKU</th>
                        <th className="p-3">Item Name</th>
                        <th className="p-3">Required Date</th>
                        <th className="p-3">Quantity</th>
                        <th className="p-3">Supplier / Workshop</th>
                        {canViewFinancials && <th className="p-3">Estimated Cost</th>}
                        <th className="p-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {metadata.plannedActions.slice(0, 5).map((act: any) => (
                        <tr key={act.id} className="hover:bg-slate-900/50">
                          <td className="p-3">
                            <span className={`px-2 py-1 rounded text-xs font-mono font-semibold ${
                              act.actionType === 'PURCHASE_REQUISITION' ? 'bg-blue-500/20 text-blue-300' : 'bg-purple-500/20 text-purple-300'
                            }`}>
                              {act.actionType}
                            </span>
                          </td>
                          <td className="p-3 font-mono font-bold text-cyan-300">{act.sku}</td>
                          <td className="p-3 text-slate-200">{act.itemName}</td>
                          <td className="p-3 text-slate-300">{act.requiredDate}</td>
                          <td className="p-3 font-mono font-semibold">{act.quantity}</td>
                          <td className="p-3 text-slate-300">{act.supplierName}</td>
                          {canViewFinancials && <td className="p-3 font-mono text-emerald-400">${act.estimatedCost.toLocaleString()}</td>}
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                              act.status === 'APPROVED' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                            }`}>
                              {act.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'boms' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-white">Multi-Level Bill of Materials (BOM) Builder</h2>
                <p className="text-sm text-slate-400">Nested assemblies, scrap percentage allowances, and automated standard cost roll-ups.</p>
              </div>
              <div className="flex space-x-3">
                <a
                  href="/api/export/pdf"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center space-x-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2 rounded-lg text-sm font-semibold border border-slate-700"
                >
                  <Download className="w-4 h-4 text-cyan-400" />
                  <span>Export Costed BOM PDF</span>
                </a>
              </div>
            </div>

            {/* BOM List & Tree view */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {metadata.bomHeaders.map((bom: any) => {
                const finishedItem = metadata.items.find((i: any) => i.sku === bom.sku);
                return (
                  <div key={bom.id} className="bg-slate-950 border border-slate-800 rounded-xl p-6 shadow-lg flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                          {bom.version} ({bom.status})
                        </span>
                        <span className="text-xs text-slate-400 font-mono">BOM ID: {bom.id}</span>
                      </div>
                      <h3 className="text-lg font-bold text-white mt-2">{bom.sku}</h3>
                      <p className="text-sm text-slate-400">{finishedItem?.name}</p>
                      <p className="text-xs text-slate-500 italic mt-1">{bom.notes}</p>

                      <div className="mt-4 space-y-2">
                        <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Child Components & Sub-Assemblies:</h4>
                        <div className="space-y-1.5 max-h-60 overflow-y-auto pr-2">
                          {bom.items.map((bi: any) => {
                            const child = metadata.items.find((i: any) => i.sku === bi.childSku);
                            return (
                              <div key={bi.id} className="bg-slate-900 border border-slate-800/80 p-2.5 rounded-lg flex items-center justify-between text-xs">
                                <div>
                                  <span className="font-mono font-bold text-cyan-400">{bi.childSku}</span>
                                  <span className="text-slate-300 ml-2">{child?.name}</span>
                                </div>
                                <div className="flex items-center space-x-3 font-mono text-slate-400">
                                  <span>Qty: <strong className="text-white">{bi.quantity}</strong> ({child?.uom})</span>
                                  <span>Scrap: <strong className="text-amber-400">{bi.scrapPercentage}%</strong></span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between">
                      <div className="text-xs text-slate-400">
                        Lead Time: <strong className="text-white">{finishedItem?.leadTimeDays} days</strong>
                      </div>
                      {canViewFinancials && (
                        <div className="text-sm font-semibold text-emerald-400">
                          Unit Cost: ${finishedItem?.unitCost?.toLocaleString()}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'mps' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-white">Master Production Schedule (MPS) & Demand Forecast</h2>
                <p className="text-sm text-slate-400">Manage finished goods production targets, confirmed customer orders, and rolling forecasts.</p>
              </div>
            </div>

            {/* Add MPS Form */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 shadow-md grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Finished SKU</label>
                <select
                  value={mpsSku}
                  onChange={(e) => setMpsSku(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                >
                  {metadata.items.filter((i: any) => i.type === 'FINISHED').map((i: any) => (
                    <option key={i.id} value={i.sku}>{i.sku} - {i.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Target Date</label>
                <input
                  type="date"
                  value={mpsDate}
                  onChange={(e) => setMpsDate(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Quantity</label>
                <input
                  type="number"
                  value={mpsQty}
                  onChange={(e) => setMpsQty(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Demand Type</label>
                <select
                  value={mpsType}
                  onChange={(e) => setMpsType(e.target.value as any)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                >
                  <option value="CUSTOMER_ORDER">Customer Order (Firm)</option>
                  <option value="FORECAST">Forecast</option>
                </select>
              </div>

              <button
                onClick={async () => {
                  await fetch('/api/mps', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'x-user-email': currentUserEmail },
                    body: JSON.stringify({ sku: mpsSku, periodDate: mpsDate, quantity: mpsQty, type: mpsType })
                  });
                  await fetchMetadata();
                }}
                className="bg-cyan-600 hover:bg-cyan-500 text-white font-semibold px-4 py-2 rounded-lg text-sm transition flex items-center justify-center space-x-2 shadow-md shadow-cyan-600/20"
              >
                <Plus className="w-4 h-4" />
                <span>Add MPS Entry</span>
              </button>
            </div>

            {/* MPS Table */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-900 text-slate-400 uppercase text-xs">
                  <tr>
                    <th className="p-4">Demand ID</th>
                    <th className="p-4">SKU</th>
                    <th className="p-4">Period Date</th>
                    <th className="p-4">Quantity</th>
                    <th className="p-4">Type</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {metadata.mpsDemands.map((mps: any) => (
                    <tr key={mps.id} className="hover:bg-slate-900/50">
                      <td className="p-4 font-mono text-xs text-slate-400">{mps.id}</td>
                      <td className="p-4 font-mono font-bold text-cyan-300">{mps.sku}</td>
                      <td className="p-4 text-slate-300">{mps.periodDate}</td>
                      <td className="p-4 font-mono font-semibold text-white">{mps.quantity}</td>
                      <td className="p-4">
                        <span className={`px-2 py-1 rounded text-xs font-mono font-semibold ${
                          mps.type === 'CUSTOMER_ORDER' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-blue-500/20 text-blue-300'
                        }`}>
                          {mps.type}
                        </span>
                      </td>
                      <td className="p-4 text-slate-300">{mps.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'mrp' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-white">Time-Phased MRP Engine & Net Requirements</h2>
                <p className="text-sm text-slate-400">Backward scheduling by lead times, factoring in on-hand stock, safety stock minimums, and scheduled receipts.</p>
              </div>
              <button
                onClick={handleRunMrp}
                disabled={runningMrp}
                className="bg-cyan-600 hover:bg-cyan-500 text-white px-5 py-2.5 rounded-xl font-semibold shadow-lg shadow-cyan-600/30 transition flex items-center space-x-2"
              >
                {runningMrp ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-white" />}
                <span>Execute Full MRP Run</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 shadow-md">
                <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-3">Scheduled Receipts (Open POs / WOs)</h3>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {metadata.scheduledReceipts.map((sr: any) => (
                    <div key={sr.id} className="bg-slate-900 border border-slate-800 p-3 rounded-lg text-xs space-y-1">
                      <div className="flex justify-between font-mono font-bold text-cyan-400">
                        <span>{sr.orderNumber} ({sr.type})</span>
                        <span className="text-amber-400">{sr.dueDate}</span>
                      </div>
                      <div className="text-slate-200">SKU: <strong>{sr.sku}</strong> | Qty: <strong>{sr.quantity}</strong></div>
                      <div className="text-slate-400 text-[11px]">{sr.supplierOrWorkshop}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-2 bg-slate-950 border border-slate-800 rounded-xl p-5 shadow-md">
                <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-3">Inventory Master & Stock Status</h3>
                <div className="overflow-x-auto max-h-96 overflow-y-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-900 text-slate-400 uppercase text-xs sticky top-0">
                      <tr>
                        <th className="p-3">SKU</th>
                        <th className="p-3">Name</th>
                        <th className="p-3">Type</th>
                        <th className="p-3">On-Hand</th>
                        <th className="p-3">Safety Stock</th>
                        <th className="p-3">Lead Time</th>
                        <th className="p-3">MOQ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {metadata.items.map((item: any) => (
                        <tr key={item.id} className="hover:bg-slate-900/50">
                          <td className="p-3 font-mono font-bold text-cyan-300">{item.sku}</td>
                          <td className="p-3 text-slate-200">{item.name}</td>
                          <td className="p-3">
                            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                              {item.type}
                            </span>
                          </td>
                          <td className="p-3 font-mono font-semibold text-emerald-400">{item.onHand} {item.uom}</td>
                          <td className="p-3 font-mono text-slate-400">{item.safetyStock}</td>
                          <td className="p-3 text-slate-300">{item.leadTimeDays} days</td>
                          <td className="p-3 font-mono text-slate-300">{item.moq}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'actions' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-white">MRP Action Workbench & Order Approvals</h2>
                <p className="text-sm text-slate-400">Review planned purchase requisitions and work order recommendations. Approve to convert into open scheduled receipts.</p>
              </div>
              <div className="flex space-x-3">
                <a
                  href="/api/export/pdf"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center space-x-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2 rounded-lg text-sm font-semibold border border-slate-700 shadow-md"
                >
                  <Download className="w-4 h-4 text-cyan-400" />
                  <span>Download Action Plan PDF</span>
                </a>
              </div>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
              {metadata.plannedActions.length === 0 ? (
                <div className="p-12 text-center text-slate-400">
                  <CheckCircle2 className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                  <p className="text-lg font-semibold">No planned actions pending.</p>
                  <p className="text-sm mt-1">Run the MRP Engine from the top header or MRP tab to generate recommendations.</p>
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-900 text-slate-400 uppercase text-xs">
                    <tr>
                      <th className="p-4">Action Type</th>
                      <th className="p-4">SKU</th>
                      <th className="p-4">Item Description</th>
                      <th className="p-4">Required Date</th>
                      <th className="p-4">Planned Qty</th>
                      <th className="p-4">Supplier / Workshop</th>
                      {canViewFinancials && <th className="p-4">Est. Cost</th>}
                      <th className="p-4">Status / Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {metadata.plannedActions.map((act: any) => (
                      <tr key={act.id} className="hover:bg-slate-900/50">
                        <td className="p-4">
                          <span className={`px-2 py-1 rounded text-xs font-mono font-semibold ${
                            act.actionType === 'PURCHASE_REQUISITION' ? 'bg-blue-500/20 text-blue-300' : 'bg-purple-500/20 text-purple-300'
                          }`}>
                            {act.actionType}
                          </span>
                        </td>
                        <td className="p-4 font-mono font-bold text-cyan-300">{act.sku}</td>
                        <td className="p-4 text-slate-200">{act.itemName}</td>
                        <td className="p-4 text-slate-300">{act.requiredDate}</td>
                        <td className="p-4 font-mono font-semibold text-white">{act.quantity}</td>
                        <td className="p-4 text-slate-300">{act.supplierName}</td>
                        {canViewFinancials && <td className="p-4 font-mono text-emerald-400">${act.estimatedCost.toLocaleString()}</td>}
                        <td className="p-4">
                          {act.status === 'APPROVED' ? (
                            <span className="flex items-center space-x-1 text-emerald-400 text-xs font-semibold">
                              <Check className="w-4 h-4" />
                              <span>Converted</span>
                            </span>
                          ) : (
                            <button
                              onClick={() => handleApproveAction(act.id)}
                              className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center space-x-1 shadow-md shadow-emerald-600/20"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Approve & Convert</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {activeTab === 'public' && (
          <div className="space-y-6 max-w-4xl mx-auto">
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-6 shadow-lg">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center space-x-2">
                    <span>Public BOM Specification & Lead-Time Inspector</span>
                    <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono">No-Login Audit Mode</span>
                  </h2>
                  <p className="text-sm text-slate-400 mt-1">Allows partners, quality auditors, and supply chain stakeholders to inspect component specs without exposing confidential pricing or financial valuations.</p>
                </div>
              </div>

              <div className="flex space-x-3 mb-6">
                <input
                  type="text"
                  value={publicSkuInput}
                  onChange={(e) => setPublicSkuInput(e.target.value)}
                  placeholder="Enter SKU (e.g. FG-TURBO-01)"
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-sm text-white font-mono focus:outline-none focus:ring-1 focus:ring-cyan-500"
                />
                <button
                  onClick={() => handlePublicLookup(publicSkuInput)}
                  className="bg-cyan-600 hover:bg-cyan-500 text-white px-5 py-2 rounded-lg text-sm font-semibold transition flex items-center space-x-2"
                >
                  <Search className="w-4 h-4" />
                  <span>Inspect SKU</span>
                </button>
              </div>

              {publicLoading ? (
                <div className="py-12 text-center text-slate-400">Loading public specification...</div>
              ) : publicBomData && !publicBomData.error ? (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6">
                  <div className="flex justify-between items-start border-b border-slate-800 pb-4">
                    <div>
                      <span className="text-xs font-mono text-cyan-400 px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/20">{publicBomData.type}</span>
                      <h3 className="text-2xl font-bold text-white mt-1">{publicBomData.name}</h3>
                      <p className="text-sm text-slate-400 font-mono mt-0.5">{publicBomData.sku}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-slate-400">Lead Time</div>
                      <div className="text-lg font-bold font-mono text-amber-400">{publicBomData.leadTimeDays} Days</div>
                    </div>
                  </div>

                  <p className="text-sm text-slate-300">{publicBomData.description}</p>

                  <div>
                    <h4 className="text-sm font-semibold text-white mb-3">Component Bill of Materials (Revision: {publicBomData.revision})</h4>
                    <div className="space-y-2">
                      {publicBomData.components.map((comp: any, idx: number) => (
                        <div key={idx} className="bg-slate-950 border border-slate-800 p-3 rounded-lg flex items-center justify-between text-xs">
                          <div className="flex items-center space-x-3">
                            <span className="font-mono font-bold text-cyan-300">{comp.childSku}</span>
                            <span className="text-slate-200">{comp.childName}</span>
                            <span className="text-[10px] bg-slate-800 px-1.5 py-0.5 rounded text-slate-400">{comp.type}</span>
                          </div>
                          <div className="flex items-center space-x-4 font-mono text-slate-300">
                            <span>Req: <strong>{comp.quantity} {comp.uom}</strong></span>
                            <span>Scrap: <strong className="text-amber-400">{comp.scrapPercentage}%</strong></span>
                            <span>Lead Time: <strong className="text-white">{comp.leadTimeDays}d</strong></span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center text-slate-400">SKU not found. Try FG-TURBO-01, FG-PUMP-02, FG-GEN-03, or FG-ROBOT-04.</div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'audit' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-white">Immutable Audit Log & Security Trail</h2>
                <p className="text-sm text-slate-400">Complete traceability of all BOM updates, MRP explosions, and procurement approvals.</p>
              </div>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-900 text-slate-400 uppercase text-xs">
                  <tr>
                    <th className="p-4">Timestamp</th>
                    <th className="p-4">User Email</th>
                    <th className="p-4">Action</th>
                    <th className="p-4">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 font-mono text-xs">
                  {metadata.auditLogs.map((log: any) => (
                    <tr key={log.id} className="hover:bg-slate-900/50">
                      <td className="p-4 text-slate-400">{new Date(log.timestamp).toLocaleString()}</td>
                      <td className="p-4 text-cyan-300">{log.userEmail}</td>
                      <td className="p-4 font-bold text-emerald-400">{log.action}</td>
                      <td className="p-4 text-slate-300">{log.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

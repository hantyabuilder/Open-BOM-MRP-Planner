import express from 'express';
import { fileURLToPath } from 'url';
import path from 'path';
import Decimal from 'decimal.js';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());

// In-Memory Database State with persistent backup simulation
interface User {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'MRP_PLANNER' | 'FINANCE';
}

interface Item {
  id: string;
  sku: string;
  name: string;
  description: string;
  type: 'FINISHED' | 'SUB_ASSEMBLY' | 'RAW_MATERIAL' | 'PURCHASED';
  uom: string;
  unitCost: number;
  onHand: number;
  safetyStock: number;
  leadTimeDays: number;
  moq: number;
  supplierId?: string;
}

interface Supplier {
  id: string;
  name: string;
  contactName: string;
  email: string;
  leadTimeDays: number;
  reliabilityScore: number;
}

interface BomItem {
  id: string;
  parentSku: string;
  childSku: string;
  quantity: number;
  scrapPercentage: number;
  uomConversion: number;
}

interface BomHeader {
  id: string;
  sku: string;
  version: string;
  status: 'DRAFT' | 'ACTIVE' | 'OBSOLETE';
  notes: string;
  items: BomItem[];
}

interface MpsDemand {
  id: string;
  sku: string;
  periodDate: string;
  quantity: number;
  type: 'CUSTOMER_ORDER' | 'FORECAST';
  status: 'SCHEDULED' | 'RELEASED' | 'FULFILLED';
}

interface ScheduledReceipt {
  id: string;
  sku: string;
  orderNumber: string;
  type: 'PO' | 'WO';
  dueDate: string;
  quantity: number;
  supplierOrWorkshop: string;
  status: 'OPEN' | 'IN_TRANSIT' | 'COMPLETED';
}

interface PlannedAction {
  id: string;
  actionType: 'PURCHASE_REQUISITION' | 'WORK_ORDER';
  sku: string;
  itemName: string;
  requiredDate: string;
  quantity: number;
  supplierId?: string;
  supplierName?: string;
  estimatedCost: number;
  status: 'PENDING' | 'APPROVED' | 'CONVERTED';
}

interface AuditLog {
  id: string;
  timestamp: string;
  userEmail: string;
  action: string;
  details: string;
}

// Initial Seeder Data
let users: User[] = [
  { id: 'u-1', name: 'Alice Admin', email: 'admin@example.com', role: 'ADMIN' },
  { id: 'u-2', name: 'Bob Planner', email: 'planner@example.com', role: 'MRP_PLANNER' },
  { id: 'u-3', name: 'Carol Finance', email: 'finance@example.com', role: 'FINANCE' },
];

let suppliers: Supplier[] = [
  { id: 'sup-1', name: 'Acme Steel Corp', contactName: 'John Smith', email: 'sales@acmesteel.com', leadTimeDays: 14, reliabilityScore: 98 },
  { id: 'sup-2', name: 'Global Precision Electronics', contactName: 'Sarah Chen', email: 'orders@globalprec.com', leadTimeDays: 21, reliabilityScore: 95 },
  { id: 'sup-3', name: 'Polymer Plastics Inc', contactName: 'Mike Davis', email: 'orders@polyplastics.com', leadTimeDays: 7, reliabilityScore: 99 },
  { id: 'sup-4', name: 'Fastener & Hardware Co', contactName: 'Emma Watson', email: 'support@fastenerco.com', leadTimeDays: 5, reliabilityScore: 97 },
];

let items: Item[] = [
  // Finished Goods (4)
  { id: 'item-1', sku: 'FG-TURBO-01', name: 'Industrial Turbocharger X9', description: 'High-performance centrifugal industrial turbocharger', type: 'FINISHED', uom: 'EA', unitCost: 1450.00, onHand: 12, safetyStock: 5, leadTimeDays: 3, moq: 1 },
  { id: 'item-2', sku: 'FG-PUMP-02', name: 'High-Pressure Hydraulic Pump Pro', description: 'Heavy-duty fluid displacement pump for robotics', type: 'FINISHED', uom: 'EA', unitCost: 920.00, onHand: 8, safetyStock: 4, leadTimeDays: 2, moq: 1 },
  { id: 'item-3', sku: 'FG-GEN-03', name: 'Compact Diesel Generator 50kW', description: 'Emergency backup power generator unit', type: 'FINISHED', uom: 'EA', unitCost: 3800.00, onHand: 3, safetyStock: 2, leadTimeDays: 5, moq: 1 },
  { id: 'item-4', sku: 'FG-ROBOT-04', name: 'Articulated Robotic Arm v4', description: '6-axis precision manufacturing robotic arm', type: 'FINISHED', uom: 'EA', unitCost: 7500.00, onHand: 2, safetyStock: 1, leadTimeDays: 10, moq: 1 },

  // Sub-Assemblies (8)
  { id: 'item-5', sku: 'SUB-GEARBOX', name: 'Precision Planetary Gearbox', description: 'Multi-stage gear reduction assembly', type: 'SUB_ASSEMBLY', uom: 'EA', unitCost: 420.00, onHand: 15, safetyStock: 8, leadTimeDays: 5, moq: 5 },
  { id: 'item-6', sku: 'SUB-MOTOR', name: 'Brushless DC Motor 10kW', description: 'High torque electric stator & rotor assembly', type: 'SUB_ASSEMBLY', uom: 'EA', unitCost: 310.00, onHand: 20, safetyStock: 10, leadTimeDays: 4, moq: 5 },
  { id: 'item-7', sku: 'SUB-PCB', name: 'Main Controller PCB Board', description: 'Microcontroller logic & power regulation circuit', type: 'SUB_ASSEMBLY', uom: 'EA', unitCost: 180.00, onHand: 35, safetyStock: 15, leadTimeDays: 7, moq: 10 },
  { id: 'item-8', sku: 'SUB-HYD-VALVE', name: 'Electro-Hydraulic Spool Valve', description: 'Precision flow control valve module', type: 'SUB_ASSEMBLY', uom: 'EA', unitCost: 240.00, onHand: 10, safetyStock: 5, leadTimeDays: 4, moq: 5 },
  { id: 'item-9', sku: 'SUB-ALT-CORE', name: 'Alternator Stator Assembly', description: 'Copper wound stator core for generator', type: 'SUB_ASSEMBLY', uom: 'EA', unitCost: 1100.00, onHand: 5, safetyStock: 3, leadTimeDays: 6, moq: 2 },
  { id: 'item-10', sku: 'SUB-ARM-JOINT', name: 'Robotic Shoulder Actuator Joint', description: 'Integrated servo motor and harmonic drive', type: 'SUB_ASSEMBLY', uom: 'EA', unitCost: 1950.00, onHand: 4, safetyStock: 2, leadTimeDays: 8, moq: 2 },
  { id: 'item-11', sku: 'SUB-CHASSIS-WELD', name: 'Welded Steel Base Chassis', description: 'Structural carbon steel fabricated frame', type: 'SUB_ASSEMBLY', uom: 'EA', unitCost: 650.00, onHand: 6, safetyStock: 3, leadTimeDays: 5, moq: 2 },
  { id: 'item-12', sku: 'SUB-FUEL-INJ', name: 'Common Rail Fuel Injector Assembly', description: 'High pressure diesel injection manifold', type: 'SUB_ASSEMBLY', uom: 'EA', unitCost: 480.00, onHand: 9, safetyStock: 4, leadTimeDays: 4, moq: 5 },

  // Raw Materials & Purchased Components (18)
  { id: 'item-13', sku: 'RM-STEEL-BAR', name: 'Alloy Steel Bar 4140 (10ft)', description: 'High tensile structural steel stock', type: 'RAW_MATERIAL', uom: 'BAR', unitCost: 85.00, onHand: 120, safetyStock: 40, leadTimeDays: 14, moq: 50, supplierId: 'sup-1' },
  { id: 'item-14', sku: 'RM-COPPER-WIRE', name: 'Enamelled Copper Wire Spool (1kg)', description: 'High grade electrical winding wire', type: 'PURCHASED', uom: 'KG', unitCost: 45.00, onHand: 200, safetyStock: 75, leadTimeDays: 10, moq: 50, supplierId: 'sup-2' },
  { id: 'item-15', sku: 'RM-RESISTOR', name: 'SMD Resistor Reel 10K (5000 pcs)', description: 'Surface mount precision resistors', type: 'PURCHASED', uom: 'REEL', unitCost: 22.00, onHand: 80, safetyStock: 30, leadTimeDays: 7, moq: 20, supplierId: 'sup-2' },
  { id: 'item-16', sku: 'RM-PLASTIC-RESIN', name: 'ABS Polymer Resin Pellet (25kg Bag)', description: 'Injection molding thermoplastic', type: 'RAW_MATERIAL', uom: 'BAG', unitCost: 60.00, onHand: 150, safetyStock: 50, leadTimeDays: 7, moq: 30, supplierId: 'sup-3' },
  { id: 'item-17', sku: 'RM-BOLT-M8', name: 'High Tensile Hex Bolt M8x30 (Box 100)', description: 'Grade 10.9 steel fasteners', type: 'PURCHASED', uom: 'BOX', unitCost: 18.50, onHand: 300, safetyStock: 100, leadTimeDays: 5, moq: 50, supplierId: 'sup-4' },
  { id: 'item-18', sku: 'RM-O-RING', name: 'Viton Sealing O-Ring Kit (Box 50)', description: 'Chemical resistant fluoroelastomer seals', type: 'PURCHASED', uom: 'BOX', unitCost: 32.00, onHand: 90, safetyStock: 30, leadTimeDays: 5, moq: 25, supplierId: 'sup-3' },
  { id: 'item-19', sku: 'RM-ALUM-PLATE', name: 'Anodized Aluminum Plate 6061', description: 'Precision milled aerospace grade plate', type: 'RAW_MATERIAL', uom: 'SHEET', unitCost: 140.00, onHand: 45, safetyStock: 15, leadTimeDays: 12, moq: 20, supplierId: 'sup-1' },
  { id: 'item-20', sku: 'RM-BEARING-6204', name: 'Deep Groove Ball Bearing 6204-2RS', description: 'Sealed precision radial ball bearing', type: 'PURCHASED', uom: 'EA', unitCost: 12.50, onHand: 250, safetyStock: 80, leadTimeDays: 8, moq: 100, supplierId: 'sup-4' },
  { id: 'item-21', sku: 'RM-CAPACITOR', name: 'Electrolytic Capacitor 470uF 450V', description: 'High voltage power filtering capacitor', type: 'PURCHASED', uom: 'EA', unitCost: 6.75, onHand: 400, safetyStock: 120, leadTimeDays: 10, moq: 200, supplierId: 'sup-2' },
  { id: 'item-22', sku: 'RM-TITANIUM-ROD', name: 'Grade 5 Titanium Bar (6ft)', description: 'High strength lightweight alloy rod', type: 'RAW_MATERIAL', uom: 'BAR', unitCost: 310.00, onHand: 25, safetyStock: 10, leadTimeDays: 21, moq: 10, supplierId: 'sup-1' },
  { id: 'item-23', sku: 'RM-SILICON-CHIP', name: 'ARM Cortex-M4 Microcontroller IC', description: '32-bit RISC processor chip', type: 'PURCHASED', uom: 'EA', unitCost: 14.20, onHand: 600, safetyStock: 200, leadTimeDays: 14, moq: 250, supplierId: 'sup-2' },
  { id: 'item-24', sku: 'RM-GASKET-GRAPHITE', name: 'Flexible Graphite Gasket Sheet', description: 'High temperature thermal insulation seal', type: 'RAW_MATERIAL', uom: 'SHEET', unitCost: 55.00, onHand: 70, safetyStock: 25, leadTimeDays: 6, moq: 20, supplierId: 'sup-3' },
  { id: 'item-25', sku: 'RM-SPRING-STEEL', name: 'High Carbon Spring Steel Wire Spool', description: 'Torsion spring manufacturing stock', type: 'RAW_MATERIAL', uom: 'KG', unitCost: 38.00, onHand: 110, safetyStock: 40, leadTimeDays: 9, moq: 30, supplierId: 'sup-1' },
  { id: 'item-26', sku: 'RM-LUBRICANT-SYN', name: 'Synthetic Gear Oil ISO VG 220 (5L)', description: 'High load industrial gearbox lubricant', type: 'PURCHASED', uom: 'CAN', unitCost: 78.00, onHand: 60, safetyStock: 20, leadTimeDays: 7, moq: 15, supplierId: 'sup-3' },
  { id: 'item-27', sku: 'RM-CONNECTOR-PIN', name: 'Gold-Plated Molex Connector Pins (1000)', description: 'Reliable wire-to-board interconnects', type: 'PURCHASED', uom: 'BOX', unitCost: 42.00, onHand: 180, safetyStock: 60, leadTimeDays: 10, moq: 50, supplierId: 'sup-2' },
  { id: 'item-28', sku: 'RM-STEEL-TUBING', name: 'Seamless Carbon Steel Tubing (12ft)', description: 'Hydraulic line and structural pipe', type: 'RAW_MATERIAL', uom: 'TUBE', unitCost: 95.00, onHand: 85, safetyStock: 30, leadTimeDays: 14, moq: 25, supplierId: 'sup-1' },
  { id: 'item-29', sku: 'RM-LED-INDICATOR', name: 'Industrial Status LED Panel Light 24V', description: 'Rugged waterproof pilot indicator lamp', type: 'PURCHASED', uom: 'EA', unitCost: 8.50, onHand: 220, safetyStock: 70, leadTimeDays: 5, moq: 50, supplierId: 'sup-4' },
  { id: 'item-30', sku: 'RM-EPOXY-RESIN', name: 'Structural Two-Part Epoxy Kit (1kg)', description: 'High strength industrial bonding resin', type: 'PURCHASED', uom: 'KIT', unitCost: 52.00, onHand: 95, safetyStock: 35, leadTimeDays: 6, moq: 20, supplierId: 'sup-3' },
];

let bomHeaders: BomHeader[] = [
  {
    id: 'bom-1',
    sku: 'FG-TURBO-01',
    version: 'v1.2',
    status: 'ACTIVE',
    notes: 'Primary production BOM for Industrial Turbocharger X9',
    items: [
      { id: 'bi-1', parentSku: 'FG-TURBO-01', childSku: 'SUB-GEARBOX', quantity: 2, scrapPercentage: 2.0, uomConversion: 1 },
      { id: 'bi-2', parentSku: 'FG-TURBO-01', childSku: 'RM-STEEL-BAR', quantity: 4, scrapPercentage: 5.0, uomConversion: 1 },
      { id: 'bi-3', parentSku: 'FG-TURBO-01', childSku: 'RM-BOLT-M8', quantity: 1.5, scrapPercentage: 1.0, uomConversion: 1 },
      { id: 'bi-4', parentSku: 'SUB-GEARBOX', childSku: 'SUB-MOTOR', quantity: 1, scrapPercentage: 0.5, uomConversion: 1 },
      { id: 'bi-5', parentSku: 'SUB-GEARBOX', childSku: 'RM-BEARING-6204', quantity: 4, scrapPercentage: 2.0, uomConversion: 1 },
      { id: 'bi-6', parentSku: 'SUB-MOTOR', childSku: 'RM-COPPER-WIRE', quantity: 3, scrapPercentage: 3.0, uomConversion: 1 },
      { id: 'bi-7', parentSku: 'SUB-MOTOR', childSku: 'RM-SILICON-CHIP', quantity: 2, scrapPercentage: 0.0, uomConversion: 1 },
    ],
  },
  {
    id: 'bom-2',
    sku: 'FG-PUMP-02',
    version: 'v1.0',
    status: 'ACTIVE',
    notes: 'Hydraulic Pump Pro standard BOM',
    items: [
      { id: 'bi-8', parentSku: 'FG-PUMP-02', childSku: 'SUB-HYD-VALVE', quantity: 2, scrapPercentage: 1.5, uomConversion: 1 },
      { id: 'bi-9', parentSku: 'FG-PUMP-02', childSku: 'RM-ALUM-PLATE', quantity: 2, scrapPercentage: 4.0, uomConversion: 1 },
      { id: 'bi-10', parentSku: 'FG-PUMP-02', childSku: 'RM-O-RING', quantity: 1, scrapPercentage: 2.0, uomConversion: 1 },
      { id: 'bi-11', parentSku: 'SUB-HYD-VALVE', childSku: 'RM-STEEL-TUBING', quantity: 3, scrapPercentage: 3.0, uomConversion: 1 },
    ],
  },
  {
    id: 'bom-3',
    sku: 'FG-GEN-03',
    version: 'v2.0',
    status: 'ACTIVE',
    notes: 'Diesel Generator 50kW main assembly',
    items: [
      { id: 'bi-12', parentSku: 'FG-GEN-03', childSku: 'SUB-ALT-CORE', quantity: 1, scrapPercentage: 0.0, uomConversion: 1 },
      { id: 'bi-13', parentSku: 'FG-GEN-03', childSku: 'SUB-FUEL-INJ', quantity: 4, scrapPercentage: 1.0, uomConversion: 1 },
      { id: 'bi-14', parentSku: 'FG-GEN-03', childSku: 'SUB-CHASSIS-WELD', quantity: 1, scrapPercentage: 2.0, uomConversion: 1 },
      { id: 'bi-15', parentSku: 'SUB-ALT-CORE', childSku: 'RM-COPPER-WIRE', quantity: 15, scrapPercentage: 4.0, uomConversion: 1 },
    ],
  },
  {
    id: 'bom-4',
    sku: 'FG-ROBOT-04',
    version: 'v1.1',
    status: 'ACTIVE',
    notes: '6-Axis Robotic Arm precision BOM',
    items: [
      { id: 'bi-16', parentSku: 'FG-ROBOT-04', childSku: 'SUB-ARM-JOINT', quantity: 6, scrapPercentage: 1.0, uomConversion: 1 },
      { id: 'bi-17', parentSku: 'FG-ROBOT-04', childSku: 'SUB-PCB', quantity: 3, scrapPercentage: 0.5, uomConversion: 1 },
      { id: 'bi-18', parentSku: 'FG-ROBOT-04', childSku: 'RM-TITANIUM-ROD', quantity: 4, scrapPercentage: 6.0, uomConversion: 1 },
      { id: 'bi-19', parentSku: 'SUB-ARM-JOINT', childSku: 'RM-BEARING-6204', quantity: 2, scrapPercentage: 1.0, uomConversion: 1 },
      { id: 'bi-20', parentSku: 'SUB-PCB', childSku: 'RM-RESISTOR', quantity: 10, scrapPercentage: 0.0, uomConversion: 1 },
    ],
  },
];

let mpsDemands: MpsDemand[] = [
  { id: 'mps-1', sku: 'FG-TURBO-01', periodDate: '2026-03-01', quantity: 25, type: 'CUSTOMER_ORDER', status: 'SCHEDULED' },
  { id: 'mps-2', sku: 'FG-TURBO-01', periodDate: '2026-03-15', quantity: 40, type: 'FORECAST', status: 'SCHEDULED' },
  { id: 'mps-3', sku: 'FG-PUMP-02', periodDate: '2026-03-05', quantity: 30, type: 'CUSTOMER_ORDER', status: 'SCHEDULED' },
  { id: 'mps-4', sku: 'FG-GEN-03', periodDate: '2026-03-10', quantity: 10, type: 'CUSTOMER_ORDER', status: 'SCHEDULED' },
  { id: 'mps-5', sku: 'FG-ROBOT-04', periodDate: '2026-03-20', quantity: 8, type: 'FORECAST', status: 'SCHEDULED' },
];

let scheduledReceipts: ScheduledReceipt[] = [
  { id: 'sr-1', sku: 'RM-STEEL-BAR', orderNumber: 'PO-9001', type: 'PO', dueDate: '2026-03-02', quantity: 100, supplierOrWorkshop: 'Acme Steel Corp', status: 'OPEN' },
  { id: 'sr-2', sku: 'SUB-GEARBOX', orderNumber: 'WO-501', type: 'WO', dueDate: '2026-03-04', quantity: 20, supplierOrWorkshop: 'Assembly Floor 1', status: 'OPEN' },
  { id: 'sr-3', sku: 'RM-COPPER-WIRE', orderNumber: 'PO-9002', type: 'PO', dueDate: '2026-03-06', quantity: 150, supplierOrWorkshop: 'Global Precision Electronics', status: 'OPEN' },
];

let plannedActions: PlannedAction[] = [];
let auditLogs: AuditLog[] = [
  { id: 'al-1', timestamp: new Date().toISOString(), userEmail: 'admin@example.com', action: 'SYSTEM_BOOT', details: 'Initialized Open BOM & MRP Engine v1.0 with 30 SKUs and 4 multi-level BOMs.' }
];

// Helper to log audit events
function logAudit(userEmail: string, action: string, details: string) {
  auditLogs.unshift({
    id: `al-${Date.now()}-${Math.floor(Math.random()*1000)}`,
    timestamp: new Date().toISOString(),
    userEmail,
    action,
    details
  });
}

// --- API Endpoints ---

// Get Users & Suppliers & Items
app.get('/api/metadata', (req, res) => {
  res.json({ users, suppliers, items, bomHeaders, mpsDemands, scheduledReceipts, plannedActions, auditLogs });
});

// --- 1. BOM Management ---
app.get('/api/boms', (req, res) => {
  res.json(bomHeaders);
});

app.post('/api/boms', (req, res) => {
  const { sku, version, status, notes, items: newItems } = req.body;
  const newBom: BomHeader = {
    id: `bom-${Date.now()}`,
    sku,
    version: version || 'v1.0',
    status: status || 'DRAFT',
    notes: notes || '',
    items: newItems || []
  };
  bomHeaders.push(newBom);
  logAudit(req.headers['x-user-email'] as string || 'admin@example.com', 'CREATE_BOM', `Created BOM for SKU ${sku} (${version})`);
  res.status(201).json(newBom);
});

app.put('/api/boms/:id', (req, res) => {
  const { id } = req.params;
  const index = bomHeaders.findIndex(b => b.id === id);
  if (index === -1) return res.status(404).json({ error: 'BOM not found' });

  bomHeaders[index] = { ...bomHeaders[index], ...req.body };
  logAudit(req.headers['x-user-email'] as string || 'admin@example.com', 'UPDATE_BOM', `Updated BOM ID ${id}`);
  res.json(bomHeaders[index]);
});

// --- BOM Cost Roll-Up Calculation ---
function calculateItemCost(sku: string, visited = new Set<string>()): Decimal {
  if (visited.has(sku)) return new Decimal(0); // prevent cycles
  visited.add(sku);

  const item = items.find(i => i.sku === sku);
  if (!item) return new Decimal(0);

  // If RAW or PURCHASED or NO active BOM, return direct unitCost
  const bom = bomHeaders.find(b => b.sku === sku && b.status === 'ACTIVE');
  if (!bom || bom.items.length === 0) {
    return new Decimal(item.unitCost);
  }

  // Roll up child costs
  let totalCost = new Decimal(0);
  for (const childLink of bom.items.filter(bi => bi.parentSku === sku)) {
    const childUnitCost = calculateItemCost(childLink.childSku, new Set(visited));
    const scrapMultiplier = new Decimal(1).plus(new Decimal(childLink.scrapPercentage).dividedBy(100));
    const extendedCost = childUnitCost.times(childLink.quantity).times(scrapMultiplier);
    totalCost = totalCost.plus(extendedCost);
  }

  return totalCost;
}

app.get('/api/boms/:sku/cost-rollup', (req, res) => {
  const { sku } = req.params;
  try {
    const totalCost = calculateItemCost(sku);
    res.json({ sku, rolledUpCost: totalCost.toDecimalPlaces(2).toNumber() });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// --- Public BOM Specification & Lead-Time Lookup (No login required) ---
app.get('/api/public/bom/:skuCode', (req, res) => {
  const { skuCode } = req.params;
  const item = items.find(i => i.sku === skuCode);
  if (!item) return res.status(404).json({ error: 'Item not found' });

  const bom = bomHeaders.find(b => b.sku === skuCode && b.status === 'ACTIVE');
  const components = bom ? bom.items.map(bi => {
    const childItem = items.find(i => i.sku === bi.childSku);
    return {
      childSku: bi.childSku,
      childName: childItem?.name || bi.childSku,
      type: childItem?.type || 'UNKNOWN',
      quantity: bi.quantity,
      scrapPercentage: bi.scrapPercentage,
      uom: childItem?.uom || 'EA',
      leadTimeDays: childItem?.leadTimeDays || 0,
      // Note: Supplier pricing & unitCost are intentionally scrubbed from public view for compliance!
    };
  }) : [];

  res.json({
    sku: item.sku,
    name: item.name,
    description: item.description,
    type: item.type,
    uom: item.uom,
    leadTimeDays: item.leadTimeDays,
    safetyStock: item.safetyStock,
    revision: bom?.version || 'N/A',
    notes: bom?.notes || '',
    components
  });
});

// --- 2. MPS & Demand Management ---
app.get('/api/mps', (req, res) => {
  res.json(mpsDemands);
});

app.post('/api/mps', (req, res) => {
  const newDemand = { id: `mps-${Date.now()}`, ...req.body, status: 'SCHEDULED' };
  mpsDemands.push(newDemand);
  logAudit(req.headers['x-user-email'] as string || 'admin@example.com', 'CREATE_MPS', `Added MPS Demand for ${newDemand.sku} (${newDemand.quantity} ${newDemand.periodDate})`);
  res.status(201).json(newDemand);
});

// --- 3. Time-Phased MRP Engine ---
app.post('/api/mrp/run', (req, res) => {
  const userEmail = req.headers['x-user-email'] as string || 'planner@example.com';
  
  // Clear previous planned actions
  plannedActions = [];

  // Simple Multi-Level MRP Explosion & Net Requirements Algorithm using Decimal.js
  // Step 1: Aggregate Gross Requirements from MPS by SKU
  const grossReqMap: Record<string, Decimal> = {};
  for (const mps of mpsDemands) {
    const cur = grossReqMap[mps.sku] || new Decimal(0);
    grossReqMap[mps.sku] = cur.plus(mps.quantity);
  }

  // Step 2: Recursively explode BOM requirements for sub-assemblies and raw materials
  const totalExplodedDemand: Record<string, Decimal> = { ...grossReqMap };

  function explodeBOM(parentSku: string, parentQty: Decimal) {
    const bom = bomHeaders.find(b => b.sku === parentSku && b.status === 'ACTIVE');
    if (!bom) return;

    for (const link of bom.items.filter(bi => bi.parentSku === parentSku)) {
      const scrapFactor = new Decimal(1).plus(new Decimal(link.scrapPercentage).dividedBy(100));
      const childQtyNeeded = parentQty.times(link.quantity).times(scrapFactor);
      
      const existing = totalExplodedDemand[link.childSku] || new Decimal(0);
      totalExplodedDemand[link.childSku] = existing.plus(childQtyNeeded);

      // Recurse down
      explodeBOM(link.childSku, childQtyNeeded);
    }
  }

  for (const [sku, qty] of Object.entries(grossReqMap)) {
    explodeBOM(sku, qty);
  }

  // Step 3: Calculate Net Requirements, PAB, and generate Planned Purchase Requisitions / Work Orders
  const actionResults: PlannedAction[] = [];

  for (const [sku, grossReqDecimal] of Object.entries(totalExplodedDemand)) {
    const item = items.find(i => i.sku === sku);
    if (!item) continue;

    const onHand = new Decimal(item.onHand);
    const safetyStock = new Decimal(item.safetyStock);
    
    // Scheduled Receipts for this SKU
    const openReceipts = scheduledReceipts
      .filter(sr => sr.sku === sku && sr.status === 'OPEN')
      .reduce((sum, sr) => sum.plus(sr.quantity), new Decimal(0));

    // Projected Available Balance = On-Hand + Scheduled Receipts - Gross Requirements
    const pab = onHand.plus(openReceipts).minus(grossReqDecimal);

    // If PAB is less than Safety Stock, we have a Net Requirement!
    const targetStock = safetyStock;
    if (pab.lessThan(targetStock)) {
      const netDeficit = targetStock.minus(pab); // amount needed to restore safety stock
      const rawNeeded = grossReqDecimal.minus(onHand).plus(safetyStock).minus(openReceipts);
      const netRequirement = rawNeeded.greaterThan(0) ? rawNeeded : netDeficit;

      // Apply MOQ and order multiples
      const moq = new Decimal(item.moq || 1);
      let plannedQty = netRequirement;
      if (plannedQty.lessThan(moq)) {
        plannedQty = moq;
      } else {
        // Round up to multiple of MOQ
        const remainder = plannedQty.modulo(moq);
        if (!remainder.isZero()) {
          plannedQty = plannedQty.minus(remainder).plus(moq);
        }
      }

      const supplier = suppliers.find(s => s.id === item.supplierId);
      const actionType = (item.type === 'RAW_MATERIAL' || item.type === 'PURCHASED') ? 'PURCHASE_REQUISITION' : 'WORK_ORDER';
      
      const estimatedCost = plannedQty.times(item.unitCost).toDecimalPlaces(2).toNumber();

      actionResults.push({
        id: `act-${Date.now()}-${Math.floor(Math.random()*10000)}`,
        actionType,
        sku: item.sku,
        itemName: item.name,
        requiredDate: new Date(Date.now() + (item.leadTimeDays * 86400000)).toISOString().split('T')[0],
        quantity: plannedQty.toDecimalPlaces(2).toNumber(),
        supplierId: supplier?.id,
        supplierName: supplier?.name || (actionType === 'WORK_ORDER' ? 'Internal Workshop' : 'Preferred Supplier'),
        estimatedCost,
        status: 'PENDING'
      });
    }
  }

  plannedActions = actionResults;
  logAudit(userEmail, 'RUN_MRP', `Executed MRP Engine. Generated ${plannedActions.length} planned purchase/work order recommendations.`);

  res.json({
    success: true,
    message: 'MRP calculation completed successfully',
    summary: {
      totalSkusAnalyzed: Object.keys(totalExplodedDemand).length,
      recommendationsGenerated: plannedActions.length,
      totalEstimatedCost: plannedActions.reduce((sum, a) => sum + a.estimatedCost, 0)
    },
    plannedActions
  });
});

app.get('/api/mrp/actions', (req, res) => {
  res.json(plannedActions);
});

app.post('/api/mrp/actions/:id/approve', (req, res) => {
  const { id } = req.params;
  const action = plannedActions.find(a => a.id === id);
  if (!action) return res.status(404).json({ error: 'Planned action not found' });

  action.status = 'APPROVED';

  // Convert to scheduled receipt or purchase order
  if (action.actionType === 'PURCHASE_REQUISITION') {
    scheduledReceipts.push({
      id: `sr-${Date.now()}`,
      sku: action.sku,
      orderNumber: `PO-CONV-${Math.floor(Math.random()*10000)}`,
      type: 'PO',
      dueDate: action.requiredDate,
      quantity: action.quantity,
      supplierOrWorkshop: action.supplierName || 'Preferred Supplier',
      status: 'OPEN'
    });
  } else {
    scheduledReceipts.push({
      id: `sr-${Date.now()}`,
      sku: action.sku,
      orderNumber: `WO-CONV-${Math.floor(Math.random()*10000)}`,
      type: 'WO',
      dueDate: action.requiredDate,
      quantity: action.quantity,
      supplierOrWorkshop: 'Internal Assembly Floor',
      status: 'OPEN'
    });
  }

  logAudit(req.headers['x-user-email'] as string || 'planner@example.com', 'APPROVE_ACTION', `Approved planned action ${id} for SKU ${action.sku} (${action.quantity})`);
  res.json({ success: true, action });
});

// --- 4. Document & Report Exports (PDF & CSV) ---
app.get('/api/export/pdf', async (req, res) => {
  try {
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([600, 800]);
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    page.drawText('Open BOM & MRP Planner - Executive Action Plan', { x: 50, y: 750, size: 18, font: boldFont, color: rgb(0.1, 0.2, 0.4) });
    page.drawText(`Generated on: ${new Date().toISOString().split('T')[0]}`, { x: 50, y: 730, size: 10, font, color: rgb(0.4, 0.4, 0.4) });

    page.drawText('Active Planned Purchase Requisitions & Work Orders:', { x: 50, y: 690, size: 12, font: boldFont, color: rgb(0.2, 0.2, 0.2) });

    let yOffset = 660;
    plannedActions.slice(0, 15).forEach((act, idx) => {
      if (yOffset < 100) return;
      const line = `${idx+1}. [${act.actionType}] SKU: ${act.sku} | Qty: ${act.quantity} | Due: ${act.requiredDate} | Est: $${act.estimatedCost}`;
      page.drawText(line, { x: 60, y: yOffset, size: 9, font, color: rgb(0.2, 0.2, 0.2) });
      yOffset -= 20;
    });

    const pdfBytes = await pdfDoc.save();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=open-mrp-action-plan.pdf');
    res.send(Buffer.from(pdfBytes));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Serve frontend in production / fallback
const vite = await import('vite');
const viteServer = await vite.createServer({
  server: { middlewareMode: true, hmr: false }
});
app.use(viteServer.middlewares);

const PORT = process.env.PORT || 3000;
app.listen(Number(PORT), '0.0.0.0', () => {
  console.log(`Open BOM & MRP Planner server running on http://0.0.0.0:${PORT}`);
});

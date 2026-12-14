-- ============================================================================
-- SupplyChain Hub Sample Seed Data (002_seed.sql)
-- Reference date: 2026-12-10 (90-day cutoff: 2026-09-11)
-- Company: Apex Precision Systems (zero restricted legacy identifiers)
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. erp.erp_users (8 internal users)
-- ----------------------------------------------------------------------------
INSERT INTO erp.erp_users (
    email, full_name, enabled, is_internal, last_active, erp_created, synced_at,
    department, designation, category, category_source, activity, created_by, updated_by
) VALUES
    ('maya.lin@apexprecision.io',     'Maya Lin',      true, true, '2026-12-10 06:15:00+00', '2024-02-10 08:00:00+00', '2026-12-10 06:20:00+00', 'Supply Chain', 'Senior Buyer',            'buyer',    'erp_role', 'active', 'seed', 'seed'),
    ('david.chen@apexprecision.io',   'David Chen',    true, true, '2026-12-10 05:50:00+00', '2024-04-18 08:00:00+00', '2026-12-10 06:20:00+00', 'Supply Chain', 'Procurement Specialist',  'buyer',    'erp_role', 'active', 'seed', 'seed'),
    ('priya.nair@apexprecision.io',   'Priya Nair',    true, true, '2026-12-09 18:30:00+00', '2024-08-05 08:00:00+00', '2026-12-10 06:20:00+00', 'Supply Chain', 'Component Buyer',         'buyer',    'erp_role', 'active', 'seed', 'seed'),
    ('rachel.kim@apexprecision.io',   'Rachel Kim',    true, true, '2026-12-10 06:00:00+00', '2023-11-01 08:00:00+00', '2026-12-10 06:20:00+00', 'Supply Chain', 'Supply Chain Manager',    'manager',  'erp_role', 'active', 'seed', 'seed'),
    ('ethan.brooks@apexprecision.io', 'Ethan Brooks',  true, true, '2026-12-09 17:10:00+00', '2024-01-15 08:00:00+00', '2026-12-10 06:20:00+00', 'Engineering',  'Lead Mechanical Engineer','engineer', 'erp_role', 'active', 'seed', 'seed'),
    ('sofia.alvarez@apexprecision.io','Sofia Alvarez', true, true, '2026-12-09 16:40:00+00', '2024-06-12 08:00:00+00', '2026-12-10 06:20:00+00', 'Engineering',  'Automation Engineer',     'engineer', 'erp_role', 'active', 'seed', 'seed'),
    ('liam.patel@apexprecision.io',   'Liam Patel',    true, true, '2026-12-08 14:20:00+00', '2025-01-20 08:00:00+00', '2026-12-10 06:20:00+00', 'Engineering',  'Controls Engineer',       'engineer', 'erp_role', 'active', 'seed', 'seed'),
    ('noah.foster@apexprecision.io',  'Noah Foster',   true, true, '2026-12-09 11:05:00+00', '2025-03-03 08:00:00+00', '2026-12-10 06:20:00+00', 'Engineering',  'Manufacturing Engineer',  'engineer', 'erp_role', 'active', 'seed', 'seed');

-- ----------------------------------------------------------------------------
-- 2. erp.scm_projects (10 active/2026 projects + 4 historical 2025 projects)
-- ----------------------------------------------------------------------------
INSERT INTO erp.scm_projects (
    erp_name, project_code, ko_date, expected_end_date, status, erp_priority,
    percent_complete, last_synced_at, created_by, updated_by
) VALUES
    ('PRJ-2026-01 - Apex Linear Actuator Cell',    'PRJ-2026-01', '2026-06-01', '2026-12-28', 'Open',      'High',     72.5, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRJ-2026-02 - Helios Wafer Handler',         'PRJ-2026-02', '2026-07-10', '2026-12-18', 'Open',      'Critical', 81.0, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRJ-2026-03 - Titan CNC Spindle Retrofit',   'PRJ-2026-03', '2026-08-05', '2027-01-15', 'Open',      'High',     58.0, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRJ-2026-04 - Nova Optical Inspection Rig',  'PRJ-2026-04', '2026-08-20', '2026-12-22', 'Open',      'Medium',   64.0, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRJ-2026-05 - Orion Servo Gantry Line',      'PRJ-2026-05', '2026-09-02', '2027-01-30', 'Open',      'High',     49.0, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRJ-2026-06 - Atlas Vacuum Chamber Skid',    'PRJ-2026-06', '2026-09-18', '2026-12-14', 'Open',      'Critical', 76.0, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRJ-2026-07 - Vega Automated Conveyor',      'PRJ-2026-07', '2026-10-01', '2027-02-10', 'Open',      'Medium',   35.0, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRJ-2026-08 - Pulse Laser Welding Station',  'PRJ-2026-08', '2026-10-15', '2027-02-25', 'Open',      'High',     28.0, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRJ-2026-09 - Borealis Thermal Test Bench',  'PRJ-2026-09', '2026-11-01', '2027-03-15', 'Open',      'Low',      18.0, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRJ-2026-10 - Zenith Cleanroom Pick-Place',  'PRJ-2026-10', '2026-05-12', '2026-11-30', 'Completed', 'Medium',  100.0, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRJ-2025-01 - Meridian Rotary Indexer',      'PRJ-2025-01', '2025-03-10', '2025-10-15', 'Completed', 'Medium',  100.0, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRJ-2025-02 - Vanguard Pneumatic Press',     'PRJ-2025-02', '2025-05-20', '2025-12-10', 'Completed', 'High',    100.0, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRJ-2025-03 - Summit Coolant Filtration',    'PRJ-2025-03', '2025-08-01', '2026-02-28', 'Completed', 'Low',     100.0, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRJ-2025-04 - Horizon Palletizer Frame',     'PRJ-2025-04', '2025-10-05', '2026-04-20', 'Completed', 'Medium',  100.0, '2026-12-10 06:20:00+00', 'seed', 'seed');

-- ----------------------------------------------------------------------------
-- 3. erp.scm_warehouse_stock (30 stock rows across RM, WIP, OTHER)
-- ----------------------------------------------------------------------------
INSERT INTO erp.scm_warehouse_stock (
    item_code, warehouse, warehouse_type, actual_qty, reserved_qty, available_qty,
    last_synced_at, created_by, updated_by
) VALUES
    -- Shared constrained parts (tested by non-double-counting waterfall allocator)
    ('PRT-LM-101', 'Main RM Warehouse',  'RM',    12, 2, 10, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRT-LM-101', 'Shop Floor WIP',     'WIP',    4, 0,  4, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRT-BR-204', 'Main RM Warehouse',  'RM',    18, 2, 16, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRT-BR-204', 'Shop Floor WIP',     'WIP',    4, 0,  4, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRT-SV-305', 'Main RM Warehouse',  'RM',     6, 1,  5, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRT-SV-305', 'Shop Floor WIP',     'WIP',    2, 0,  2, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRT-VL-410', 'Main RM Warehouse',  'RM',    10, 1,  9, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRT-VL-410', 'Shop Floor WIP',     'WIP',    3, 0,  3, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRT-AL-512', 'Main RM Warehouse',  'RM',    16, 2, 14, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRT-SN-602', 'Main RM Warehouse',  'RM',     7, 1,  6, '2026-12-10 06:20:00+00', 'seed', 'seed'),

    -- Additional project parts with RM / WIP / OTHER balances
    ('PRT-SP-701', 'Main RM Warehouse',  'RM',     2, 0,  2, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRT-VC-702', 'Main RM Warehouse',  'RM',     3, 1,  2, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRT-BS-703', 'Main RM Warehouse',  'RM',     8, 0,  8, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRT-BS-703', 'Shop Floor WIP',     'WIP',    2, 0,  2, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRT-CP-704', 'Main RM Warehouse',  'RM',    15, 3, 12, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRT-CH-705', 'Main RM Warehouse',  'RM',     6, 0,  6, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRT-GB-706', 'Main RM Warehouse',  'RM',     1, 0,  1, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRT-FL-707', 'Main RM Warehouse',  'RM',    14, 2, 12, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRT-PS-708', 'Main RM Warehouse',  'RM',     5, 0,  5, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRT-PL-709', 'Main RM Warehouse',  'RM',    10, 0, 10, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRT-DR-710', 'Main RM Warehouse',  'RM',     4, 0,  4, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRT-TR-711', 'Main RM Warehouse',  'RM',    20, 0, 20, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRT-SH-712', 'Main RM Warehouse',  'RM',     8, 2,  6, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRT-NK-713', 'Main RM Warehouse',  'RM',     0, 0,  0, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRT-HT-714', 'Main RM Warehouse',  'RM',     3, 0,  3, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRT-FT-715', 'Main RM Warehouse',  'RM',   120, 20,100,'2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRT-GS-716', 'Main RM Warehouse',  'RM',     6, 0,  6, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRT-CB-717', 'Main RM Warehouse',  'RM',    18, 0, 18, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRT-RL-718', 'Overflow Staging',   'OTHER',  4, 0,  4, '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('PRT-MN-719', 'Shop Floor WIP',     'WIP',    2, 0,  2, '2026-12-10 06:20:00+00', 'seed', 'seed');

-- ----------------------------------------------------------------------------
-- 4. erp.scm_purchase_requisitions (22 PRs)
-- ----------------------------------------------------------------------------
INSERT INTO erp.scm_purchase_requisitions (
    id, pr_number, project_name, project_code, engineer_name,
    transaction_date, schedule_date, status, notes, created_by, updated_by
) VALUES
    (1,  'PR-26-001', 'PRJ-2026-02 - Helios Wafer Handler',        'PRJ-2026-02', 'Ethan Brooks',  '2026-11-18', '2026-12-12', 'PARTIALLY_ORDERED', 'Priority motion rails and servos for cleanroom cell', 'seed', 'seed'),
    (2,  'PR-26-002', 'PRJ-2026-06 - Atlas Vacuum Chamber Skid',   'PRJ-2026-06', 'Sofia Alvarez', '2026-11-15', '2026-12-11', 'PARTIALLY_ORDERED', 'Vacuum flanges, valves, and bearings', 'seed', 'seed'),
    (3,  'PR-26-003', 'PRJ-2026-01 - Apex Linear Actuator Cell',   'PRJ-2026-01', 'Ethan Brooks',  '2026-11-12', '2026-12-18', 'PENDING',           'Actuator frame rails and anodized mounting plates', 'seed', 'seed'),
    (4,  'PR-26-004', 'PRJ-2026-03 - Titan CNC Spindle Retrofit',  'PRJ-2026-03', 'Noah Foster',   '2026-11-20', '2026-12-22', 'PENDING',           'High-speed spindle assembly and angular bearings', 'seed', 'seed'),
    (5,  'PR-26-005', 'PRJ-2026-05 - Orion Servo Gantry Line',     'PRJ-2026-05', 'Liam Patel',    '2026-11-22', '2026-12-26', 'PENDING',           'Gantry servo drives and linear rails', 'seed', 'seed'),
    (6,  'PR-26-006', 'PRJ-2026-04 - Nova Optical Inspection Rig', 'PRJ-2026-04', 'Sofia Alvarez', '2026-11-19', '2026-12-20', 'PARTIALLY_ORDERED', 'Optical sensors, valves, and mounting hardware', 'seed', 'seed'),
    (7,  'PR-26-007', 'PRJ-2026-07 - Vega Automated Conveyor',     'PRJ-2026-07', 'Noah Foster',   '2026-11-25', '2027-01-05', 'PENDING',           'Conveyor belt rollers and pneumatic valves', 'seed', 'seed'),
    (8,  'PR-26-008', 'PRJ-2026-08 - Pulse Laser Welding Station', 'PRJ-2026-08', 'Liam Patel',    '2026-11-27', '2027-01-12', 'PENDING',           'Rotary servo stage and safety enclosure panels', 'seed', 'seed'),
    (9,  'PR-26-009', 'PRJ-2026-09 - Borealis Thermal Test Bench', 'PRJ-2026-09', 'Ethan Brooks',  '2026-11-30', '2027-01-20', 'PENDING',           'Heater cartridges, thermocouples, and mounting plates', 'seed', 'seed'),
    (10, 'PR-26-010', 'PRJ-2026-01 - Apex Linear Actuator Cell',   'PRJ-2026-01', 'Ethan Brooks',  '2026-11-29', '2026-12-24', 'ORDERED',           'Ball screw assemblies and flexible couplings', 'seed', 'seed'),
    (11, 'PR-26-011', 'PRJ-2026-02 - Helios Wafer Handler',        'PRJ-2026-02', 'Sofia Alvarez', '2026-11-24', '2026-12-16', 'ORDERED',           'Precision ground shafts and optical encoders', 'seed', 'seed'),
    (12, 'PR-26-012', 'PRJ-2026-03 - Titan CNC Spindle Retrofit',  'PRJ-2026-03', 'Noah Foster',   '2026-12-01', '2026-12-29', 'PENDING',           'Coolant manifold blocks and M8 socket fasteners', 'seed', 'seed'),
    (13, 'PR-26-013', 'PRJ-2026-04 - Nova Optical Inspection Rig', 'PRJ-2026-04', 'Sofia Alvarez', '2026-12-02', '2026-12-27', 'PENDING',           '24V industrial power supplies and drag chains', 'seed', 'seed'),
    (14, 'PR-26-014', 'PRJ-2026-06 - Atlas Vacuum Chamber Skid',   'PRJ-2026-06', 'Liam Patel',    '2026-12-03', '2026-12-19', 'PENDING',           'Viton O-rings and vacuum pressure transducers', 'seed', 'seed'),
    (15, 'PR-26-015', 'PRJ-2026-05 - Orion Servo Gantry Line',     'PRJ-2026-05', 'Liam Patel',    '2026-10-18', '2026-11-28', 'ORDERED',           'Planetary gearboxes and cable carriers', 'seed', 'seed'),
    (16, 'PR-26-016', 'PRJ-2026-01 - Apex Linear Actuator Cell',   'PRJ-2026-01', 'Ethan Brooks',  '2026-10-12', '2026-11-20', 'COMPLETED',         'Initial structural plates and timing pulleys', 'seed', 'seed'),
    (17, 'PR-26-017', 'PRJ-2026-02 - Helios Wafer Handler',        'PRJ-2026-02', 'Sofia Alvarez', '2026-10-08', '2026-11-15', 'COMPLETED',         'Cleanroom bulkhead fittings and sensors', 'seed', 'seed'),
    (18, 'PR-26-018', 'PRJ-2026-07 - Vega Automated Conveyor',     'PRJ-2026-07', 'Noah Foster',   '2026-10-25', '2026-12-08', 'ORDERED',           'Drive rollers and extruded frame rails', 'seed', 'seed'),
    (19, 'PR-26-019', 'PRJ-2026-08 - Pulse Laser Welding Station', 'PRJ-2026-08', 'Liam Patel',    '2026-10-29', '2026-12-10', 'PARTIALLY_ORDERED', 'Laser chiller manifolds and stepper drives', 'seed', 'seed'),
    (20, 'PR-26-020', 'PRJ-2026-03 - Titan CNC Spindle Retrofit',  'PRJ-2026-03', 'Noah Foster',   '2026-09-28', '2026-11-12', 'ORDERED',           'Spindle taper collars and drawbar springs', 'seed', 'seed'),
    (21, 'PR-26-021', 'PRJ-2026-06 - Atlas Vacuum Chamber Skid',   'PRJ-2026-06', 'Sofia Alvarez', '2026-09-22', '2026-11-05', 'COMPLETED',         'Stainless chamber ports and isolation bellows', 'seed', 'seed'),
    (22, 'PR-26-022', 'PRJ-2026-10 - Zenith Cleanroom Pick-Place', 'PRJ-2026-10', 'Ethan Brooks',  '2026-09-16', '2026-10-30', 'COMPLETED',         'Final spare belt and bearing kit', 'seed', 'seed');

SELECT setval(pg_get_serial_sequence('erp.scm_purchase_requisitions', 'id'), 22, true);

-- ----------------------------------------------------------------------------
-- 5. erp.scm_pr_items (48 PR lines across projects)
-- ----------------------------------------------------------------------------
INSERT INTO erp.scm_pr_items (
    pr_id, part_name, part_number, description, quantity_requested, quantity_ordered,
    unit_price_estimate, status, erp_project, created_by, updated_by
) VALUES
    -- PR-26-001 (PRJ-2026-02)
    (1, 'Linear Guide Rail 600mm',             'PRT-LM-101', '600x20x18mm hardened steel rail, 2 blocks',       12,  6, 185.00, 'PARTIALLY_ORDERED', 'PRJ-2026-02 - Helios Wafer Handler', 'seed', 'seed'),
    (1, 'Brushless Servo Motor 750W',          'PRT-SV-305', '750W AC servo 220V 80mm flange, 23-bit encoder',    6,  4, 420.00, 'PARTIALLY_ORDERED', 'PRJ-2026-02 - Helios Wafer Handler', 'seed', 'seed'),
    (1, 'Laser Displacement Sensor 50-200mm',  'PRT-SN-602', 'CMOS laser sensor 50-200mm range, 24VDC RS485',     6,  0, 310.00, 'UNFULFILLED',       'PRJ-2026-02 - Helios Wafer Handler', 'seed', 'seed'),

    -- PR-26-002 (PRJ-2026-06)
    (2, 'Angular Contact Bearing 40x80x18',    'PRT-BR-204', 'Precision 7208B angular contact bearing 40x80x18', 12,  0,  78.00, 'UNFULFILLED',       'PRJ-2026-06 - Atlas Vacuum Chamber Skid', 'seed', 'seed'),
    (2, 'Proportional Pneumatic Valve 24VDC',  'PRT-VL-410', '5/3 proportional solenoid valve G1/4 24VDC',        8,  0, 215.00, 'UNFULFILLED',       'PRJ-2026-06 - Atlas Vacuum Chamber Skid', 'seed', 'seed'),
    (2, 'CF100 Stainless Vacuum Flange',       'PRT-VC-702', '316L SS CF100 rotatable vacuum flange OD 152mm',    6,  4, 145.00, 'PARTIALLY_ORDERED', 'PRJ-2026-06 - Atlas Vacuum Chamber Skid', 'seed', 'seed'),

    -- PR-26-003 (PRJ-2026-01)
    (3, 'Linear Guide Rail 600mm',             'PRT-LM-101', '600x20x18mm hardened steel rail, 2 blocks',       10,  0, 185.00, 'UNFULFILLED',       'PRJ-2026-01 - Apex Linear Actuator Cell', 'seed', 'seed'),
    (3, 'Angular Contact Bearing 40x80x18',    'PRT-BR-204', 'Precision 7208B angular contact bearing 40x80x18', 12,  0,  78.00, 'UNFULFILLED',       'PRJ-2026-01 - Apex Linear Actuator Cell', 'seed', 'seed'),
    (3, 'Anodized 6061-T6 Mounting Plate',     'PRT-AL-512', '300x200x15mm 6061-T6 aluminum clear anodized',    10,  0, 112.00, 'UNFULFILLED',       'PRJ-2026-01 - Apex Linear Actuator Cell', 'seed', 'seed'),

    -- PR-26-004 (PRJ-2026-03)
    (4, 'Angular Contact Bearing 40x80x18',    'PRT-BR-204', 'Precision 7208B angular contact bearing 40x80x18', 10,  0,  78.00, 'UNFULFILLED',       'PRJ-2026-03 - Titan CNC Spindle Retrofit', 'seed', 'seed'),
    (4, 'High-Speed Cartridge Spindle 18kRPM', 'PRT-SP-701', '4.5kW water-cooled HSK-A63 spindle 80mm dia',      4,  2,1450.00, 'PARTIALLY_ORDERED', 'PRJ-2026-03 - Titan CNC Spindle Retrofit', 'seed', 'seed'),
    (4, 'Precision Ground Ball Screw 1605',    'PRT-BS-703', 'C5 ground ball screw 16mm dia 5mm lead 500mm',      6,  0, 260.00, 'UNFULFILLED',       'PRJ-2026-03 - Titan CNC Spindle Retrofit', 'seed', 'seed'),

    -- PR-26-005 (PRJ-2026-05)
    (5, 'Linear Guide Rail 600mm',             'PRT-LM-101', '600x20x18mm hardened steel rail, 2 blocks',        8,  0, 185.00, 'UNFULFILLED',       'PRJ-2026-05 - Orion Servo Gantry Line', 'seed', 'seed'),
    (5, 'Brushless Servo Motor 750W',          'PRT-SV-305', '750W AC servo 220V 80mm flange, 23-bit encoder',    8,  0, 420.00, 'UNFULFILLED',       'PRJ-2026-05 - Orion Servo Gantry Line', 'seed', 'seed'),
    (5, 'Planetary Gearbox 10:1 NEMA34',       'PRT-GB-706', '10:1 low-backlash planetary reducer <5 arcmin',     6,  0, 390.00, 'UNFULFILLED',       'PRJ-2026-05 - Orion Servo Gantry Line', 'seed', 'seed'),

    -- PR-26-006 (PRJ-2026-04)
    (6, 'Proportional Pneumatic Valve 24VDC',  'PRT-VL-410', '5/3 proportional solenoid valve G1/4 24VDC',        6,  0, 215.00, 'UNFULFILLED',       'PRJ-2026-04 - Nova Optical Inspection Rig', 'seed', 'seed'),
    (6, 'Anodized 6061-T6 Mounting Plate',     'PRT-AL-512', '300x200x15mm 6061-T6 aluminum clear anodized',     8,  0, 112.00, 'UNFULFILLED',       'PRJ-2026-04 - Nova Optical Inspection Rig', 'seed', 'seed'),
    (6, 'Laser Displacement Sensor 50-200mm',  'PRT-SN-602', 'CMOS laser sensor 50-200mm range, 24VDC RS485',     4,  0, 310.00, 'UNFULFILLED',       'PRJ-2026-04 - Nova Optical Inspection Rig', 'seed', 'seed'),

    -- PR-26-007 (PRJ-2026-07)
    (7, 'Proportional Pneumatic Valve 24VDC',  'PRT-VL-410', '5/3 proportional solenoid valve G1/4 24VDC',        6,  0, 215.00, 'UNFULFILLED',       'PRJ-2026-07 - Vega Automated Conveyor', 'seed', 'seed'),
    (7, 'Motorized Conveyor Drive Roller 500mm','PRT-DR-710','24VDC brushless drive roller 50mm dia x 500mm',   12,  0, 175.00, 'UNFULFILLED',       'PRJ-2026-07 - Vega Automated Conveyor', 'seed', 'seed'),
    (7, 'Aluminum T-Slot Extrusion 80x80',     'PRT-TR-711', '80x80mm heavy-duty T-slot profile 2000mm length',  18,  0,  94.00, 'UNFULFILLED',       'PRJ-2026-07 - Vega Automated Conveyor', 'seed', 'seed'),

    -- PR-26-008 (PRJ-2026-08)
    (8, 'Brushless Servo Motor 750W',          'PRT-SV-305', '750W AC servo 220V 80mm flange, 23-bit encoder',    4,  0, 420.00, 'UNFULFILLED',       'PRJ-2026-08 - Pulse Laser Welding Station', 'seed', 'seed'),
    (8, 'Laser Safety Polycarbonate Window',   'PRT-PL-709', 'OD7+ 1064nm safety viewing window 400x300x6mm',     6,  0, 240.00, 'UNFULFILLED',       'PRJ-2026-08 - Pulse Laser Welding Station', 'seed', 'seed'),
    (8, 'Chiller Coolant Manifold 6-Port',     'PRT-MN-719', 'Anodized 6-port brass/alu water manifold G3/8',     4,  0, 165.00, 'UNFULFILLED',       'PRJ-2026-08 - Pulse Laser Welding Station', 'seed', 'seed'),

    -- PR-26-009 (PRJ-2026-09)
    (9, 'Anodized 6061-T6 Mounting Plate',     'PRT-AL-512', '300x200x15mm 6061-T6 aluminum clear anodized',     6,  0, 112.00, 'UNFULFILLED',       'PRJ-2026-09 - Borealis Thermal Test Bench', 'seed', 'seed'),
    (9, 'Cartridge Heater 500W 240V',          'PRT-HT-714', '12.5mm dia x 150mm SS sheath 500W 240V heater',    12,  0,  48.00, 'UNFULFILLED',       'PRJ-2026-09 - Borealis Thermal Test Bench', 'seed', 'seed'),
    (9, 'Nickel-Chromium Thermocouple K-Type', 'PRT-NK-713', 'Inconel probe 3mm dia x 200mm K-type sensor',      16,  0,  36.00, 'UNFULFILLED',       'PRJ-2026-09 - Borealis Thermal Test Bench', 'seed', 'seed'),

    -- PR-26-010 (PRJ-2026-01)
    (10, 'Precision Ground Ball Screw 1605',   'PRT-BS-703', 'C5 ground ball screw 16mm dia 5mm lead 500mm',      8,  8, 260.00, 'ORDERED',           'PRJ-2026-01 - Apex Linear Actuator Cell', 'seed', 'seed'),
    (10, 'Zero-Backlash Jaw Coupling 14mm',    'PRT-CP-704', 'Aluminum spider coupling 14mm bore x 40mm OD',     16, 16,  42.00, 'ORDERED',           'PRJ-2026-01 - Apex Linear Actuator Cell', 'seed', 'seed'),

    -- PR-26-011 (PRJ-2026-02)
    (11, 'Hardened Linear Shaft 25x800mm',     'PRT-SH-712', 'Cf53 induction hardened shaft 25mm dia x 800mm',   10, 10,  68.00, 'ORDERED',           'PRJ-2026-02 - Helios Wafer Handler', 'seed', 'seed'),
    (11, 'Cable Drag Chain 25x57mm 2m',        'PRT-CH-705', 'Reinforced nylon energy chain 25x57mm R75 2m',      8,  8,  74.00, 'ORDERED',           'PRJ-2026-02 - Helios Wafer Handler', 'seed', 'seed'),

    -- PR-26-012 (PRJ-2026-03)
    (12, 'Cast Iron Flange Pillow Block',      'PRT-FL-707', '4-bolt UCF208 flange bearing unit 40mm bore',      12,  0,  58.00, 'UNFULFILLED',       'PRJ-2026-03 - Titan CNC Spindle Retrofit', 'seed', 'seed'),
    (12, 'M8x25 Class 12.9 Socket Cap Screw',  'PRT-FT-715', 'Alloy steel black oxide M8x25 SHCS (pack of 10)',  80,  0,   9.50, 'UNFULFILLED',       'PRJ-2026-03 - Titan CNC Spindle Retrofit', 'seed', 'seed'),

    -- PR-26-013 (PRJ-2026-04)
    (13, 'DIN Rail PSU 480W 24VDC 20A',        'PRT-PS-708', 'Industrial DIN PSU 120/240VAC to 24VDC 20A',      6,  0, 138.00, 'UNFULFILLED',       'PRJ-2026-04 - Nova Optical Inspection Rig', 'seed', 'seed'),
    (13, 'Shielded Servo Encoder Cable 5m',    'PRT-CB-717', 'High-flex shielded twisted pair cable M23 5m',     14,  0,  52.00, 'UNFULFILLED',       'PRJ-2026-04 - Nova Optical Inspection Rig', 'seed', 'seed'),

    -- PR-26-014 (PRJ-2026-06)
    (14, 'Viton Vacuum Seal Gasket CF100',     'PRT-GS-716', 'Fluoroelastomer gasket ID 101.6mm OD 122mm',     16,  0,  29.00, 'UNFULFILLED',       'PRJ-2026-06 - Atlas Vacuum Chamber Skid', 'seed', 'seed'),
    (14, 'Pneumatic Safety Dump Relay',        'PRT-RL-718', 'Dual-channel safety relay 24VDC 4NO/1NC',           6,  0, 128.00, 'UNFULFILLED',       'PRJ-2026-06 - Atlas Vacuum Chamber Skid', 'seed', 'seed'),

    -- PR-26-015 (PRJ-2026-05)
    (15, 'Planetary Gearbox 10:1 NEMA34',      'PRT-GB-706', '10:1 low-backlash planetary reducer <5 arcmin',     6,  6, 390.00, 'ORDERED',           'PRJ-2026-05 - Orion Servo Gantry Line', 'seed', 'seed'),
    (15, 'Cable Drag Chain 25x57mm 2m',        'PRT-CH-705', 'Reinforced nylon energy chain 25x57mm R75 2m',     10, 10,  74.00, 'ORDERED',           'PRJ-2026-05 - Orion Servo Gantry Line', 'seed', 'seed'),

    -- PR-26-016 (PRJ-2026-01)
    (16, 'Zero-Backlash Jaw Coupling 14mm',    'PRT-CP-704', 'Aluminum spider coupling 14mm bore x 40mm OD',     10, 10,  42.00, 'COMPLETED',         'PRJ-2026-01 - Apex Linear Actuator Cell', 'seed', 'seed'),
    (16, 'M8x25 Class 12.9 Socket Cap Screw',  'PRT-FT-715', 'Alloy steel black oxide M8x25 SHCS (pack of 10)',  50, 50,   9.50, 'COMPLETED',         'PRJ-2026-01 - Apex Linear Actuator Cell', 'seed', 'seed'),

    -- PR-26-017 (PRJ-2026-02)
    (17, 'DIN Rail PSU 480W 24VDC 20A',        'PRT-PS-708', 'Industrial DIN PSU 120/240VAC to 24VDC 20A',      4,  4, 138.00, 'COMPLETED',         'PRJ-2026-02 - Helios Wafer Handler', 'seed', 'seed'),
    (17, 'Shielded Servo Encoder Cable 5m',    'PRT-CB-717', 'High-flex shielded twisted pair cable M23 5m',      8,  8,  52.00, 'COMPLETED',         'PRJ-2026-02 - Helios Wafer Handler', 'seed', 'seed'),

    -- PR-26-018 (PRJ-2026-07)
    (18, 'Motorized Conveyor Drive Roller 500mm','PRT-DR-710','24VDC brushless drive roller 50mm dia x 500mm',   10, 10, 175.00, 'ORDERED',           'PRJ-2026-07 - Vega Automated Conveyor', 'seed', 'seed'),

    -- PR-26-019 (PRJ-2026-08)
    (19, 'Chiller Coolant Manifold 6-Port',    'PRT-MN-719', 'Anodized 6-port brass/alu water manifold G3/8',     4,  4, 165.00, 'ORDERED',           'PRJ-2026-08 - Pulse Laser Welding Station', 'seed', 'seed'),
    (19, 'Cartridge Heater 500W 240V',         'PRT-HT-714', '12.5mm dia x 150mm SS sheath 500W 240V heater',     8,  0,  48.00, 'UNFULFILLED',       'PRJ-2026-08 - Pulse Laser Welding Station', 'seed', 'seed'),

    -- PR-26-020 (PRJ-2026-03)
    (20, 'Cast Iron Flange Pillow Block',      'PRT-FL-707', '4-bolt UCF208 flange bearing unit 40mm bore',       8,  8,  58.00, 'ORDERED',           'PRJ-2026-03 - Titan CNC Spindle Retrofit', 'seed', 'seed'),

    -- PR-26-021 (PRJ-2026-06)
    (21, 'Viton Vacuum Seal Gasket CF100',     'PRT-GS-716', 'Fluoroelastomer gasket ID 101.6mm OD 122mm',      12, 12,  29.00, 'COMPLETED',         'PRJ-2026-06 - Atlas Vacuum Chamber Skid', 'seed', 'seed'),

    -- PR-26-022 (PRJ-2026-10)
    (22, 'Hardened Linear Shaft 25x800mm',     'PRT-SH-712', 'Cf53 induction hardened shaft 25mm dia x 800mm',    6,  6,  68.00, 'COMPLETED',         'PRJ-2026-10 - Zenith Cleanroom Pick-Place', 'seed', 'seed');

-- ----------------------------------------------------------------------------
-- 6. erp.scm_purchase_orders (40 POs: 22 recent <=90d, 18 older >90d)
--    Covers all 8 statuses: DRAFT, CREATED, SENT_TO_SUPPLIER, ACKNOWLEDGED,
--    PARTIALLY_DELIVERED, DELIVERED, OVERDUE, CANCELLED
-- ----------------------------------------------------------------------------
INSERT INTO erp.scm_purchase_orders (
    po_number, vendor_name, vendor_email, order_date, expected_delivery_date,
    actual_delivery_date, status, total_amount, last_followup_at, followup_count,
    project, project_code, notes, vendor_eta, vendor_status, tracking_number,
    courier_name, vendor_update_at, buyer_email, currency, created_by, updated_by
) VALUES
    -- Recent <= 90 days (22 POs, order_date >= 2026-09-11)
    ('PO-26-1001', 'Pacific Alloy Foundry',         'dispatch@pacificalloy.com',   '2026-12-07', '2026-12-24', NULL,         'DRAFT',               2240.00, NULL,                         0, 'PRJ-2026-01 - Apex Linear Actuator Cell',   'PRJ-2026-01', 'Draft awaiting buyer signoff for anodized plates', NULL,         NULL,              NULL,             NULL,              NULL,                       'maya.lin@apexprecision.io',   'USD', 'seed', 'seed'),
    ('PO-26-1002', 'Alpine Linear Systems',         'fulfillment@alpinelinear.com','2026-12-05', '2026-12-19', NULL,         'CREATED',             1110.00, NULL,                         0, 'PRJ-2026-02 - Helios Wafer Handler',        'PRJ-2026-02', 'PO released in ERP, pending dispatch to vendor',    NULL,         NULL,              NULL,             NULL,              NULL,                       'maya.lin@apexprecision.io',   'USD', 'seed', 'seed'),
    ('PO-26-1003', 'Pacific Alloy Foundry',         'dispatch@pacificalloy.com',   '2026-12-02', '2026-12-16', NULL,         'CREATED',              580.00, NULL,                         0, 'PRJ-2026-06 - Atlas Vacuum Chamber Skid',   'PRJ-2026-06', 'Urgent CF100 flanges for vacuum skid',             NULL,         NULL,              NULL,             NULL,              NULL,                       'david.chen@apexprecision.io', 'USD', 'seed', 'seed'),
    ('PO-26-1004', 'Kestrel Motion Dynamics',       'orders@kestrelmotion.com',    '2026-11-28', '2026-12-15', NULL,         'SENT_TO_SUPPLIER',    1680.00, '2026-12-06 09:00:00+00',     1, 'PRJ-2026-02 - Helios Wafer Handler',        'PRJ-2026-02', 'Sent PO to Kestrel; awaiting acknowledgement',     NULL,         NULL,              NULL,             NULL,              NULL,                       'maya.lin@apexprecision.io',   'USD', 'seed', 'seed'),
    ('PO-26-1005', 'Cascade Mechatronics Corp',     'supply@cascademech.com',      '2026-11-25', '2026-12-22', NULL,         'SENT_TO_SUPPLIER',    2900.00, '2026-12-05 14:30:00+00',     1, 'PRJ-2026-03 - Titan CNC Spindle Retrofit',  'PRJ-2026-03', 'Cartridge spindle PO transmitted',                 NULL,         NULL,              NULL,             NULL,              NULL,                       'david.chen@apexprecision.io', 'USD', 'seed', 'seed'),
    ('PO-26-1006', 'Vortex Fluid Controls',         'support@vortexfluid.com',     '2026-11-14', '2026-12-18', NULL,         'SENT_TO_SUPPLIER',     660.00, '2026-11-20 11:00:00+00',     1, 'PRJ-2026-08 - Pulse Laser Welding Station', 'PRJ-2026-08', 'No supplier reply since Nov 20 (stale)',           NULL,         NULL,              NULL,             NULL,              NULL,                       'priya.nair@apexprecision.io', 'USD', 'seed', 'seed'),
    ('PO-26-1007', 'Alpine Linear Systems',         'fulfillment@alpinelinear.com','2026-11-20', '2026-12-13', NULL,         'ACKNOWLEDGED',        2752.00, '2026-12-04 10:15:00+00',     1, 'PRJ-2026-01 - Apex Linear Actuator Cell',   'PRJ-2026-01', 'Shipped via FedEx Freight, arriving early',        '2026-12-12', 'In Transit',      'FDX-884120931',  'FedEx Freight',   '2026-12-08 15:20:00+00', 'maya.lin@apexprecision.io',   'USD', 'seed', 'seed'),
    ('PO-26-1008', 'Cascade Mechatronics Corp',     'supply@cascademech.com',      '2026-11-18', '2026-12-14', NULL,         'ACKNOWLEDGED',        1272.00, '2026-12-03 16:00:00+00',     1, 'PRJ-2026-02 - Helios Wafer Handler',        'PRJ-2026-02', 'In transit DHL Express, customs cleared',          '2026-12-14', 'In Transit',      'DHL-449021875',  'DHL Express',     '2026-12-09 08:45:00+00', 'maya.lin@apexprecision.io',   'USD', 'seed', 'seed'),
    ('PO-26-1009', 'Nordic Precision Bearings',     'sales@nordicbearings.eu',     '2026-11-22', '2026-12-21', NULL,         'ACKNOWLEDGED',        2340.00, '2026-12-07 13:00:00+00',     1, 'PRJ-2026-05 - Orion Servo Gantry Line',     'PRJ-2026-05', 'Confirmed assembly completion Dec 16',             '2026-12-20', 'Confirmed',       NULL,             NULL,              '2026-12-08 11:10:00+00', 'david.chen@apexprecision.io', 'USD', 'seed', 'seed'),
    ('PO-26-1010', 'Kestrel Motion Dynamics',       'orders@kestrelmotion.com',    '2026-11-12', '2026-12-16', NULL,         'ACKNOWLEDGED',        1750.00, '2026-12-06 10:00:00+00',     2, 'PRJ-2026-07 - Vega Automated Conveyor',     'PRJ-2026-07', 'Vendor pushed ETA from Dec 16 to Dec 24',          '2026-12-24', 'Delayed by Vendor',NULL,            NULL,              '2026-12-08 17:00:00+00', 'priya.nair@apexprecision.io', 'USD', 'seed', 'seed'),
    ('PO-26-1011', 'Cascade Mechatronics Corp',     'supply@cascademech.com',      '2026-10-28', '2026-12-15', NULL,         'PARTIALLY_DELIVERED', 1628.00, '2026-12-05 09:30:00+00',     1, 'PRJ-2026-05 - Orion Servo Gantry Line',     'PRJ-2026-05', '6 of 10 drag chains delivered; 4 in transit',      '2026-12-14', 'Partially Shipped','UPS-1Z99281044', 'UPS Supply Chain','2026-12-08 14:00:00+00', 'david.chen@apexprecision.io', 'USD', 'seed', 'seed'),
    ('PO-26-1012', 'Nordic Precision Bearings',     'sales@nordicbearings.eu',     '2026-10-20', '2026-12-04', NULL,         'PARTIALLY_DELIVERED', 1244.00, '2026-12-07 08:30:00+00',     2, 'PRJ-2026-03 - Titan CNC Spindle Retrofit',  'PRJ-2026-03', '4 of 8 pillow blocks received; remainder overdue', '2026-12-13', 'Backorder Shipped','FDX-771209341', 'FedEx Priority',  '2026-12-08 12:30:00+00', 'david.chen@apexprecision.io', 'USD', 'seed', 'seed'),
    ('PO-26-1013', 'Stratos Sensor Technologies',   'ops@stratossensors.com',      '2026-11-05', '2026-12-26', NULL,         'PARTIALLY_DELIVERED', 1860.00, '2026-12-01 15:00:00+00',     1, 'PRJ-2026-04 - Nova Optical Inspection Rig', 'PRJ-2026-04', 'First batch of 3 sensors delivered',               '2026-12-24', 'In Production',   NULL,             NULL,              '2026-12-03 10:00:00+00', 'priya.nair@apexprecision.io', 'USD', 'seed', 'seed'),
    ('PO-26-1014', 'Ironwood Fasteners & Hardware', 'quotes@ironwoodfasteners.com','2026-10-15', '2026-11-18', '2026-11-16', 'DELIVERED',            895.00, NULL,                         0, 'PRJ-2026-01 - Apex Linear Actuator Cell',   'PRJ-2026-01', 'Delivered 2 days early',                           '2026-11-16', 'Delivered',       'UPS-1Z88412009', 'UPS Ground',      '2026-11-16 14:15:00+00', 'maya.lin@apexprecision.io',   'USD', 'seed', 'seed'),
    ('PO-26-1015', 'Stratos Sensor Technologies',   'ops@stratossensors.com',      '2026-10-22', '2026-11-25', '2026-11-29', 'DELIVERED',            968.00, '2026-11-26 09:00:00+00',     1, 'PRJ-2026-02 - Helios Wafer Handler',        'PRJ-2026-02', 'Delivered 4 days late due to carrier weather hold','2026-11-29', 'Delivered',       'FDX-660198234',  'FedEx Express',   '2026-11-29 16:40:00+00', 'maya.lin@apexprecision.io',   'USD', 'seed', 'seed'),
    ('PO-26-1016', 'Vortex Fluid Controls',         'support@vortexfluid.com',     '2026-11-01', '2026-12-03', '2026-12-02', 'DELIVERED',            348.00, NULL,                         0, 'PRJ-2026-06 - Atlas Vacuum Chamber Skid',   'PRJ-2026-06', 'Viton gaskets received in full on time',           '2026-12-02', 'Delivered',       'DHL-330918472',  'DHL Express',     '2026-12-02 11:00:00+00', 'david.chen@apexprecision.io', 'USD', 'seed', 'seed'),
    ('PO-26-1017', 'Nordic Precision Bearings',     'sales@nordicbearings.eu',     '2026-10-10', '2026-11-28', NULL,         'OVERDUE',             1488.00, '2026-12-05 11:00:00+00',     2, 'PRJ-2026-03 - Titan CNC Spindle Retrofit',  'PRJ-2026-03', 'Overdue 12 days; heat-treat bottleneck at supplier','2026-12-16', 'Delayed',         NULL,             NULL,              '2026-12-06 09:20:00+00', 'david.chen@apexprecision.io', 'USD', 'seed', 'seed'),
    ('PO-26-1018', 'Vortex Fluid Controls',         'support@vortexfluid.com',     '2026-10-18', '2026-12-02', NULL,         'OVERDUE',             1720.00, '2026-12-04 14:00:00+00',     2, 'PRJ-2026-06 - Atlas Vacuum Chamber Skid',   'PRJ-2026-06', 'Overdue 8 days; proportional valves stuck in QC',  '2026-12-14', 'QC Hold',         NULL,             NULL,              '2026-12-05 16:00:00+00', 'maya.lin@apexprecision.io',   'USD', 'seed', 'seed'),
    ('PO-26-1019', 'Alpine Linear Systems',         'fulfillment@alpinelinear.com','2026-09-25', '2026-11-20', NULL,         'OVERDUE',             1480.00, '2026-11-22 10:00:00+00',     1, 'PRJ-2026-05 - Orion Servo Gantry Line',     'PRJ-2026-05', 'Overdue 20 days and stale (no update since Nov 22)',NULL,        'No Response',     NULL,             NULL,              NULL,                       'priya.nair@apexprecision.io', 'USD', 'seed', 'seed'),
    ('PO-26-1020', 'Stratos Sensor Technologies',   'ops@stratossensors.com',      '2026-12-08', '2026-12-30', NULL,         'DRAFT',                828.00, NULL,                         0, 'PRJ-2026-04 - Nova Optical Inspection Rig', 'PRJ-2026-04', 'Draft PO for 24V power supplies',                  NULL,         NULL,              NULL,             NULL,              NULL,                       'priya.nair@apexprecision.io', 'USD', 'seed', 'seed'),
    ('PO-26-1021', 'Ironwood Fasteners & Hardware', 'quotes@ironwoodfasteners.com','2026-11-10', '2026-12-17', NULL,         'CREATED',              760.00, NULL,                         0, 'PRJ-2026-03 - Titan CNC Spindle Retrofit',  'PRJ-2026-03', 'Stale PO created Nov 10 without vendor ack',       NULL,         NULL,              NULL,             NULL,              NULL,                       'david.chen@apexprecision.io', 'USD', 'seed', 'seed'),
    ('PO-26-1022', 'Pacific Alloy Foundry',         'dispatch@pacificalloy.com',   '2026-09-18', '2026-10-30', NULL,         'CANCELLED',            896.00, NULL,                         0, 'PRJ-2026-04 - Nova Optical Inspection Rig', 'PRJ-2026-04', 'Cancelled after plate rev B drawing update',       NULL,         'Cancelled',       NULL,             NULL,              NULL,                       'priya.nair@apexprecision.io', 'USD', 'seed', 'seed'),

    -- Older > 90 days (18 POs, order_date < 2026-09-11) for Consolidation history & 90d filter verification
    ('PO-26-0951', 'Alpine Linear Systems',         'fulfillment@alpinelinear.com','2026-08-22', '2026-10-05', '2026-10-03', 'DELIVERED',           1850.00, NULL,                         0, 'PRJ-2026-01 - Apex Linear Actuator Cell',   'PRJ-2026-01', 'Historical 2026 PO delivered on time',             '2026-10-03', 'Delivered',       'FDX-550129384',  'FedEx Freight',   '2026-10-03 13:00:00+00', 'maya.lin@apexprecision.io',   'USD', 'seed', 'seed'),
    ('PO-26-0952', 'Kestrel Motion Dynamics',       'orders@kestrelmotion.com',    '2026-08-14', '2026-10-01', NULL,         'OVERDUE',             2520.00, '2026-11-10 09:00:00+00',     3, 'PRJ-2026-02 - Helios Wafer Handler',        'PRJ-2026-02', 'Legacy >90d PO delayed at sub-tier winding house',  '2026-12-18', 'Delayed',         NULL,             NULL,              '2026-11-12 10:00:00+00', 'maya.lin@apexprecision.io',   'USD', 'seed', 'seed'),
    ('PO-26-0953', 'Nordic Precision Bearings',     'sales@nordicbearings.eu',     '2026-08-05', '2026-09-18', '2026-09-24', 'DELIVERED',           1560.00, '2026-09-20 10:00:00+00',     1, 'PRJ-2026-03 - Titan CNC Spindle Retrofit',  'PRJ-2026-03', 'Delivered 6 days late',                            '2026-09-24', 'Delivered',       'DHL-220981741',  'DHL Express',     '2026-09-24 15:00:00+00', 'david.chen@apexprecision.io', 'USD', 'seed', 'seed'),
    ('PO-26-0954', 'Stratos Sensor Technologies',   'ops@stratossensors.com',      '2026-07-28', '2026-09-10', '2026-09-09', 'DELIVERED',           1860.00, NULL,                         0, 'PRJ-2026-04 - Nova Optical Inspection Rig', 'PRJ-2026-04', 'Delivered on time',                                '2026-09-09', 'Delivered',       'UPS-1Z44109283', 'UPS Express',     '2026-09-09 12:00:00+00', 'priya.nair@apexprecision.io', 'USD', 'seed', 'seed'),
    ('PO-26-0955', 'Vortex Fluid Controls',         'support@vortexfluid.com',     '2026-07-19', '2026-09-05', NULL,         'PARTIALLY_DELIVERED', 1720.00, '2026-11-15 11:00:00+00',     2, 'PRJ-2026-06 - Atlas Vacuum Chamber Skid',   'PRJ-2026-06', '5 of 8 valves received; 3 backordered (>90d PO)',  '2026-12-20', 'Partial',         NULL,             NULL,              '2026-11-18 14:00:00+00', 'david.chen@apexprecision.io', 'USD', 'seed', 'seed'),
    ('PO-26-0956', 'Pacific Alloy Foundry',         'dispatch@pacificalloy.com',   '2026-06-25', '2026-08-10', '2026-08-08', 'DELIVERED',           1120.00, NULL,                         0, 'PRJ-2026-10 - Zenith Cleanroom Pick-Place', 'PRJ-2026-10', 'Cleanroom frames delivered early',                 '2026-08-08', 'Delivered',       'FDX-338192011',  'FedEx Freight',   '2026-08-08 09:30:00+00', 'maya.lin@apexprecision.io',   'USD', 'seed', 'seed'),
    ('PO-26-0957', 'Cascade Mechatronics Corp',     'supply@cascademech.com',      '2026-06-12', '2026-07-28', NULL,         'PARTIALLY_DELIVERED', 1560.00, '2026-10-20 14:00:00+00',     2, 'PRJ-2026-01 - Apex Linear Actuator Cell',   'PRJ-2026-01', '4 of 6 ball screws delivered',                     '2026-12-19', 'Partial',         NULL,             NULL,              '2026-10-22 10:00:00+00', 'maya.lin@apexprecision.io',   'USD', 'seed', 'seed'),
    ('PO-26-0958', 'Ironwood Fasteners & Hardware', 'quotes@ironwoodfasteners.com','2026-05-30', '2026-07-15', NULL,         'CANCELLED',            475.00, NULL,                         0, 'PRJ-2026-10 - Zenith Cleanroom Pick-Place', 'PRJ-2026-10', 'Superseded by metric stainless kit',              NULL,         'Cancelled',       NULL,             NULL,              NULL,                       'priya.nair@apexprecision.io', 'USD', 'seed', 'seed'),

    -- 2025 Historical POs (10 POs)
    ('PO-25-0901', 'Alpine Linear Systems',         'fulfillment@alpinelinear.com','2025-06-15', '2025-07-30', '2025-07-28', 'DELIVERED',           2220.00, NULL,                         0, 'PRJ-2025-01 - Meridian Rotary Indexer',     'PRJ-2025-01', '2025 historical delivered on time',                '2025-07-28', 'Delivered',       'FDX-110293841',  'FedEx Freight',   '2025-07-28 11:00:00+00', 'maya.lin@apexprecision.io',   'USD', 'seed', 'seed'),
    ('PO-25-0902', 'Nordic Precision Bearings',     'sales@nordicbearings.eu',     '2025-07-02', '2025-08-15', '2025-08-21', 'DELIVERED',           1248.00, '2025-08-17 09:00:00+00',     1, 'PRJ-2025-01 - Meridian Rotary Indexer',     'PRJ-2025-01', 'Delivered 6 days late in 2025',                    '2025-08-21', 'Delivered',       'DHL-110928374',  'DHL Express',     '2025-08-21 15:30:00+00', 'david.chen@apexprecision.io', 'USD', 'seed', 'seed'),
    ('PO-25-0903', 'Pacific Alloy Foundry',         'dispatch@pacificalloy.com',   '2025-08-10', '2025-09-25', '2025-09-24', 'DELIVERED',           1792.00, NULL,                         0, 'PRJ-2025-02 - Vanguard Pneumatic Press',    'PRJ-2025-02', 'Plates delivered 1 day early',                       '2025-09-24', 'Delivered',       'UPS-1Z11928374', 'UPS Freight',     '2025-09-24 10:00:00+00', 'maya.lin@apexprecision.io',   'USD', 'seed', 'seed'),
    ('PO-25-0904', 'Vortex Fluid Controls',         'support@vortexfluid.com',     '2025-09-04', '2025-10-18', '2025-10-18', 'DELIVERED',           2580.00, NULL,                         0, 'PRJ-2025-02 - Vanguard Pneumatic Press',    'PRJ-2025-02', 'Valves delivered on exact due date',               '2025-10-18', 'Delivered',       'FDX-119283745',  'FedEx Priority',  '2025-10-18 14:20:00+00', 'priya.nair@apexprecision.io', 'USD', 'seed', 'seed'),
    ('PO-25-0905', 'Kestrel Motion Dynamics',       'orders@kestrelmotion.com',    '2025-10-12', '2025-11-28', '2025-12-05', 'DELIVERED',           3360.00, '2025-11-30 10:00:00+00',     1, 'PRJ-2025-03 - Summit Coolant Filtration',   'PRJ-2025-03', 'Delivered 7 days late',                            '2025-12-05', 'Delivered',       'UPS-1Z22918273', 'UPS Ground',      '2025-12-05 16:00:00+00', 'david.chen@apexprecision.io', 'USD', 'seed', 'seed'),
    ('PO-25-0906', 'Cascade Mechatronics Corp',     'supply@cascademech.com',      '2025-11-08', '2025-12-20', '2025-12-18', 'DELIVERED',           2340.00, NULL,                         0, 'PRJ-2025-03 - Summit Coolant Filtration',   'PRJ-2025-03', 'Delivered 2 days early',                           '2025-12-18', 'Delivered',       'FDX-220192837',  'FedEx Freight',   '2025-12-18 11:45:00+00', 'maya.lin@apexprecision.io',   'USD', 'seed', 'seed'),
    ('PO-25-0907', 'Stratos Sensor Technologies',   'ops@stratossensors.com',      '2025-12-02', '2026-01-20', '2026-01-19', 'DELIVERED',           1240.00, NULL,                         0, 'PRJ-2025-04 - Horizon Palletizer Frame',    'PRJ-2025-04', 'Delivered on time',                                '2026-01-19', 'Delivered',       'DHL-220192831',  'DHL Express',     '2026-01-19 13:15:00+00', 'priya.nair@apexprecision.io', 'USD', 'seed', 'seed'),
    ('PO-25-0908', 'Pacific Alloy Foundry',         'dispatch@pacificalloy.com',   '2026-01-15', '2026-03-01', NULL,         'OVERDUE',             1692.00, '2026-09-12 09:00:00+00',     3, 'PRJ-2025-04 - Horizon Palletizer Frame',    'PRJ-2025-04', 'Warranty replacement extrusions pending (>90d)',   NULL,         'Pending Dispute', NULL,             NULL,              NULL,                       'david.chen@apexprecision.io', 'USD', 'seed', 'seed'),
    ('PO-25-0909', 'Ironwood Fasteners & Hardware', 'quotes@ironwoodfasteners.com','2026-02-01', '2026-03-10', '2026-03-09', 'DELIVERED',            570.00, NULL,                         0, 'PRJ-2025-04 - Horizon Palletizer Frame',    'PRJ-2025-04', 'Fastener kit delivered on time',                   '2026-03-09', 'Delivered',       'UPS-1Z33918274', 'UPS Ground',      '2026-03-09 09:50:00+00', 'priya.nair@apexprecision.io', 'USD', 'seed', 'seed'),
    ('PO-25-0910', 'Cascade Mechatronics Corp',     'supply@cascademech.com',      '2025-11-20', '2026-01-10', NULL,         'CANCELLED',            740.00, NULL,                         0, 'PRJ-2025-03 - Summit Coolant Filtration',   'PRJ-2025-03', 'Cancelled duplicate energy chain order',           NULL,         'Cancelled',       NULL,             NULL,              NULL,                       'maya.lin@apexprecision.io',   'USD', 'seed', 'seed');

-- ----------------------------------------------------------------------------
-- 7. erp.scm_po_items (62 line items matching PO header totals & statuses)
-- ----------------------------------------------------------------------------
INSERT INTO erp.scm_po_items (
    po_number, idx, item_code, item_name, description, qty, received_qty, uom,
    schedule_date, actual_delivery_date, material_request, project, synced_at, rate, created_by, updated_by
) VALUES
    -- Recent POs (PO-26-1001 .. PO-26-1022)
    ('PO-26-1001', 1, 'PRT-AL-512', 'Anodized 6061-T6 Mounting Plate',     '300x200x15mm 6061-T6 aluminum clear anodized',    20,  0, 'EA', '2026-12-24', NULL,         'PR-26-003', 'PRJ-2026-01 - Apex Linear Actuator Cell',   '2026-12-10 06:20:00+00', 112.00, 'seed', 'seed'),
    ('PO-26-1002', 1, 'PRT-LM-101', 'Linear Guide Rail 600mm',             '600x20x18mm hardened steel rail, 2 blocks',        6,  0, 'EA', '2026-12-19', NULL,         'PR-26-001', 'PRJ-2026-02 - Helios Wafer Handler',        '2026-12-10 06:20:00+00', 185.00, 'seed', 'seed'),
    ('PO-26-1003', 1, 'PRT-VC-702', 'CF100 Stainless Vacuum Flange',       '316L SS CF100 rotatable vacuum flange OD 152mm',     4,  0, 'EA', '2026-12-16', NULL,         'PR-26-002', 'PRJ-2026-06 - Atlas Vacuum Chamber Skid',   '2026-12-10 06:20:00+00', 145.00, 'seed', 'seed'),
    ('PO-26-1004', 1, 'PRT-SV-305', 'Brushless Servo Motor 750W',          '750W AC servo 220V 80mm flange, 23-bit encoder',     4,  0, 'EA', '2026-12-15', NULL,         'PR-26-001', 'PRJ-2026-02 - Helios Wafer Handler',        '2026-12-10 06:20:00+00', 420.00, 'seed', 'seed'),
    ('PO-26-1005', 1, 'PRT-SP-701', 'High-Speed Cartridge Spindle 18kRPM', '4.5kW water-cooled HSK-A63 spindle 80mm dia',       2,  0, 'EA', '2026-12-22', NULL,         'PR-26-004', 'PRJ-2026-03 - Titan CNC Spindle Retrofit',  '2026-12-10 06:20:00+00',1450.00, 'seed', 'seed'),
    ('PO-26-1006', 1, 'PRT-MN-719', 'Chiller Coolant Manifold 6-Port',     'Anodized 6-port brass/alu water manifold G3/8',      4,  0, 'EA', '2026-12-18', NULL,         'PR-26-019', 'PRJ-2026-08 - Pulse Laser Welding Station', '2026-12-10 06:20:00+00', 165.00, 'seed', 'seed'),
    ('PO-26-1007', 1, 'PRT-BS-703', 'Precision Ground Ball Screw 1605',    'C5 ground ball screw 16mm dia 5mm lead 500mm',       8,  0, 'EA', '2026-12-13', NULL,         'PR-26-010', 'PRJ-2026-01 - Apex Linear Actuator Cell',   '2026-12-10 06:20:00+00', 260.00, 'seed', 'seed'),
    ('PO-26-1007', 2, 'PRT-CP-704', 'Zero-Backlash Jaw Coupling 14mm',     'Aluminum spider coupling 14mm bore x 40mm OD',      16,  0, 'EA', '2026-12-13', NULL,         'PR-26-010', 'PRJ-2026-01 - Apex Linear Actuator Cell',   '2026-12-10 06:20:00+00',  42.00, 'seed', 'seed'),
    ('PO-26-1008', 1, 'PRT-SH-712', 'Hardened Linear Shaft 25x800mm',      'Cf53 induction hardened shaft 25mm dia x 800mm',    10,  0, 'EA', '2026-12-14', NULL,         'PR-26-011', 'PRJ-2026-02 - Helios Wafer Handler',        '2026-12-10 06:20:00+00',  68.00, 'seed', 'seed'),
    ('PO-26-1008', 2, 'PRT-CH-705', 'Cable Drag Chain 25x57mm 2m',         'Reinforced nylon energy chain 25x57mm R75 2m',       8,  0, 'EA', '2026-12-14', NULL,         'PR-26-011', 'PRJ-2026-02 - Helios Wafer Handler',        '2026-12-10 06:20:00+00',  74.00, 'seed', 'seed'),
    ('PO-26-1009', 1, 'PRT-GB-706', 'Planetary Gearbox 10:1 NEMA34',       '10:1 low-backlash planetary reducer <5 arcmin',      6,  0, 'EA', '2026-12-21', NULL,         'PR-26-015', 'PRJ-2026-05 - Orion Servo Gantry Line',     '2026-12-10 06:20:00+00', 390.00, 'seed', 'seed'),
    ('PO-26-1010', 1, 'PRT-DR-710', 'Motorized Conveyor Drive Roller 500mm','24VDC brushless drive roller 50mm dia x 500mm',   10,  0, 'EA', '2026-12-16', NULL,         'PR-26-018', 'PRJ-2026-07 - Vega Automated Conveyor',     '2026-12-10 06:20:00+00', 175.00, 'seed', 'seed'),
    ('PO-26-1011', 1, 'PRT-CH-705', 'Cable Drag Chain 25x57mm 2m',         'Reinforced nylon energy chain 25x57mm R75 2m',      10,  6, 'EA', '2026-12-15', '2026-12-01', 'PR-26-015', 'PRJ-2026-05 - Orion Servo Gantry Line',     '2026-12-10 06:20:00+00',  74.00, 'seed', 'seed'),
    ('PO-26-1011', 2, 'PRT-TR-711', 'Aluminum T-Slot Extrusion 80x80',     '80x80mm heavy-duty T-slot profile 2000mm length',   10,  6, 'EA', '2026-12-15', '2026-12-01', NULL,        'PRJ-2026-05 - Orion Servo Gantry Line',     '2026-12-10 06:20:00+00',  88.80, 'seed', 'seed'),
    ('PO-26-1012', 1, 'PRT-FL-707', 'Cast Iron Flange Pillow Block',       '4-bolt UCF208 flange bearing unit 40mm bore',        8,  4, 'EA', '2026-12-04', '2026-11-30', 'PR-26-020', 'PRJ-2026-03 - Titan CNC Spindle Retrofit',  '2026-12-10 06:20:00+00',  58.00, 'seed', 'seed'),
    ('PO-26-1012', 2, 'PRT-BR-204', 'Angular Contact Bearing 40x80x18',    'Precision 7208B angular contact bearing 40x80x18',  10,  4, 'EA', '2026-12-04', '2026-11-30', NULL,        'PRJ-2026-03 - Titan CNC Spindle Retrofit',  '2026-12-10 06:20:00+00',  78.00, 'seed', 'seed'),
    ('PO-26-1013', 1, 'PRT-SN-602', 'Laser Displacement Sensor 50-200mm',  'CMOS laser sensor 50-200mm range, 24VDC RS485',      6,  3, 'EA', '2026-12-26', '2026-11-28', 'PR-26-006', 'PRJ-2026-04 - Nova Optical Inspection Rig', '2026-12-10 06:20:00+00', 310.00, 'seed', 'seed'),
    ('PO-26-1014', 1, 'PRT-CP-704', 'Zero-Backlash Jaw Coupling 14mm',     'Aluminum spider coupling 14mm bore x 40mm OD',      10, 10, 'EA', '2026-11-18', '2026-11-16', 'PR-26-016', 'PRJ-2026-01 - Apex Linear Actuator Cell',   '2026-12-10 06:20:00+00',  42.00, 'seed', 'seed'),
    ('PO-26-1014', 2, 'PRT-FT-715', 'M8x25 Class 12.9 Socket Cap Screw',   'Alloy steel black oxide M8x25 SHCS (pack of 10)',   50, 50, 'PK', '2026-11-18', '2026-11-16', 'PR-26-016', 'PRJ-2026-01 - Apex Linear Actuator Cell',   '2026-12-10 06:20:00+00',   9.50, 'seed', 'seed'),
    ('PO-26-1015', 1, 'PRT-PS-708', 'DIN Rail PSU 480W 24VDC 20A',         'Industrial DIN PSU 120/240VAC to 24VDC 20A',       4,  4, 'EA', '2026-11-25', '2026-11-29', 'PR-26-017', 'PRJ-2026-02 - Helios Wafer Handler',        '2026-12-10 06:20:00+00', 138.00, 'seed', 'seed'),
    ('PO-26-1015', 2, 'PRT-CB-717', 'Shielded Servo Encoder Cable 5m',     'High-flex shielded twisted pair cable M23 5m',       8,  8, 'EA', '2026-11-25', '2026-11-29', 'PR-26-017', 'PRJ-2026-02 - Helios Wafer Handler',        '2026-12-10 06:20:00+00',  52.00, 'seed', 'seed'),
    ('PO-26-1016', 1, 'PRT-GS-716', 'Viton Vacuum Seal Gasket CF100',      'Fluoroelastomer gasket ID 101.6mm OD 122mm',      12, 12, 'EA', '2026-12-03', '2026-12-02', 'PR-26-021', 'PRJ-2026-06 - Atlas Vacuum Chamber Skid',   '2026-12-10 06:20:00+00',  29.00, 'seed', 'seed'),
    ('PO-26-1017', 1, 'PRT-BR-204', 'Angular Contact Bearing 40x80x18',    'Precision 7208B angular contact bearing 40x80x18',  12,  0, 'EA', '2026-11-28', NULL,         NULL,        'PRJ-2026-03 - Titan CNC Spindle Retrofit',  '2026-12-10 06:20:00+00',  78.00, 'seed', 'seed'),
    ('PO-26-1017', 2, 'PRT-BS-703', 'Precision Ground Ball Screw 1605',    'C5 ground ball screw 16mm dia 5mm lead 500mm',       2,  0, 'EA', '2026-11-28', NULL,         NULL,        'PRJ-2026-03 - Titan CNC Spindle Retrofit',  '2026-12-10 06:20:00+00', 276.00, 'seed', 'seed'),
    ('PO-26-1018', 1, 'PRT-VL-410', 'Proportional Pneumatic Valve 24VDC',  '5/3 proportional solenoid valve G1/4 24VDC',         8,  0, 'EA', '2026-12-02', NULL,         NULL,        'PRJ-2026-06 - Atlas Vacuum Chamber Skid',   '2026-12-10 06:20:00+00', 215.00, 'seed', 'seed'),
    ('PO-26-1019', 1, 'PRT-LM-101', 'Linear Guide Rail 600mm',             '600x20x18mm hardened steel rail, 2 blocks',        8,  0, 'EA', '2026-11-20', NULL,         NULL,        'PRJ-2026-05 - Orion Servo Gantry Line',     '2026-12-10 06:20:00+00', 185.00, 'seed', 'seed'),
    ('PO-26-1020', 1, 'PRT-PS-708', 'DIN Rail PSU 480W 24VDC 20A',         'Industrial DIN PSU 120/240VAC to 24VDC 20A',       6,  0, 'EA', '2026-12-30', NULL,         'PR-26-013', 'PRJ-2026-04 - Nova Optical Inspection Rig', '2026-12-10 06:20:00+00', 138.00, 'seed', 'seed'),
    ('PO-26-1021', 1, 'PRT-FT-715', 'M8x25 Class 12.9 Socket Cap Screw',   'Alloy steel black oxide M8x25 SHCS (pack of 10)',   80,  0, 'PK', '2026-12-17', NULL,         'PR-26-012', 'PRJ-2026-03 - Titan CNC Spindle Retrofit',  '2026-12-10 06:20:00+00',   9.50, 'seed', 'seed'),
    ('PO-26-1022', 1, 'PRT-AL-512', 'Anodized 6061-T6 Mounting Plate',     '300x200x15mm 6061-T6 aluminum clear anodized',     8,  0, 'EA', '2026-10-30', NULL,         NULL,        'PRJ-2026-04 - Nova Optical Inspection Rig', '2026-12-10 06:20:00+00', 112.00, 'seed', 'seed'),

    -- Older > 90 days POs (PO-26-0951 .. PO-26-0958, PO-25-0901 .. PO-25-0910)
    ('PO-26-0951', 1, 'PRT-LM-101', 'Linear Guide Rail 600mm',             '600x20x18mm hardened steel rail, 2 blocks',       10, 10, 'EA', '2026-10-05', '2026-10-03', NULL,        'PRJ-2026-01 - Apex Linear Actuator Cell',   '2026-12-10 06:20:00+00', 185.00, 'seed', 'seed'),
    ('PO-26-0952', 1, 'PRT-SV-305', 'Brushless Servo Motor 750W',          '750W AC servo 220V 80mm flange, 23-bit encoder',     6,  0, 'EA', '2026-10-01', NULL,         NULL,        'PRJ-2026-02 - Helios Wafer Handler',        '2026-12-10 06:20:00+00', 420.00, 'seed', 'seed'),
    ('PO-26-0953', 1, 'PRT-BR-204', 'Angular Contact Bearing 40x80x18',    'Precision 7208B angular contact bearing 40x80x18',  20, 20, 'EA', '2026-09-18', '2026-09-24', NULL,        'PRJ-2026-03 - Titan CNC Spindle Retrofit',  '2026-12-10 06:20:00+00',  78.00, 'seed', 'seed'),
    ('PO-26-0954', 1, 'PRT-SN-602', 'Laser Displacement Sensor 50-200mm',  'CMOS laser sensor 50-200mm range, 24VDC RS485',      6,  6, 'EA', '2026-09-10', '2026-09-09', NULL,        'PRJ-2026-04 - Nova Optical Inspection Rig', '2026-12-10 06:20:00+00', 310.00, 'seed', 'seed'),
    ('PO-26-0955', 1, 'PRT-VL-410', 'Proportional Pneumatic Valve 24VDC',  '5/3 proportional solenoid valve G1/4 24VDC',         8,  5, 'EA', '2026-09-05', '2026-09-04', NULL,        'PRJ-2026-06 - Atlas Vacuum Chamber Skid',   '2026-12-10 06:20:00+00', 215.00, 'seed', 'seed'),
    ('PO-26-0956', 1, 'PRT-AL-512', 'Anodized 6061-T6 Mounting Plate',     '300x200x15mm 6061-T6 aluminum clear anodized',    10, 10, 'EA', '2026-08-10', '2026-08-08', NULL,        'PRJ-2026-10 - Zenith Cleanroom Pick-Place', '2026-12-10 06:20:00+00', 112.00, 'seed', 'seed'),
    ('PO-26-0957', 1, 'PRT-BS-703', 'Precision Ground Ball Screw 1605',    'C5 ground ball screw 16mm dia 5mm lead 500mm',       6,  4, 'EA', '2026-07-28', '2026-07-26', NULL,        'PRJ-2026-01 - Apex Linear Actuator Cell',   '2026-12-10 06:20:00+00', 260.00, 'seed', 'seed'),
    ('PO-26-0958', 1, 'PRT-FT-715', 'M8x25 Class 12.9 Socket Cap Screw',   'Alloy steel black oxide M8x25 SHCS (pack of 10)',   50,  0, 'PK', '2026-07-15', NULL,         NULL,        'PRJ-2026-10 - Zenith Cleanroom Pick-Place', '2026-12-10 06:20:00+00',   9.50, 'seed', 'seed'),

    -- 2025 Historical POs
    ('PO-25-0901', 1, 'PRT-LM-101', 'Linear Guide Rail 600mm',             '600x20x18mm hardened steel rail, 2 blocks',       12, 12, 'EA', '2025-07-30', '2025-07-28', NULL,        'PRJ-2025-01 - Meridian Rotary Indexer',     '2026-12-10 06:20:00+00', 185.00, 'seed', 'seed'),
    ('PO-25-0902', 1, 'PRT-BR-204', 'Angular Contact Bearing 40x80x18',    'Precision 7208B angular contact bearing 40x80x18',  16, 16, 'EA', '2025-08-15', '2025-08-21', NULL,        'PRJ-2025-01 - Meridian Rotary Indexer',     '2026-12-10 06:20:00+00',  78.00, 'seed', 'seed'),
    ('PO-25-0903', 1, 'PRT-AL-512', 'Anodized 6061-T6 Mounting Plate',     '300x200x15mm 6061-T6 aluminum clear anodized',    16, 16, 'EA', '2025-09-25', '2025-09-24', NULL,        'PRJ-2025-02 - Vanguard Pneumatic Press',    '2026-12-10 06:20:00+00', 112.00, 'seed', 'seed'),
    ('PO-25-0904', 1, 'PRT-VL-410', 'Proportional Pneumatic Valve 24VDC',  '5/3 proportional solenoid valve G1/4 24VDC',        12, 12, 'EA', '2025-10-18', '2025-10-18', NULL,        'PRJ-2025-02 - Vanguard Pneumatic Press',    '2026-12-10 06:20:00+00', 215.00, 'seed', 'seed'),
    ('PO-25-0905', 1, 'PRT-SV-305', 'Brushless Servo Motor 750W',          '750W AC servo 220V 80mm flange, 23-bit encoder',     8,  8, 'EA', '2025-11-28', '2025-12-05', NULL,        'PRJ-2025-03 - Summit Coolant Filtration',   '2026-12-10 06:20:00+00', 420.00, 'seed', 'seed'),
    ('PO-25-0906', 1, 'PRT-GB-706', 'Planetary Gearbox 10:1 NEMA34',       '10:1 low-backlash planetary reducer <5 arcmin',      6,  6, 'EA', '2025-12-20', '2025-12-18', NULL,        'PRJ-2025-03 - Summit Coolant Filtration',   '2026-12-10 06:20:00+00', 390.00, 'seed', 'seed'),
    ('PO-25-0907', 1, 'PRT-SN-602', 'Laser Displacement Sensor 50-200mm',  'CMOS laser sensor 50-200mm range, 24VDC RS485',      4,  4, 'EA', '2026-01-20', '2026-01-19', NULL,        'PRJ-2025-04 - Horizon Palletizer Frame',    '2026-12-10 06:20:00+00', 310.00, 'seed', 'seed'),
    ('PO-25-0908', 1, 'PRT-TR-711', 'Aluminum T-Slot Extrusion 80x80',     '80x80mm heavy-duty T-slot profile 2000mm length',   18,  0, 'EA', '2026-03-01', NULL,         NULL,        'PRJ-2025-04 - Horizon Palletizer Frame',    '2026-12-10 06:20:00+00',  94.00, 'seed', 'seed'),
    ('PO-25-0909', 1, 'PRT-FT-715', 'M8x25 Class 12.9 Socket Cap Screw',   'Alloy steel black oxide M8x25 SHCS (pack of 10)',   60, 60, 'PK', '2026-03-10', '2026-03-09', NULL,        'PRJ-2025-04 - Horizon Palletizer Frame',    '2026-12-10 06:20:00+00',   9.50, 'seed', 'seed'),
    ('PO-25-0910', 1, 'PRT-CH-705', 'Cable Drag Chain 25x57mm 2m',         'Reinforced nylon energy chain 25x57mm R75 2m',      10,  0, 'EA', '2026-01-10', NULL,         NULL,        'PRJ-2025-03 - Summit Coolant Filtration',   '2026-12-10 06:20:00+00',  74.00, 'seed', 'seed');

-- ----------------------------------------------------------------------------
-- 8. erp.scm_work_orders (10 WOs) & erp.scm_wo_required_items (22 lines)
-- ----------------------------------------------------------------------------
INSERT INTO erp.scm_work_orders (
    wo_name, status, production_item, bom_no, qty, wip_warehouse,
    source_warehouse, fg_warehouse, project, last_synced_at, created_by, updated_by
) VALUES
    ('WO-26-0101', 'In Process',  'ASM-ACT-200', 'BOM-ASM-ACT-200-01', 4, 'Shop Floor WIP', 'Main RM Warehouse', 'Finished Goods', 'PRJ-2026-01 - Apex Linear Actuator Cell',   '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('WO-26-0102', 'In Process',  'ASM-WAF-310', 'BOM-ASM-WAF-310-02', 2, 'Shop Floor WIP', 'Main RM Warehouse', 'Finished Goods', 'PRJ-2026-02 - Helios Wafer Handler',        '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('WO-26-0103', 'Not Started', 'ASM-SPD-150', 'BOM-ASM-SPD-150-01', 2, 'Shop Floor WIP', 'Main RM Warehouse', 'Finished Goods', 'PRJ-2026-03 - Titan CNC Spindle Retrofit',  '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('WO-26-0104', 'In Process',  'ASM-OPT-400', 'BOM-ASM-OPT-400-01', 3, 'Shop Floor WIP', 'Main RM Warehouse', 'Finished Goods', 'PRJ-2026-04 - Nova Optical Inspection Rig', '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('WO-26-0105', 'Not Started', 'ASM-GAN-500', 'BOM-ASM-GAN-500-01', 2, 'Shop Floor WIP', 'Main RM Warehouse', 'Finished Goods', 'PRJ-2026-05 - Orion Servo Gantry Line',     '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('WO-26-0106', 'In Process',  'ASM-VAC-600', 'BOM-ASM-VAC-600-03', 2, 'Shop Floor WIP', 'Main RM Warehouse', 'Finished Goods', 'PRJ-2026-06 - Atlas Vacuum Chamber Skid',   '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('WO-26-0107', 'Not Started', 'ASM-CNV-700', 'BOM-ASM-CNV-700-01', 3, 'Shop Floor WIP', 'Main RM Warehouse', 'Finished Goods', 'PRJ-2026-07 - Vega Automated Conveyor',     '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('WO-26-0108', 'Not Started', 'ASM-LSR-800', 'BOM-ASM-LSR-800-01', 2, 'Shop Floor WIP', 'Main RM Warehouse', 'Finished Goods', 'PRJ-2026-08 - Pulse Laser Welding Station', '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('WO-26-0109', 'Not Started', 'ASM-THM-900', 'BOM-ASM-THM-900-01', 2, 'Shop Floor WIP', 'Main RM Warehouse', 'Finished Goods', 'PRJ-2026-09 - Borealis Thermal Test Bench', '2026-12-10 06:20:00+00', 'seed', 'seed'),
    ('WO-26-0110', 'Completed',   'ASM-PKP-110', 'BOM-ASM-PKP-110-01', 2, 'Shop Floor WIP', 'Main RM Warehouse', 'Finished Goods', 'PRJ-2026-10 - Zenith Cleanroom Pick-Place', '2026-12-10 06:20:00+00', 'seed', 'seed');

INSERT INTO erp.scm_wo_required_items (
    wo_name, item_code, item_name, description, source_warehouse, required_qty,
    transferred_qty, consumed_qty, available_qty_at_source, available_qty_at_wip, created_by, updated_by
) VALUES
    ('WO-26-0101', 'PRT-LM-101', 'Linear Guide Rail 600mm',             '600x20x18mm hardened steel rail',       'Main RM Warehouse', 10, 4, 2, 10, 4, 'seed', 'seed'),
    ('WO-26-0101', 'PRT-BR-204', 'Angular Contact Bearing 40x80x18',    '7208B angular contact bearing',         'Main RM Warehouse', 12, 4, 0, 16, 4, 'seed', 'seed'),
    ('WO-26-0101', 'PRT-AL-512', 'Anodized 6061-T6 Mounting Plate',     '300x200x15mm 6061-T6 aluminum plate',   'Main RM Warehouse', 10, 6, 4, 14, 0, 'seed', 'seed'),
    ('WO-26-0102', 'PRT-LM-101', 'Linear Guide Rail 600mm',             '600x20x18mm hardened steel rail',       'Main RM Warehouse', 12, 4, 0, 10, 4, 'seed', 'seed'),
    ('WO-26-0102', 'PRT-SV-305', 'Brushless Servo Motor 750W',          '750W AC servo 220V 80mm flange',        'Main RM Warehouse',  6, 2, 0,  5, 2, 'seed', 'seed'),
    ('WO-26-0102', 'PRT-SN-602', 'Laser Displacement Sensor 50-200mm',  'CMOS laser sensor 50-200mm range',      'Main RM Warehouse',  6, 2, 0,  6, 0, 'seed', 'seed'),
    ('WO-26-0103', 'PRT-BR-204', 'Angular Contact Bearing 40x80x18',    '7208B angular contact bearing',         'Main RM Warehouse', 10, 0, 0, 16, 4, 'seed', 'seed'),
    ('WO-26-0103', 'PRT-SP-701', 'High-Speed Cartridge Spindle 18kRPM', '4.5kW water-cooled HSK-A63 spindle',    'Main RM Warehouse',  4, 0, 0,  2, 0, 'seed', 'seed'),
    ('WO-26-0104', 'PRT-VL-410', 'Proportional Pneumatic Valve 24VDC',  '5/3 proportional solenoid valve',       'Main RM Warehouse',  6, 2, 0,  9, 3, 'seed', 'seed'),
    ('WO-26-0104', 'PRT-AL-512', 'Anodized 6061-T6 Mounting Plate',     '300x200x15mm 6061-T6 aluminum plate',   'Main RM Warehouse',  8, 2, 0, 14, 0, 'seed', 'seed'),
    ('WO-26-0105', 'PRT-LM-101', 'Linear Guide Rail 600mm',             '600x20x18mm hardened steel rail',       'Main RM Warehouse',  8, 0, 0, 10, 4, 'seed', 'seed'),
    ('WO-26-0105', 'PRT-SV-305', 'Brushless Servo Motor 750W',          '750W AC servo 220V 80mm flange',        'Main RM Warehouse',  8, 0, 0,  5, 2, 'seed', 'seed'),
    ('WO-26-0105', 'PRT-GB-706', 'Planetary Gearbox 10:1 NEMA34',       '10:1 planetary reducer',                'Main RM Warehouse',  6, 0, 0,  1, 0, 'seed', 'seed'),
    ('WO-26-0106', 'PRT-BR-204', 'Angular Contact Bearing 40x80x18',    '7208B angular contact bearing',         'Main RM Warehouse', 12, 4, 0, 16, 4, 'seed', 'seed'),
    ('WO-26-0106', 'PRT-VL-410', 'Proportional Pneumatic Valve 24VDC',  '5/3 proportional solenoid valve',       'Main RM Warehouse',  8, 3, 0,  9, 3, 'seed', 'seed'),
    ('WO-26-0106', 'PRT-VC-702', 'CF100 Stainless Vacuum Flange',       '316L SS CF100 vacuum flange',           'Main RM Warehouse',  6, 2, 0,  2, 0, 'seed', 'seed'),
    ('WO-26-0107', 'PRT-VL-410', 'Proportional Pneumatic Valve 24VDC',  '5/3 proportional solenoid valve',       'Main RM Warehouse',  6, 0, 0,  9, 3, 'seed', 'seed'),
    ('WO-26-0107', 'PRT-DR-710', 'Motorized Conveyor Drive Roller 500mm','24VDC brushless drive roller',         'Main RM Warehouse', 12, 0, 0,  4, 0, 'seed', 'seed'),
    ('WO-26-0108', 'PRT-SV-305', 'Brushless Servo Motor 750W',          '750W AC servo 220V 80mm flange',        'Main RM Warehouse',  4, 0, 0,  5, 2, 'seed', 'seed'),
    ('WO-26-0108', 'PRT-MN-719', 'Chiller Coolant Manifold 6-Port',     'Anodized 6-port water manifold',        'Main RM Warehouse',  4, 2, 0,  0, 2, 'seed', 'seed'),
    ('WO-26-0109', 'PRT-AL-512', 'Anodized 6061-T6 Mounting Plate',     '300x200x15mm 6061-T6 aluminum plate',   'Main RM Warehouse',  6, 0, 0, 14, 0, 'seed', 'seed'),
    ('WO-26-0110', 'PRT-SH-712', 'Hardened Linear Shaft 25x800mm',      'Cf53 hardened shaft 25x800mm',          'Main RM Warehouse',  6, 6, 6,  6, 0, 'seed', 'seed');

-- ----------------------------------------------------------------------------
-- 9. scm.project_priorities (deterministic allocation order)
-- ----------------------------------------------------------------------------
INSERT INTO scm.project_priorities (
    project, mode, position, reason, set_by, set_by_name, set_at, created_by, updated_by
) VALUES
    ('PRJ-2026-02 - Helios Wafer Handler',        'manual', 1, 'Customer shipment milestone Dec 18',     '11111111-1111-4111-8111-111111111104', 'Rachel Kim', '2026-12-01 09:00:00+00', 'seed', 'seed'),
    ('PRJ-2026-06 - Atlas Vacuum Chamber Skid',   'manual', 2, 'Cleanroom bay slot booked Dec 14',       '11111111-1111-4111-8111-111111111104', 'Rachel Kim', '2026-12-01 09:05:00+00', 'seed', 'seed'),
    ('PRJ-2026-01 - Apex Linear Actuator Cell',   'manual', 3, 'FAT scheduled Dec 22',                   '11111111-1111-4111-8111-111111111104', 'Rachel Kim', '2026-12-01 09:10:00+00', 'seed', 'seed'),
    ('PRJ-2026-03 - Titan CNC Spindle Retrofit',  'manual', 4, 'Line downtime retrofit window',          '11111111-1111-4111-8111-111111111104', 'Rachel Kim', '2026-12-01 09:15:00+00', 'seed', 'seed'),
    ('PRJ-2026-05 - Orion Servo Gantry Line',     'manual', 5, 'Phase 2 integration build',              '11111111-1111-4111-8111-111111111104', 'Rachel Kim', '2026-12-01 09:20:00+00', 'seed', 'seed'),
    ('PRJ-2026-04 - Nova Optical Inspection Rig', 'manual', 6, 'Prototype calibration run',              '11111111-1111-4111-8111-111111111104', 'Rachel Kim', '2026-12-01 09:25:00+00', 'seed', 'seed');

-- ----------------------------------------------------------------------------
-- 10. scm.work_item_runs (3 check runs; latest at 2026-12-10 06:30:00+00)
-- ----------------------------------------------------------------------------
INSERT INTO scm.work_item_runs (
    trigger, state, started_at, finished_at, opened, updated, resolved, error, created_by, updated_by
) VALUES
    ('erp_sync', 'completed', '2026-12-08 06:30:00+00', '2026-12-08 06:30:14+00', 4, 15, 2, NULL, 'seed', 'seed'),
    ('erp_sync', 'completed', '2026-12-09 06:30:00+00', '2026-12-09 06:30:11+00', 3, 18, 1, NULL, 'seed', 'seed'),
    ('erp_sync', 'completed', '2026-12-10 06:30:00+00', '2026-12-10 06:30:12+00', 2, 21, 1, NULL, 'seed', 'seed');

-- ----------------------------------------------------------------------------
-- 11. scm.work_items (28 Kanban items: 25 recent <90d across 4 stages + 3 >90d)
-- ----------------------------------------------------------------------------
INSERT INTO scm.work_items (
    check_kind, source_key, severity, status, owner_email, project, title, why, rule,
    source_doctype, source_ref, po_number, pr_number, need_by, value, opened_on,
    facts, first_seen_at, last_seen_at, resolved_at, times_seen, stage,
    stage_changed_by, stage_changed_at, fingerprint, created_by, updated_by
) VALUES
    -- STAGE: todo (12 recent <90d items)
    ('late_po_line', 'PO-26-1017:1', 'critical', 'open', 'david.chen@apexprecision.io',
     'PRJ-2026-03 - Titan CNC Spindle Retrofit',
     'Overdue bearing delivery on PO-26-1017',
     '12 days past agreed delivery date (2026-11-28) for 12x Angular Contact Bearing 40x80x18.',
     'po_expected_delivery_past_due', 'Purchase Order', 'PO-26-1017', 'PO-26-1017', NULL,
     '2026-11-28', 936.00, '2026-11-29',
     '{"project_code":"PRJ-2026-03","part_name":"Angular Contact Bearing 40x80x18","part_id":"PRT-BR-204","required_qty":12,"uom":"EA","po_date":"2026-10-10","supplier":"Nordic Precision Bearings","days_late":12,"material":"52100 Bearing Steel","dimensions":"40mm ID x 80mm OD x 18mm W"}'::jsonb,
     '2026-11-29 06:30:00+00', '2026-12-10 06:30:00+00', NULL, 12, 'todo', NULL, NULL, 'fp-1017-1', 'seed', 'seed'),

    ('late_po_line', 'PO-26-1018:1', 'critical', 'open', 'maya.lin@apexprecision.io',
     'PRJ-2026-06 - Atlas Vacuum Chamber Skid',
     'Overdue proportional valves on PO-26-1018',
     '8 days past agreed delivery date (2026-12-02); vendor reported QC hold on 8 units.',
     'po_expected_delivery_past_due', 'Purchase Order', 'PO-26-1018', 'PO-26-1018', NULL,
     '2026-12-02', 1720.00, '2026-12-03',
     '{"project_code":"PRJ-2026-06","part_name":"Proportional Pneumatic Valve 24VDC","part_id":"PRT-VL-410","required_qty":8,"uom":"EA","po_date":"2026-10-18","supplier":"Vortex Fluid Controls","days_late":8,"material":"Anodized Aluminum / Brass","dimensions":"82x45x96mm G1/4"}'::jsonb,
     '2026-12-03 06:30:00+00', '2026-12-10 06:30:00+00', NULL, 8, 'todo', NULL, NULL, 'fp-1018-1', 'seed', 'seed'),

    ('late_po_line', 'PO-26-1019:1', 'critical', 'open', 'priya.nair@apexprecision.io',
     'PRJ-2026-05 - Orion Servo Gantry Line',
     'Linear guide rails 20 days late on PO-26-1019',
     '20 days past due date (2026-11-20) with no vendor update since Nov 22.',
     'po_expected_delivery_past_due', 'Purchase Order', 'PO-26-1019', 'PO-26-1019', NULL,
     '2026-11-20', 1480.00, '2026-11-21',
     '{"project_code":"PRJ-2026-05","part_name":"Linear Guide Rail 600mm","part_id":"PRT-LM-101","required_qty":8,"uom":"EA","po_date":"2026-09-25","supplier":"Alpine Linear Systems","days_late":20,"material":"Hardened Alloy Steel","dimensions":"600x20x18mm"}'::jsonb,
     '2026-11-21 06:30:00+00', '2026-12-10 06:30:00+00', NULL, 19, 'todo', NULL, NULL, 'fp-1019-1', 'seed', 'seed'),

    ('late_po_line', 'PO-26-1012:1', 'high', 'open', 'david.chen@apexprecision.io',
     'PRJ-2026-03 - Titan CNC Spindle Retrofit',
     'Partial balance overdue on PO-26-1012',
     '4 of 8 pillow blocks and 4 of 10 bearings received; remainder past due Dec 4.',
     'po_partial_past_due', 'Purchase Order', 'PO-26-1012', 'PO-26-1012', 'PR-26-020',
     '2026-12-04', 700.00, '2026-12-05',
     '{"project_code":"PRJ-2026-03","part_name":"Cast Iron Flange Pillow Block","part_id":"PRT-FL-707","required_qty":8,"uom":"EA","po_date":"2026-10-20","supplier":"Nordic Precision Bearings","days_late":6,"material":"Ductile Cast Iron","dimensions":"130x130x51mm 40mm bore"}'::jsonb,
     '2026-12-05 06:30:00+00', '2026-12-10 06:30:00+00', NULL, 6, 'todo', NULL, NULL, 'fp-1012-1', 'seed', 'seed'),

    ('due_soon_po', 'PO-26-1003:1', 'high', 'open', 'david.chen@apexprecision.io',
     'PRJ-2026-06 - Atlas Vacuum Chamber Skid',
     'Send newly created PO-26-1003 due Dec 16',
     'PO created Dec 2 for 4x CF100 vacuum flanges, due in 6 days and not yet sent to vendor.',
     'po_due_within_7d_unsent', 'Purchase Order', 'PO-26-1003', 'PO-26-1003', 'PR-26-002',
     '2026-12-16', 580.00, '2026-12-08',
     '{"project_code":"PRJ-2026-06","part_name":"CF100 Stainless Vacuum Flange","part_id":"PRT-VC-702","required_qty":4,"uom":"EA","po_date":"2026-12-02","supplier":"Pacific Alloy Foundry","material":"316L Stainless Steel","dimensions":"152mm OD x 100mm ID x 20mm T"}'::jsonb,
     '2026-12-08 06:30:00+00', '2026-12-10 06:30:00+00', NULL, 3, 'todo', NULL, NULL, 'fp-1003-1', 'seed', 'seed'),

    ('due_soon_po', 'PO-26-1010:1', 'high', 'open', 'priya.nair@apexprecision.io',
     'PRJ-2026-07 - Vega Automated Conveyor',
     'Vendor ETA slipped past Dec 16 on PO-26-1010',
     'Vendor revised ETA to 2026-12-24 (+8 days past ERP due date 2026-12-16).',
     'po_vendor_eta_slip', 'Purchase Order', 'PO-26-1010', 'PO-26-1010', 'PR-26-018',
     '2026-12-16', 1750.00, '2026-12-09',
     '{"project_code":"PRJ-2026-07","part_name":"Motorized Conveyor Drive Roller 500mm","part_id":"PRT-DR-710","required_qty":10,"uom":"EA","po_date":"2026-11-12","supplier":"Kestrel Motion Dynamics","material":"Galvanized Steel Tube","dimensions":"50mm dia x 500mm L"}'::jsonb,
     '2026-12-09 06:30:00+00', '2026-12-10 06:30:00+00', NULL, 2, 'todo', NULL, NULL, 'fp-1010-1', 'seed', 'seed'),

    ('due_soon_po', 'PO-26-1021:1', 'medium', 'open', 'david.chen@apexprecision.io',
     'PRJ-2026-03 - Titan CNC Spindle Retrofit',
     'Stale unconfirmed PO-26-1021 due Dec 17',
     'Created Nov 10 with no supplier confirmation; due in 7 days.',
     'po_stale_no_ack', 'Purchase Order', 'PO-26-1021', 'PO-26-1021', 'PR-26-012',
     '2026-12-17', 760.00, '2026-12-08',
     '{"project_code":"PRJ-2026-03","part_name":"M8x25 Class 12.9 Socket Cap Screw","part_id":"PRT-FT-715","required_qty":80,"uom":"PK","po_date":"2026-11-10","supplier":"Ironwood Fasteners & Hardware","material":"Class 12.9 Alloy Steel","dimensions":"M8 x 25mm"}'::jsonb,
     '2026-12-08 06:30:00+00', '2026-12-10 06:30:00+00', NULL, 3, 'todo', NULL, NULL, 'fp-1021-1', 'seed', 'seed'),

    ('no_po', 'PR-26-001:3', 'critical', 'open', 'maya.lin@apexprecision.io',
     'PRJ-2026-02 - Helios Wafer Handler',
     'Unordered laser sensors on PR-26-001 (need Dec 12)',
     '6x Laser Displacement Sensor 50-200mm required by Dec 12 have no PO placed.',
     'pr_line_without_po', 'Purchase Requisition', 'PR-26-001', NULL, 'PR-26-001',
     '2026-12-12', 1860.00, '2026-12-04',
     '{"project_code":"PRJ-2026-02","part_name":"Laser Displacement Sensor 50-200mm","part_id":"PRT-SN-602","required_qty":6,"uom":"EA","po_date":null,"material":"Die-Cast Aluminum Housing","dimensions":"50x22x58mm IP67"}'::jsonb,
     '2026-12-04 06:30:00+00', '2026-12-10 06:30:00+00', NULL, 7, 'todo', NULL, NULL, 'fp-pr001-3', 'seed', 'seed'),

    ('no_po', 'PR-26-002:1', 'high', 'open', 'david.chen@apexprecision.io',
     'PRJ-2026-06 - Atlas Vacuum Chamber Skid',
     'Unordered angular bearings on PR-26-002',
     '12x Angular Contact Bearing 40x80x18 needed Dec 11; no PO issued yet.',
     'pr_line_without_po', 'Purchase Requisition', 'PR-26-002', NULL, 'PR-26-002',
     '2026-12-11', 936.00, '2026-12-03',
     '{"project_code":"PRJ-2026-06","part_name":"Angular Contact Bearing 40x80x18","part_id":"PRT-BR-204","required_qty":12,"uom":"EA","po_date":null,"material":"52100 Bearing Steel","dimensions":"40x80x18mm"}'::jsonb,
     '2026-12-03 06:30:00+00', '2026-12-10 06:30:00+00', NULL, 8, 'todo', NULL, NULL, 'fp-pr002-1', 'seed', 'seed'),

    ('no_po', 'PR-26-003:1', 'medium', 'open', 'maya.lin@apexprecision.io',
     'PRJ-2026-01 - Apex Linear Actuator Cell',
     'Place PO for shared linear rails on PR-26-003',
     '10x Linear Guide Rail 600mm requested; shared warehouse pool leaves 2 units short.',
     'pr_line_without_po', 'Purchase Requisition', 'PR-26-003', NULL, 'PR-26-003',
     '2026-12-18', 1850.00, '2026-12-05',
     '{"project_code":"PRJ-2026-01","part_name":"Linear Guide Rail 600mm","part_id":"PRT-LM-101","required_qty":10,"uom":"EA","po_date":null,"material":"Hardened Alloy Steel","dimensions":"600x20x18mm"}'::jsonb,
     '2026-12-05 06:30:00+00', '2026-12-10 06:30:00+00', NULL, 6, 'todo', NULL, NULL, 'fp-pr003-1', 'seed', 'seed'),

    ('no_po', 'PR-26-005:2', 'medium', 'open', 'priya.nair@apexprecision.io',
     'PRJ-2026-05 - Orion Servo Gantry Line',
     'Unordered 750W servo motors on PR-26-005',
     '8x Brushless Servo Motor 750W needed Dec 26; 3 units short after stock allocation.',
     'pr_line_without_po', 'Purchase Requisition', 'PR-26-005', NULL, 'PR-26-005',
     '2026-12-26', 3360.00, '2026-12-07',
     '{"project_code":"PRJ-2026-05","part_name":"Brushless Servo Motor 750W","part_id":"PRT-SV-305","required_qty":8,"uom":"EA","po_date":null,"material":"Aluminum Frame / Copper Winding","dimensions":"80x80x145mm 19mm shaft"}'::jsonb,
     '2026-12-07 06:30:00+00', '2026-12-10 06:30:00+00', NULL, 4, 'todo', NULL, NULL, 'fp-pr005-2', 'seed', 'seed'),

    ('draft_pending', 'PO-26-1001:1', 'low', 'open', 'maya.lin@apexprecision.io',
     'PRJ-2026-01 - Apex Linear Actuator Cell',
     'Approve draft PO-26-1001 for mounting plates',
     'Draft PO created Dec 7 for 20x Anodized 6061-T6 Mounting Plate awaiting buyer approval.',
     'po_draft_pending_approval', 'Purchase Order', 'PO-26-1001', 'PO-26-1001', 'PR-26-003',
     '2026-12-24', 2240.00, '2026-12-08',
     '{"project_code":"PRJ-2026-01","part_name":"Anodized 6061-T6 Mounting Plate","part_id":"PRT-AL-512","required_qty":20,"uom":"EA","po_date":"2026-12-07","supplier":"Pacific Alloy Foundry","material":"6061-T6 Aluminum","dimensions":"300x200x15mm"}'::jsonb,
     '2026-12-08 06:30:00+00', '2026-12-10 06:30:00+00', NULL, 3, 'todo', NULL, NULL, 'fp-1001-1', 'seed', 'seed'),

    -- STAGE: in_progress (5 recent <90d items; preserved when synced!)
    ('due_soon_po', 'PO-26-1002:1', 'high', 'open', 'maya.lin@apexprecision.io',
     'PRJ-2026-02 - Helios Wafer Handler',
     'Release PO-26-1002 for linear guide rails',
     'Buyer reviewing freight terms before sending PO-26-1002 to Alpine Linear Systems.',
     'po_created_not_sent', 'Purchase Order', 'PO-26-1002', 'PO-26-1002', 'PR-26-001',
     '2026-12-19', 1110.00, '2026-12-06',
     '{"project_code":"PRJ-2026-02","part_name":"Linear Guide Rail 600mm","part_id":"PRT-LM-101","required_qty":6,"uom":"EA","po_date":"2026-12-05","supplier":"Alpine Linear Systems","material":"Hardened Alloy Steel","dimensions":"600x20x18mm"}'::jsonb,
     '2026-12-06 06:30:00+00', '2026-12-10 06:30:00+00', NULL, 5, 'in_progress', 'maya.lin@apexprecision.io', '2026-12-08 10:00:00+00', 'fp-1002-1', 'seed', 'seed'),

    ('no_po', 'PR-26-004:2', 'high', 'open', 'david.chen@apexprecision.io',
     'PRJ-2026-03 - Titan CNC Spindle Retrofit',
     'Quote check for remaining 2x cartridge spindles',
     'Comparing Cascade Mechatronics lead time vs secondary spindle vendor for PR-26-004.',
     'pr_line_without_po', 'Purchase Requisition', 'PR-26-004', NULL, 'PR-26-004',
     '2026-12-22', 2900.00, '2026-12-01',
     '{"project_code":"PRJ-2026-03","part_name":"High-Speed Cartridge Spindle 18kRPM","part_id":"PRT-SP-701","required_qty":4,"uom":"EA","po_date":null,"material":"440C Stainless / Alloy Steel","dimensions":"80mm dia x 260mm L"}'::jsonb,
     '2026-12-01 06:30:00+00', '2026-12-10 06:30:00+00', NULL, 10, 'in_progress', 'david.chen@apexprecision.io', '2026-12-07 15:30:00+00', 'fp-pr004-2', 'seed', 'seed'),

    ('draft_pending', 'PO-26-1020:1', 'medium', 'open', 'priya.nair@apexprecision.io',
     'PRJ-2026-04 - Nova Optical Inspection Rig',
     'Verify PSU voltage spec on draft PO-26-1020',
     'Confirming 120/240VAC auto-ranging spec with Controls Engineer before releasing PO.',
     'po_draft_pending_approval', 'Purchase Order', 'PO-26-1020', 'PO-26-1020', 'PR-26-013',
     '2026-12-30', 828.00, '2026-12-09',
     '{"project_code":"PRJ-2026-04","part_name":"DIN Rail PSU 480W 24VDC 20A","part_id":"PRT-PS-708","required_qty":6,"uom":"EA","po_date":"2026-12-08","supplier":"Stratos Sensor Technologies","material":"Anodized Aluminum Chassis","dimensions":"125x86x129mm"}'::jsonb,
     '2026-12-09 06:30:00+00', '2026-12-10 06:30:00+00', NULL, 2, 'in_progress', 'priya.nair@apexprecision.io', '2026-12-09 14:15:00+00', 'fp-1020-1', 'seed', 'seed'),

    ('no_po', 'PR-26-006:2', 'medium', 'open', 'priya.nair@apexprecision.io',
     'PRJ-2026-04 - Nova Optical Inspection Rig',
     'Consolidate mounting plate order for PR-26-006',
     '4 plates covered by RM stock; bundling remaining 4 plates onto next Pacific Alloy batch.',
     'pr_line_without_po', 'Purchase Requisition', 'PR-26-006', NULL, 'PR-26-006',
     '2026-12-20', 896.00, '2026-12-04',
     '{"project_code":"PRJ-2026-04","part_name":"Anodized 6061-T6 Mounting Plate","part_id":"PRT-AL-512","required_qty":8,"uom":"EA","po_date":null,"material":"6061-T6 Aluminum","dimensions":"300x200x15mm"}'::jsonb,
     '2026-12-04 06:30:00+00', '2026-12-10 06:30:00+00', NULL, 7, 'in_progress', 'priya.nair@apexprecision.io', '2026-12-08 11:45:00+00', 'fp-pr006-2', 'seed', 'seed'),

    ('no_po', 'PR-26-014:1', 'low', 'open', 'maya.lin@apexprecision.io',
     'PRJ-2026-06 - Atlas Vacuum Chamber Skid',
     'Source Viton gaskets & safety relays on PR-26-014',
     'Preparing combined RFQ for Vortex Fluid Controls.',
     'pr_line_without_po', 'Purchase Requisition', 'PR-26-014', NULL, 'PR-26-014',
     '2026-12-19', 1232.00, '2026-12-06',
     '{"project_code":"PRJ-2026-06","part_name":"Viton Vacuum Seal Gasket CF100","part_id":"PRT-GS-716","required_qty":16,"uom":"EA","po_date":null,"material":"FKM Fluoroelastomer","dimensions":"101.6mm ID x 122mm OD x 2.0mm T"}'::jsonb,
     '2026-12-06 06:30:00+00', '2026-12-10 06:30:00+00', NULL, 5, 'in_progress', 'maya.lin@apexprecision.io', '2026-12-09 09:20:00+00', 'fp-pr014-1', 'seed', 'seed'),

    -- STAGE: waiting_for_supplier (4 recent <90d items)
    ('due_soon_po', 'PO-26-1004:1', 'high', 'open', 'maya.lin@apexprecision.io',
     'PRJ-2026-02 - Helios Wafer Handler',
     'Awaiting ack on PO-26-1004 servo motors',
     'Follow-up sent Dec 6 to Kestrel Motion Dynamics; due date Dec 15.',
     'po_sent_no_ack', 'Purchase Order', 'PO-26-1004', 'PO-26-1004', 'PR-26-001',
     '2026-12-15', 1680.00, '2026-12-05',
     '{"project_code":"PRJ-2026-02","part_name":"Brushless Servo Motor 750W","part_id":"PRT-SV-305","required_qty":4,"uom":"EA","po_date":"2026-11-28","supplier":"Kestrel Motion Dynamics","material":"Aluminum Frame","dimensions":"80x80x145mm"}'::jsonb,
     '2026-12-05 06:30:00+00', '2026-12-10 06:30:00+00', NULL, 6, 'waiting_for_supplier', 'maya.lin@apexprecision.io', '2026-12-06 09:05:00+00', 'fp-1004-1', 'seed', 'seed'),

    ('due_soon_po', 'PO-26-1006:1', 'medium', 'open', 'priya.nair@apexprecision.io',
     'PRJ-2026-08 - Pulse Laser Welding Station',
     'Chasing Vortex Fluid on stale PO-26-1006',
     'Follow-up sent Nov 20; waiting on updated dispatch schedule for coolant manifolds.',
     'po_stale_no_ack', 'Purchase Order', 'PO-26-1006', 'PO-26-1006', 'PR-26-019',
     '2026-12-18', 660.00, '2026-11-25',
     '{"project_code":"PRJ-2026-08","part_name":"Chiller Coolant Manifold 6-Port","part_id":"PRT-MN-719","required_qty":4,"uom":"EA","po_date":"2026-11-14","supplier":"Vortex Fluid Controls","material":"Anodized Aluminum / Brass","dimensions":"180x55x40mm"}'::jsonb,
     '2026-11-25 06:30:00+00', '2026-12-10 06:30:00+00', NULL, 16, 'waiting_for_supplier', 'priya.nair@apexprecision.io', '2026-11-28 11:00:00+00', 'fp-1006-1', 'seed', 'seed'),

    ('due_soon_po', 'PO-26-1005:1', 'medium', 'open', 'david.chen@apexprecision.io',
     'PRJ-2026-03 - Titan CNC Spindle Retrofit',
     'Awaiting build slot confirmation on PO-26-1005',
     'Cascade Mechatronics reviewing spindle test bench schedule for Dec 22 delivery.',
     'po_sent_no_ack', 'Purchase Order', 'PO-26-1005', 'PO-26-1005', 'PR-26-004',
     '2026-12-22', 2900.00, '2026-12-03',
     '{"project_code":"PRJ-2026-03","part_name":"High-Speed Cartridge Spindle 18kRPM","part_id":"PRT-SP-701","required_qty":2,"uom":"EA","po_date":"2026-11-25","supplier":"Cascade Mechatronics Corp","material":"440C Stainless Steel","dimensions":"80mm dia x 260mm L"}'::jsonb,
     '2026-12-03 06:30:00+00', '2026-12-10 06:30:00+00', NULL, 8, 'waiting_for_supplier', 'david.chen@apexprecision.io', '2026-12-05 14:35:00+00', 'fp-1005-1', 'seed', 'seed'),

    ('due_soon_po', 'PO-26-1013:1', 'low', 'open', 'priya.nair@apexprecision.io',
     'PRJ-2026-04 - Nova Optical Inspection Rig',
     'Tracking batch 2 sensors on PO-26-1013',
     '3 of 6 delivered; waiting on supplier tracking number for remaining 3 sensors.',
     'po_partial_followup', 'Purchase Order', 'PO-26-1013', 'PO-26-1013', 'PR-26-006',
     '2026-12-26', 930.00, '2026-12-01',
     '{"project_code":"PRJ-2026-04","part_name":"Laser Displacement Sensor 50-200mm","part_id":"PRT-SN-602","required_qty":6,"uom":"EA","po_date":"2026-11-05","supplier":"Stratos Sensor Technologies","material":"Die-Cast Aluminum","dimensions":"50x22x58mm"}'::jsonb,
     '2026-12-01 06:30:00+00', '2026-12-10 06:30:00+00', NULL, 10, 'waiting_for_supplier', 'priya.nair@apexprecision.io', '2026-12-03 10:30:00+00', 'fp-1013-1', 'seed', 'seed'),

    -- STAGE: done (4 recent <90d items)
    ('due_soon_po', 'PO-26-1007:1', 'medium', 'open', 'maya.lin@apexprecision.io',
     'PRJ-2026-01 - Apex Linear Actuator Cell',
     'Shipment confirmed in transit on PO-26-1007',
     'FedEx Freight tracking FDX-884120931 confirmed; ETA Dec 12 (1 day early).',
     'po_due_within_7d', 'Purchase Order', 'PO-26-1007', 'PO-26-1007', 'PR-26-010',
     '2026-12-13', 2752.00, '2026-12-04',
     '{"project_code":"PRJ-2026-01","part_name":"Precision Ground Ball Screw 1605","part_id":"PRT-BS-703","required_qty":8,"uom":"EA","po_date":"2026-11-20","supplier":"Alpine Linear Systems","material":"Alloy Bearing Steel","dimensions":"16mm dia x 500mm L"}'::jsonb,
     '2026-12-04 06:30:00+00', '2026-12-10 06:30:00+00', NULL, 7, 'done', 'maya.lin@apexprecision.io', '2026-12-08 15:30:00+00', 'fp-1007-1', 'seed', 'seed'),

    ('due_soon_po', 'PO-26-1008:1', 'medium', 'open', 'maya.lin@apexprecision.io',
     'PRJ-2026-02 - Helios Wafer Handler',
     'Customs cleared for shafts on PO-26-1008',
     'DHL Express DHL-449021875 cleared customs; scheduled Dec 14.',
     'po_due_within_7d', 'Purchase Order', 'PO-26-1008', 'PO-26-1008', 'PR-26-011',
     '2026-12-14', 1272.00, '2026-12-04',
     '{"project_code":"PRJ-2026-02","part_name":"Hardened Linear Shaft 25x800mm","part_id":"PRT-SH-712","required_qty":10,"uom":"EA","po_date":"2026-11-18","supplier":"Cascade Mechatronics Corp","material":"Cf53 Hardened Steel","dimensions":"25mm dia x 800mm L"}'::jsonb,
     '2026-12-04 06:30:00+00', '2026-12-10 06:30:00+00', NULL, 7, 'done', 'maya.lin@apexprecision.io', '2026-12-09 09:00:00+00', 'fp-1008-1', 'seed', 'seed'),

    ('late_po_line', 'PO-26-1015:1', 'high', 'resolved', 'maya.lin@apexprecision.io',
     'PRJ-2026-02 - Helios Wafer Handler',
     'PSUs and cables received on PO-26-1015',
     'Delivered Nov 29 in full after carrier weather delay resolved.',
     'po_expected_delivery_past_due', 'Purchase Order', 'PO-26-1015', 'PO-26-1015', 'PR-26-017',
     '2026-11-25', 968.00, '2026-11-26',
     '{"project_code":"PRJ-2026-02","part_name":"DIN Rail PSU 480W 24VDC 20A","part_id":"PRT-PS-708","required_qty":4,"uom":"EA","po_date":"2026-10-22","supplier":"Stratos Sensor Technologies","material":"Anodized Aluminum","dimensions":"125x86x129mm"}'::jsonb,
     '2026-11-26 06:30:00+00', '2026-11-29 17:00:00+00', '2026-11-29 17:00:00+00', 4, 'done', 'maya.lin@apexprecision.io', '2026-11-29 17:00:00+00', 'fp-1015-1', 'seed', 'seed'),

    ('due_soon_po', 'PO-26-1016:1', 'low', 'resolved', 'david.chen@apexprecision.io',
     'PRJ-2026-06 - Atlas Vacuum Chamber Skid',
     'Viton gaskets delivered early on PO-26-1016',
     'All 12 gaskets received Dec 2 ahead of Dec 3 schedule.',
     'po_due_within_7d', 'Purchase Order', 'PO-26-1016', 'PO-26-1016', 'PR-26-021',
     '2026-12-03', 348.00, '2026-11-27',
     '{"project_code":"PRJ-2026-06","part_name":"Viton Vacuum Seal Gasket CF100","part_id":"PRT-GS-716","required_qty":12,"uom":"EA","po_date":"2026-11-01","supplier":"Vortex Fluid Controls","material":"FKM Fluoroelastomer","dimensions":"101.6mm ID x 122mm OD"}'::jsonb,
     '2026-11-27 06:30:00+00', '2026-12-02 12:00:00+00', '2026-12-02 12:00:00+00', 5, 'done', 'david.chen@apexprecision.io', '2026-12-02 12:00:00+00', 'fp-1016-1', 'seed', 'seed'),

    -- > 90 days historical PO work items (must be excluded by To Do 90-day PO filter!)
    ('late_po_line', 'PO-26-0952:1', 'critical', 'open', 'maya.lin@apexprecision.io',
     'PRJ-2026-02 - Helios Wafer Handler',
     'Legacy PO-26-0952 servo motors (>90d order)',
     'Ordered 2026-08-14 (>90 days ago); tracked in PO Tracking & Consolidation.',
     'po_expected_delivery_past_due', 'Purchase Order', 'PO-26-0952', 'PO-26-0952', NULL,
     '2026-10-01', 2520.00, '2026-10-02',
     '{"project_code":"PRJ-2026-02","part_name":"Brushless Servo Motor 750W","part_id":"PRT-SV-305","required_qty":6,"uom":"EA","po_date":"2026-08-14","supplier":"Kestrel Motion Dynamics","days_late":70}'::jsonb,
     '2026-10-02 06:30:00+00', '2026-12-10 06:30:00+00', NULL, 69, 'todo', NULL, NULL, 'fp-0952-1', 'seed', 'seed'),

    ('late_po_line', 'PO-26-0955:1', 'high', 'open', 'david.chen@apexprecision.io',
     'PRJ-2026-06 - Atlas Vacuum Chamber Skid',
     'Legacy PO-26-0955 partial valve balance (>90d order)',
     'Ordered 2026-07-19 (>90 days ago); 3 valves backordered.',
     'po_partial_past_due', 'Purchase Order', 'PO-26-0955', 'PO-26-0955', NULL,
     '2026-09-05', 645.00, '2026-09-06',
     '{"project_code":"PRJ-2026-06","part_name":"Proportional Pneumatic Valve 24VDC","part_id":"PRT-VL-410","required_qty":8,"uom":"EA","po_date":"2026-07-19","supplier":"Vortex Fluid Controls","days_late":96}'::jsonb,
     '2026-09-06 06:30:00+00', '2026-12-10 06:30:00+00', NULL, 95, 'todo', NULL, NULL, 'fp-0955-1', 'seed', 'seed'),

    ('late_po_line', 'PO-25-0908:1', 'medium', 'open', 'david.chen@apexprecision.io',
     'PRJ-2025-04 - Horizon Palletizer Frame',
     'Warranty extrusion dispute on PO-25-0908 (>90d order)',
     'Ordered 2026-01-15 (>90 days ago); closed project warranty replacement.',
     'po_expected_delivery_past_due', 'Purchase Order', 'PO-25-0908', 'PO-25-0908', NULL,
     '2026-03-01', 1692.00, '2026-03-02',
     '{"project_code":"PRJ-2025-04","part_name":"Aluminum T-Slot Extrusion 80x80","part_id":"PRT-TR-711","required_qty":18,"uom":"EA","po_date":"2026-01-15","supplier":"Pacific Alloy Foundry","days_late":284}'::jsonb,
     '2026-03-02 06:30:00+00', '2026-12-10 06:30:00+00', NULL, 280, 'todo', NULL, NULL, 'fp-0908-1', 'seed', 'seed');

-- ----------------------------------------------------------------------------
-- 12. scm.po_plans & scm.po_plan_lines (2 saved procurement plans)
-- ----------------------------------------------------------------------------
INSERT INTO scm.po_plans (
    id, po_reference, vendor_name, vendor_email, promised_date, notes,
    created_by, created_by_name, created_at
) VALUES
    ('22222222-2222-4222-8222-222222222201', 'PLAN-26-001', 'Alpine Linear Systems',     'fulfillment@alpinelinear.com', '2026-12-23', 'Consolidated linear guide rail replenishment for PRJ-2026-01 and PRJ-2026-05', '11111111-1111-4111-8111-111111111101', 'Maya Lin',   '2026-12-08 14:00:00+00'),
    ('22222222-2222-4222-8222-222222222202', 'PLAN-26-002', 'Nordic Precision Bearings', 'sales@nordicbearings.eu',      '2026-12-27', 'Bearing shortage coverage for PRJ-2026-01 and PRJ-2026-03',                    '11111111-1111-4111-8111-111111111102', 'David Chen', '2026-12-09 10:30:00+00');

INSERT INTO scm.po_plan_lines (
    plan_id, part_number, description, required, from_stock, to_order, project, pr_number, created_by, updated_by
) VALUES
    ('22222222-2222-4222-8222-222222222201', 'PRT-LM-101', 'Linear Guide Rail 600mm',          10, 8,  2, 'PRJ-2026-01 - Apex Linear Actuator Cell',  'PR-26-003', 'seed', 'seed'),
    ('22222222-2222-4222-8222-222222222201', 'PRT-LM-101', 'Linear Guide Rail 600mm',           8, 0,  8, 'PRJ-2026-05 - Orion Servo Gantry Line',    'PR-26-005', 'seed', 'seed'),
    ('22222222-2222-4222-8222-222222222202', 'PRT-BR-204', 'Angular Contact Bearing 40x80x18', 12, 8,  4, 'PRJ-2026-01 - Apex Linear Actuator Cell',  'PR-26-003', 'seed', 'seed'),
    ('22222222-2222-4222-8222-222222222202', 'PRT-BR-204', 'Angular Contact Bearing 40x80x18', 10, 0, 10, 'PRJ-2026-03 - Titan CNC Spindle Retrofit', 'PR-26-004', 'seed', 'seed');

-- ----------------------------------------------------------------------------
-- 13. scm.po_tracker (10 tracking records)
-- ----------------------------------------------------------------------------
INSERT INTO scm.po_tracker (
    po_number, part, project, vendor_eta, vendor_status, tracking_number, courier_name,
    source_email_id, source_line_id, source_received_at, applied_by, applied_at, created_by, updated_by
) VALUES
    ('PO-26-1007', 'PRT-BS-703', 'PRJ-2026-01 - Apex Linear Actuator Cell',   '2026-12-12', 'In Transit',        'FDX-884120931', 'FedEx Freight',    101, 1001, '2026-12-08 15:10:00+00', 'maya.lin@apexprecision.io',   '2026-12-08 15:20:00+00', 'seed', 'seed'),
    ('PO-26-1007', 'PRT-CP-704', 'PRJ-2026-01 - Apex Linear Actuator Cell',   '2026-12-12', 'In Transit',        'FDX-884120931', 'FedEx Freight',    101, 1002, '2026-12-08 15:10:00+00', 'maya.lin@apexprecision.io',   '2026-12-08 15:20:00+00', 'seed', 'seed'),
    ('PO-26-1008', 'PRT-SH-712', 'PRJ-2026-02 - Helios Wafer Handler',        '2026-12-14', 'In Transit',        'DHL-449021875', 'DHL Express',      102, 1003, '2026-12-09 08:30:00+00', 'maya.lin@apexprecision.io',   '2026-12-09 08:45:00+00', 'seed', 'seed'),
    ('PO-26-1009', 'PRT-GB-706', 'PRJ-2026-05 - Orion Servo Gantry Line',     '2026-12-20', 'Confirmed',         NULL,            NULL,               103, 1004, '2026-12-08 11:00:00+00', 'david.chen@apexprecision.io', '2026-12-08 11:10:00+00', 'seed', 'seed'),
    ('PO-26-1010', 'PRT-DR-710', 'PRJ-2026-07 - Vega Automated Conveyor',     '2026-12-24', 'Delayed by Vendor', NULL,            NULL,               104, 1005, '2026-12-08 16:45:00+00', 'priya.nair@apexprecision.io', '2026-12-08 17:00:00+00', 'seed', 'seed'),
    ('PO-26-1011', 'PRT-CH-705', 'PRJ-2026-05 - Orion Servo Gantry Line',     '2026-12-14', 'Partially Shipped', 'UPS-1Z99281044','UPS Supply Chain', 105, 1006, '2026-12-08 13:45:00+00', 'david.chen@apexprecision.io', '2026-12-08 14:00:00+00', 'seed', 'seed'),
    ('PO-26-1012', 'PRT-FL-707', 'PRJ-2026-03 - Titan CNC Spindle Retrofit',  '2026-12-13', 'Backorder Shipped', 'FDX-771209341', 'FedEx Priority',   106, 1007, '2026-12-08 12:15:00+00', 'david.chen@apexprecision.io', '2026-12-08 12:30:00+00', 'seed', 'seed'),
    ('PO-26-1013', 'PRT-SN-602', 'PRJ-2026-04 - Nova Optical Inspection Rig', '2026-12-24', 'In Production',     NULL,            NULL,               107, 1008, '2026-12-03 09:45:00+00', 'priya.nair@apexprecision.io', '2026-12-03 10:00:00+00', 'seed', 'seed'),
    ('PO-26-1017', 'PRT-BR-204', 'PRJ-2026-03 - Titan CNC Spindle Retrofit',  '2026-12-16', 'Delayed',           NULL,            NULL,               108, 1009, '2026-12-06 09:05:00+00', 'david.chen@apexprecision.io', '2026-12-06 09:20:00+00', 'seed', 'seed'),
    ('PO-26-1018', 'PRT-VL-410', 'PRJ-2026-06 - Atlas Vacuum Chamber Skid',   '2026-12-14', 'QC Hold',           NULL,            NULL,               109, 1010, '2026-12-05 15:40:00+00', 'maya.lin@apexprecision.io',   '2026-12-05 16:00:00+00', 'seed', 'seed');

-- ----------------------------------------------------------------------------
-- 14. scm.followups (12 supplier follow-up log rows)
-- ----------------------------------------------------------------------------
INSERT INTO scm.followups (
    po_number, project, vendor_email, internet_message_id, conversation_id,
    subject, sent_at, answered_by_email_id, answered_at, link_method, created_by, updated_by
) VALUES
    ('PO-26-1004', 'PRJ-2026-02 - Helios Wafer Handler',        'orders@kestrelmotion.com',    '<msg-fu-1004-1@apexprecision.io>', 'conv-1004', 'PO-26-1004 Acknowledgement & Delivery Confirmation', '2026-12-06 09:00:00+00', NULL, NULL, NULL, 'seed', 'seed'),
    ('PO-26-1005', 'PRJ-2026-03 - Titan CNC Spindle Retrofit',  'supply@cascademech.com',      '<msg-fu-1005-1@apexprecision.io>', 'conv-1005', 'PO-26-1005 Cartridge Spindle Schedule Check',        '2026-12-05 14:30:00+00', NULL, NULL, NULL, 'seed', 'seed'),
    ('PO-26-1006', 'PRJ-2026-08 - Pulse Laser Welding Station', 'support@vortexfluid.com',     '<msg-fu-1006-1@apexprecision.io>', 'conv-1006', 'PO-26-1006 Coolant Manifold Dispatch Status',        '2026-11-20 11:00:00+00', NULL, NULL, NULL, 'seed', 'seed'),
    ('PO-26-1007', 'PRJ-2026-01 - Apex Linear Actuator Cell',   'fulfillment@alpinelinear.com','<msg-fu-1007-1@apexprecision.io>', 'conv-1007', 'PO-26-1007 Ball Screw & Coupling Tracking Request',   '2026-12-04 10:15:00+00', 101,  '2026-12-08 15:10:00+00', 'conversation_id', 'seed', 'seed'),
    ('PO-26-1008', 'PRJ-2026-02 - Helios Wafer Handler',        'supply@cascademech.com',      '<msg-fu-1008-1@apexprecision.io>', 'conv-1008', 'PO-26-1008 Shaft & Energy Chain Shipment Update',    '2026-12-03 16:00:00+00', 102,  '2026-12-09 08:30:00+00', 'in_reply_to',     'seed', 'seed'),
    ('PO-26-1010', 'PRJ-2026-07 - Vega Automated Conveyor',     'orders@kestrelmotion.com',    '<msg-fu-1010-1@apexprecision.io>', 'conv-1010', 'PO-26-1010 Drive Roller ETA Confirmation',           '2026-12-06 10:00:00+00', 104,  '2026-12-08 16:45:00+00', 'conversation_id', 'seed', 'seed'),
    ('PO-26-1011', 'PRJ-2026-05 - Orion Servo Gantry Line',     'supply@cascademech.com',      '<msg-fu-1011-1@apexprecision.io>', 'conv-1011', 'PO-26-1011 Remaining Drag Chain & Extrusion Balance','2026-12-05 09:30:00+00', 105,  '2026-12-08 13:45:00+00', 'conversation_id', 'seed', 'seed'),
    ('PO-26-1012', 'PRJ-2026-03 - Titan CNC Spindle Retrofit',  'sales@nordicbearings.eu',     '<msg-fu-1012-1@apexprecision.io>', 'conv-1012', 'URGENT: Overdue Balance on PO-26-1012',              '2026-12-07 08:30:00+00', 106,  '2026-12-08 12:15:00+00', 'in_reply_to',     'seed', 'seed'),
    ('PO-26-1017', 'PRJ-2026-03 - Titan CNC Spindle Retrofit',  'sales@nordicbearings.eu',     '<msg-fu-1017-1@apexprecision.io>', 'conv-1017', 'URGENT: PO-26-1017 Angular Contact Bearings Overdue','2026-12-05 11:00:00+00', 108,  '2026-12-06 09:05:00+00', 'conversation_id', 'seed', 'seed'),
    ('PO-26-1018', 'PRJ-2026-06 - Atlas Vacuum Chamber Skid',   'support@vortexfluid.com',     '<msg-fu-1018-1@apexprecision.io>', 'conv-1018', 'URGENT: PO-26-1018 Proportional Valves Overdue',     '2026-12-04 14:00:00+00', 109,  '2026-12-05 15:40:00+00', 'in_reply_to',     'seed', 'seed'),
    ('PO-26-1019', 'PRJ-2026-05 - Orion Servo Gantry Line',     'fulfillment@alpinelinear.com','<msg-fu-1019-1@apexprecision.io>', 'conv-1019', 'Second Follow-Up: PO-26-1019 Linear Guide Rails',    '2026-11-22 10:00:00+00', NULL, NULL, NULL, 'seed', 'seed'),
    ('PO-26-0952', 'PRJ-2026-02 - Helios Wafer Handler',        'orders@kestrelmotion.com',    '<msg-fu-0952-3@apexprecision.io>', 'conv-0952', 'Escalation #3: PO-26-0952 750W Servo Motors',        '2026-11-10 09:00:00+00', 110,  '2026-11-12 10:00:00+00', 'conversation_id', 'seed', 'seed');

-- ----------------------------------------------------------------------------
-- 15. scm.drafts (8 drafts: 4 pending_review, 2 approved, 2 sent)
-- ----------------------------------------------------------------------------
INSERT INTO scm.drafts (
    kind, dedupe_key, projects, supplier, subject, body, status, version, validation,
    created_by, approved_by, approved_at, approved_version, sent_by, sent_at,
    delivery_mode, contact_ref, updated_by
) VALUES
    ('supplier_followup', 'fu:PO-26-1019:2026-12-10',
     ARRAY['PRJ-2026-05 - Orion Servo Gantry Line'], 'Alpine Linear Systems',
     'Urgent Follow-Up: PO-26-1019 Linear Guide Rail 600mm (20 Days Overdue)',
     'Hello Alpine Linear Systems team, PO-26-1019 for 8x PRT-LM-101 was due 2026-11-20. Please confirm dispatch date and carrier tracking today.',
     'pending_review', 1, '{"ok":true,"po":"PO-26-1019"}'::jsonb,
     'system_scm_agent', NULL, NULL, NULL, NULL, NULL, NULL, 'fulfillment@alpinelinear.com', 'seed'),

    ('supplier_followup', 'fu:PO-26-1006:2026-12-10',
     ARRAY['PRJ-2026-08 - Pulse Laser Welding Station'], 'Vortex Fluid Controls',
     'Status Check: PO-26-1006 Chiller Coolant Manifold 6-Port',
     'Hello Vortex Fluid team, we have not received an acknowledgement on PO-26-1006 sent Nov 14 (due Dec 18). Please confirm shipment status.',
     'pending_review', 1, '{"ok":true,"po":"PO-26-1006"}'::jsonb,
     'system_scm_agent', NULL, NULL, NULL, NULL, NULL, NULL, 'support@vortexfluid.com', 'seed'),

    ('supplier_followup', 'fu:PO-26-1021:2026-12-10',
     ARRAY['PRJ-2026-03 - Titan CNC Spindle Retrofit'], 'Ironwood Fasteners & Hardware',
     'Delivery Confirmation Needed: PO-26-1021 Socket Cap Screws (Due Dec 17)',
     'Hello Ironwood team, please acknowledge PO-26-1021 and confirm whether 80 packs of PRT-FT-715 will arrive by 2026-12-17.',
     'pending_review', 1, '{"ok":true,"po":"PO-26-1021"}'::jsonb,
     'system_scm_agent', NULL, NULL, NULL, NULL, NULL, NULL, 'quotes@ironwoodfasteners.com', 'seed'),

    ('scm_digest', 'digest:scm:2026-12-10',
     ARRAY['PRJ-2026-02 - Helios Wafer Handler','PRJ-2026-03 - Titan CNC Spindle Retrofit','PRJ-2026-06 - Atlas Vacuum Chamber Skid'], NULL,
     'Daily Supply Chain Action Digest - 2026-12-10 (6 Overdue POs, 4 Critical)',
     'Summary of overdue POs (PO-26-1017, PO-26-1018, PO-26-1019, PO-26-1012) and shared inventory bottlenecks across PRJ-2026-02 and PRJ-2026-06.',
     'pending_review', 1, '{"ok":true}'::jsonb,
     'system_scm_agent', NULL, NULL, NULL, NULL, NULL, NULL, 'rachel.kim@apexprecision.io', 'seed'),

    ('supplier_followup', 'fu:PO-26-1017:2026-12-09',
     ARRAY['PRJ-2026-03 - Titan CNC Spindle Retrofit'], 'Nordic Precision Bearings',
     'Escalation: PO-26-1017 Angular Contact Bearings Expedited Freight',
     'Hello Nordic Precision Bearings, please confirm air-freight upgrade for PO-26-1017 to meet the Dec 16 revised ETA.',
     'approved', 1, '{"ok":true,"po":"PO-26-1017"}'::jsonb,
     'system_scm_agent', '11111111-1111-4111-8111-111111111104', '2026-12-09 17:30:00+00', 1, NULL, NULL, NULL, 'sales@nordicbearings.eu', 'seed'),

    ('supplier_followup', 'fu:PO-26-1010:2026-12-09',
     ARRAY['PRJ-2026-07 - Vega Automated Conveyor'], 'Kestrel Motion Dynamics',
     'ETA Slippage Review: PO-26-1010 Motorized Drive Rollers',
     'Hello Kestrel Motion team, can you split-ship 5 drive rollers by Dec 16 and the remaining 5 on Dec 24?',
     'approved', 1, '{"ok":true,"po":"PO-26-1010"}'::jsonb,
     'system_scm_agent', '11111111-1111-4111-8111-111111111103', '2026-12-09 18:00:00+00', 1, NULL, NULL, NULL, 'orders@kestrelmotion.com', 'seed'),

    ('supplier_followup', 'fu:PO-26-1007:2026-12-04',
     ARRAY['PRJ-2026-01 - Apex Linear Actuator Cell'], 'Alpine Linear Systems',
     'PO-26-1007 Ball Screw & Coupling Tracking Request',
     'Hello Alpine Linear team, please provide carrier tracking for PO-26-1007 scheduled for Dec 13.',
     'sent', 1, '{"ok":true,"po":"PO-26-1007"}'::jsonb,
     'system_scm_agent', '11111111-1111-4111-8111-111111111101', '2026-12-04 10:10:00+00', 1,
     '11111111-1111-4111-8111-111111111101', '2026-12-04 10:15:00+00', 'outlook_graph', 'fulfillment@alpinelinear.com', 'seed'),

    ('supplier_followup', 'fu:PO-26-1012:2026-12-07',
     ARRAY['PRJ-2026-03 - Titan CNC Spindle Retrofit'], 'Nordic Precision Bearings',
     'URGENT: Overdue Balance on PO-26-1012',
     'Hello Nordic team, 4 pillow blocks and 6 bearings remain open past the Dec 4 due date. Please send tracking.',
     'sent', 1, '{"ok":true,"po":"PO-26-1012"}'::jsonb,
     'system_scm_agent', '11111111-1111-4111-8111-111111111102', '2026-12-07 08:25:00+00', 1,
     '11111111-1111-4111-8111-111111111102', '2026-12-07 08:30:00+00', 'outlook_graph', 'sales@nordicbearings.eu', 'seed');

-- ----------------------------------------------------------------------------
-- 16. eng.bom_files (8 BOMs: 4 historical 2025 + 4 current 2026) & eng.bom_lines
--     Populated with rich physical/technical specs in description for future AI comparison
-- ----------------------------------------------------------------------------
INSERT INTO eng.bom_files (
    location, relative_path, file_name, project, family, revision, is_current, status,
    error, sheet_count, line_count, source_modified_at, source_size_bytes, parser_version,
    imported_at, created_by, updated_by
) VALUES
    ('eng-share', '2025/PRJ-2025-01/BOM-Meridian-RevC.xlsx',  'BOM-Meridian-RevC.xlsx',  'PRJ-2025-01 - Meridian Rotary Indexer',     'mechanical', 'C', true, 'imported', NULL, 2, 5, '2025-06-05 12:00:00+00', 84210, 3, '2025-06-06 02:00:00+00', 'seed', 'seed'),
    ('eng-share', '2025/PRJ-2025-02/BOM-Vanguard-RevB.xlsx',  'BOM-Vanguard-RevB.xlsx',  'PRJ-2025-02 - Vanguard Pneumatic Press',    'mechanical', 'B', true, 'imported', NULL, 2, 5, '2025-07-18 14:30:00+00', 91440, 3, '2025-07-19 02:00:00+00', 'seed', 'seed'),
    ('eng-share', '2025/PRJ-2025-03/BOM-Summit-RevA.xlsx',    'BOM-Summit-RevA.xlsx',    'PRJ-2025-03 - Summit Coolant Filtration',   'controls',   'A', true, 'imported', NULL, 1, 5, '2025-09-22 10:15:00+00', 67320, 3, '2025-09-23 02:00:00+00', 'seed', 'seed'),
    ('eng-share', '2025/PRJ-2025-04/BOM-Horizon-RevB.xlsx',   'BOM-Horizon-RevB.xlsx',   'PRJ-2025-04 - Horizon Palletizer Frame',    'structural', 'B', true, 'imported', NULL, 2, 5, '2025-11-12 16:45:00+00', 79800, 3, '2025-11-13 02:00:00+00', 'seed', 'seed'),
    ('eng-share', '2026/PRJ-2026-01/BOM-ApexCell-RevB.xlsx',  'BOM-ApexCell-RevB.xlsx',  'PRJ-2026-01 - Apex Linear Actuator Cell',   'mechanical', 'B', true, 'imported', NULL, 2, 5, '2026-08-10 09:20:00+00', 96120, 3, '2026-08-11 02:00:00+00', 'seed', 'seed'),
    ('eng-share', '2026/PRJ-2026-02/BOM-Helios-RevC.xlsx',    'BOM-Helios-RevC.xlsx',    'PRJ-2026-02 - Helios Wafer Handler',        'mechatronics','C',true, 'imported', NULL, 3, 5, '2026-09-04 11:10:00+00',112400, 3, '2026-09-05 02:00:00+00', 'seed', 'seed'),
    ('eng-share', '2026/PRJ-2026-03/BOM-Titan-RevA.xlsx',     'BOM-Titan-RevA.xlsx',     'PRJ-2026-03 - Titan CNC Spindle Retrofit',  'mechanical', 'A', true, 'imported', NULL, 2, 5, '2026-10-02 15:00:00+00', 88500, 3, '2026-10-03 02:00:00+00', 'seed', 'seed'),
    ('eng-share', '2026/PRJ-2026-04/BOM-NovaOpt-RevB.xlsx',   'BOM-NovaOpt-RevB.xlsx',   'PRJ-2026-04 - Nova Optical Inspection Rig', 'optics',     'B', true, 'imported', NULL, 2, 5, '2026-10-20 13:40:00+00', 74900, 3, '2026-10-21 02:00:00+00', 'seed', 'seed');

-- Insert 40 BOM lines (5 per BOM file) referencing file_id 1..8
INSERT INTO eng.bom_lines (
    file_id, project, sheet, sheet_kind, row_number, item_no, assembly, is_assembly,
    description, part_number, internal_part_number, manufacturer, manufacturer_part_number,
    qty, qty_text, category, created_by, updated_by
) VALUES
    -- File 1: PRJ-2025-01 Meridian Rotary Indexer
    (1, 'PRJ-2025-01 - Meridian Rotary Indexer', 'Mechanical', 'bom', 2, '10', 'ASM-IDX-100', false,
     'Linear Rail 600mm; Length: 600mm, Width: 20mm, Height: 18mm, Weight: 1.85kg, Material: Hardened 52100 Alloy Steel, Shape: Profiled rectangular rail with 2 preload blocks',
     'PRT-LM-101', 'APX-MECH-101', 'Alpine Linear Systems', 'ALS-HGR20-600', 4, '4', 'Linear Motion', 'seed', 'seed'),
    (1, 'PRJ-2025-01 - Meridian Rotary Indexer', 'Mechanical', 'bom', 3, '20', 'ASM-IDX-100', false,
     'Angular Contact Ball Bearing; Inner Diameter: 40mm, Outer Diameter: 80mm, Thickness: 18mm, Weight: 0.37kg, Material: 52100 Chrome Bearing Steel, Shape: Cylindrical ring, 40-deg contact angle',
     'PRT-BR-204', 'APX-BRG-204', 'Nordic Precision Bearings', 'NPB-7208B-TVP', 8, '8', 'Bearings', 'seed', 'seed'),
    (1, 'PRJ-2025-01 - Meridian Rotary Indexer', 'Mechanical', 'bom', 4, '30', 'ASM-IDX-100', false,
     'Machined Base Adapter Plate; Length: 300mm, Width: 200mm, Thickness: 15mm, Weight: 2.43kg, Material: 6061-T6 Aluminum clear anodized, Shape: Rectangular plate with 8x M8 counterbored holes',
     'LEG-PLT-2501', 'APX-PLT-2501', 'Pacific Alloy Foundry', 'PAF-6061-30020015', 4, '4', 'Machined Plates', 'seed', 'seed'),
    (1, 'PRJ-2025-01 - Meridian Rotary Indexer', 'Mechanical', 'bom', 5, '40', 'ASM-IDX-100', false,
     'Rotary Indexer Drive Shaft; Diameter: 25mm, Length: 800mm, Weight: 3.08kg, Material: Cf53 Induction Hardened Steel HRC60, Shape: Solid precision ground cylindrical rod',
     'LEG-SHF-2501', 'APX-SHF-2501', 'Cascade Mechatronics Corp', 'CMC-CF53-25X800', 2, '2', 'Shafting', 'seed', 'seed'),
    (1, 'PRJ-2025-01 - Meridian Rotary Indexer', 'Mechanical', 'bom', 6, '50', 'ASM-IDX-100', false,
     'Spacer Ring Custom Machined (specs pending CAD revision)',
     'LEG-SPC-2509', 'APX-SPC-2509', 'Pacific Alloy Foundry', 'PAF-SPC-09', 6, '6', 'Spacers', 'seed', 'seed'),

    -- File 2: PRJ-2025-02 Vanguard Pneumatic Press
    (2, 'PRJ-2025-02 - Vanguard Pneumatic Press', 'Frame & Hydraulics', 'bom', 2, '10', 'ASM-PRS-200', false,
     'Anodized 6061-T6 Mounting Plate; Length: 300mm, Width: 200mm, Thickness: 15mm, Weight: 2.43kg, Material: 6061-T6 Aluminum clear anodized, Shape: Rectangular plate with 8x M8 mounting grid',
     'PRT-AL-512', 'APX-PLT-512', 'Pacific Alloy Foundry', 'PAF-AL6061-302015', 6, '6', 'Machined Plates', 'seed', 'seed'),
    (2, 'PRJ-2025-02 - Vanguard Pneumatic Press', 'Frame & Hydraulics', 'bom', 3, '20', 'ASM-PRS-200', false,
     'Proportional Pneumatic Valve 24VDC; Length: 82mm, Width: 45mm, Height: 96mm, Weight: 0.62kg, Material: Anodized Aluminum body / Brass spool, Shape: Manifold block with G1/4 ports',
     'PRT-VL-410', 'APX-VLV-410', 'Vortex Fluid Controls', 'VFC-PV53-24V', 4, '4', 'Pneumatics', 'seed', 'seed'),
    (2, 'PRJ-2025-02 - Vanguard Pneumatic Press', 'Frame & Hydraulics', 'bom', 4, '30', 'ASM-PRS-200', false,
     'Press Tie Rod; Diameter: 25mm, Length: 800mm, Weight: 3.10kg, Material: 4140 Chrome-Moly Steel, Shape: Cylindrical rod with M20 threaded ends',
     'LEG-ROD-2502', 'APX-ROD-2502', 'Ironwood Fasteners & Hardware', 'IWF-4140-25X800', 4, '4', 'Structural Rods', 'seed', 'seed'),
    (2, 'PRJ-2025-02 - Vanguard Pneumatic Press', 'Frame & Hydraulics', 'bom', 5, '40', 'ASM-PRS-200', false,
     'Viton Press Seal Ring; Inner Diameter: 101.6mm, Outer Diameter: 122mm, Thickness: 2.0mm, Weight: 0.04kg, Material: FKM Fluoroelastomer 75A, Shape: Flat annular ring',
     'LEG-GSK-2502', 'APX-GSK-2502', 'Vortex Fluid Controls', 'VFC-FKM-101122', 8, '8', 'Seals', 'seed', 'seed'),
    (2, 'PRJ-2025-02 - Vanguard Pneumatic Press', 'Frame & Hydraulics', 'bom', 6, '50', 'ASM-PRS-200', false,
     'M8x25 Socket Head Cap Screw; Diameter: 8mm, Length: 25mm, Weight: 0.018kg, Material: Class 12.9 Alloy Steel black oxide, Shape: Hex socket cylindrical head bolt',
     'PRT-FT-715', 'APX-FST-715', 'Ironwood Fasteners & Hardware', 'IWF-M8X25-129', 40, '40', 'Fasteners', 'seed', 'seed'),

    -- File 3: PRJ-2025-03 Summit Coolant Filtration
    (3, 'PRJ-2025-03 - Summit Coolant Filtration', 'Controls & Drive', 'bom', 2, '10', 'ASM-FLT-300', false,
     'Brushless Servo Motor 750W; Length: 145mm, Width: 80mm, Height: 80mm, Shaft Diameter: 19mm, Weight: 2.85kg, Material: Die-cast Aluminum housing / Copper stator, Shape: NEMA-style square flange motor',
     'PRT-SV-305', 'APX-MTR-305', 'Kestrel Motion Dynamics', 'KMD-BSM750-80F', 2, '2', 'Motors', 'seed', 'seed'),
    (3, 'PRJ-2025-03 - Summit Coolant Filtration', 'Controls & Drive', 'bom', 3, '20', 'ASM-FLT-300', false,
     'Planetary Gearbox 10:1; Length: 112mm, Width: 90mm, Height: 90mm, Shaft Diameter: 20mm, Weight: 3.40kg, Material: Hardened 20CrMnTi Gears / Aluminum housing, Shape: Square flange inline reducer',
     'PRT-GB-706', 'APX-GBX-706', 'Cascade Mechatronics Corp', 'CMC-PL90-10', 2, '2', 'Power Transmission', 'seed', 'seed'),
    (3, 'PRJ-2025-03 - Summit Coolant Filtration', 'Controls & Drive', 'bom', 4, '30', 'ASM-FLT-300', false,
     '6-Port Coolant Distribution Block; Length: 180mm, Width: 55mm, Height: 40mm, Weight: 0.92kg, Material: 6061-T6 Anodized Aluminum / Brass fittings, Shape: Rectangular manifold bar with G3/8 ports',
     'LEG-MNF-2503', 'APX-MNF-2503', 'Vortex Fluid Controls', 'VFC-MNF6-180', 2, '2', 'Fluidics', 'seed', 'seed'),
    (3, 'PRJ-2025-03 - Summit Coolant Filtration', 'Controls & Drive', 'bom', 5, '40', 'ASM-FLT-300', false,
     'Cartridge Heater Element; Diameter: 12.5mm, Length: 150mm, Weight: 0.21kg, Material: 304 Stainless Steel sheath / MgO insulation, Shape: Cylindrical probe 500W 240V',
     'LEG-HTR-2503', 'APX-HTR-2503', 'Stratos Sensor Technologies', 'SST-CH500-12150', 4, '4', 'Thermal', 'seed', 'seed'),
    (3, 'PRJ-2025-03 - Summit Coolant Filtration', 'Controls & Drive', 'bom', 6, '50', 'ASM-FLT-300', false,
     'DIN Rail Power Supply 480W; Length: 129mm, Width: 86mm, Height: 125mm, Weight: 1.35kg, Material: Anodized Aluminum enclosure, Shape: Rectangular DIN-rail module 24VDC 20A',
     'PRT-PS-708', 'APX-PSU-708', 'Stratos Sensor Technologies', 'SST-DIN480-24', 2, '2', 'Electrical', 'seed', 'seed'),

    -- File 4: PRJ-2025-04 Horizon Palletizer Frame
    (4, 'PRJ-2025-04 - Horizon Palletizer Frame', 'Structure', 'bom', 2, '10', 'ASM-PAL-400', false,
     'Aluminum T-Slot Extrusion 80x80; Length: 2000mm, Width: 80mm, Height: 80mm, Wall Thickness: 4.2mm, Weight: 11.40kg, Material: 6063-T5 Extruded Aluminum, Shape: Square 8-slot profile',
     'PRT-TR-711', 'APX-STR-711', 'Pacific Alloy Foundry', 'PAF-8080-2000', 8, '8', 'Extrusions', 'seed', 'seed'),
    (4, 'PRJ-2025-04 - Horizon Palletizer Frame', 'Structure', 'bom', 3, '20', 'ASM-PAL-400', false,
     'Optical Distance Sensor 50-200mm; Length: 50mm, Width: 22mm, Height: 58mm, Weight: 0.14kg, Material: Die-Cast Aluminum IP67 housing, Shape: Compact rectangular sensor head',
     'PRT-SN-602', 'APX-SNS-602', 'Stratos Sensor Technologies', 'SST-LDS200-485', 2, '2', 'Sensors', 'seed', 'seed'),
    (4, 'PRJ-2025-04 - Horizon Palletizer Frame', 'Structure', 'bom', 4, '30', 'ASM-PAL-400', false,
     'Zero-Backlash Spider Coupling; Outer Diameter: 40mm, Length: 66mm, Bore Diameter: 14mm, Weight: 0.19kg, Material: 7075-T6 Aluminum hubs / Polyurethane spider, Shape: Cylindrical 3-piece coupling',
     'PRT-CP-704', 'APX-CPL-704', 'Cascade Mechatronics Corp', 'CMC-JAW40-14', 4, '4', 'Power Transmission', 'seed', 'seed'),
    (4, 'PRJ-2025-04 - Horizon Palletizer Frame', 'Structure', 'bom', 5, '40', 'ASM-PAL-400', false,
     'Conveyor Drive Roller; Diameter: 50mm, Length: 500mm, Weight: 2.15kg, Material: Galvanized Carbon Steel tube, Shape: Cylindrical motorized roller 24VDC',
     'PRT-DR-710', 'APX-RLR-710', 'Kestrel Motion Dynamics', 'KMD-MDR50-500', 6, '6', 'Conveyor', 'seed', 'seed'),
    (4, 'PRJ-2025-04 - Horizon Palletizer Frame', 'Structure', 'bom', 6, '50', 'ASM-PAL-400', false,
     'Gantry Gusset Bracket (dimensions TBD by field engineer)',
     'LEG-GUS-2504', 'APX-GUS-2504', 'Pacific Alloy Foundry', 'PAF-GUS-TBD', 12, '12', 'Brackets', 'seed', 'seed'),

    -- File 5: PRJ-2026-01 Apex Linear Actuator Cell
    (5, 'PRJ-2026-01 - Apex Linear Actuator Cell', 'Actuator Core', 'bom', 2, '10', 'ASM-ACT-200', false,
     'Linear Guide Rail 600mm; Length: 600mm, Width: 20mm, Height: 18mm, Weight: 1.85kg, Material: Hardened 52100 Alloy Steel, Shape: Profiled rectangular rail with 2 carriages',
     'PRT-LM-101', 'APX-MECH-101', 'Alpine Linear Systems', 'ALS-HGR20-600', 10, '10', 'Linear Motion', 'seed', 'seed'),
    (5, 'PRJ-2026-01 - Apex Linear Actuator Cell', 'Actuator Core', 'bom', 3, '20', 'ASM-ACT-200', false,
     'Angular Contact Bearing 40x80x18; Inner Diameter: 40mm, Outer Diameter: 80mm, Thickness: 18mm, Weight: 0.37kg, Material: 52100 Bearing Steel, Shape: Cylindrical ring bearing',
     'PRT-BR-204', 'APX-BRG-204', 'Nordic Precision Bearings', 'NPB-7208B-TVP', 12, '12', 'Bearings', 'seed', 'seed'),
    (5, 'PRJ-2026-01 - Apex Linear Actuator Cell', 'Actuator Core', 'bom', 4, '30', 'ASM-ACT-200', false,
     'Anodized 6061-T6 Mounting Plate; Length: 300mm, Width: 200mm, Thickness: 15mm, Weight: 2.43kg, Material: 6061-T6 Aluminum clear anodized, Shape: Rectangular plate with 8x M8 counterbores',
     'PRT-AL-512', 'APX-PLT-512', 'Pacific Alloy Foundry', 'PAF-AL6061-302015', 10, '10', 'Machined Plates', 'seed', 'seed'),
    (5, 'PRJ-2026-01 - Apex Linear Actuator Cell', 'Actuator Core', 'bom', 5, '40', 'ASM-ACT-200', false,
     'Precision Ground Ball Screw 1605; Diameter: 16mm, Length: 500mm, Pitch: 5mm, Weight: 1.12kg, Material: SCM415H Case-Hardened Alloy Steel, Shape: Helical threaded cylindrical shaft with flange nut',
     'PRT-BS-703', 'APX-BSC-703', 'Alpine Linear Systems', 'ALS-SFU1605-500C5', 8, '8', 'Linear Motion', 'seed', 'seed'),
    (5, 'PRJ-2026-01 - Apex Linear Actuator Cell', 'Actuator Core', 'bom', 6, '50', 'ASM-ACT-200', false,
     'Zero-Backlash Jaw Coupling 14mm; Outer Diameter: 40mm, Length: 66mm, Bore Diameter: 14mm, Weight: 0.19kg, Material: 7075-T6 Aluminum / Polyurethane spider, Shape: Cylindrical 3-piece coupling',
     'PRT-CP-704', 'APX-CPL-704', 'Cascade Mechatronics Corp', 'CMC-JAW40-14', 16, '16', 'Power Transmission', 'seed', 'seed'),

    -- File 6: PRJ-2026-02 Helios Wafer Handler
    (6, 'PRJ-2026-02 - Helios Wafer Handler', 'Motion Stage', 'bom', 2, '10', 'ASM-WAF-310', false,
     'Linear Guide Rail 600mm; Length: 600mm, Width: 20mm, Height: 18mm, Weight: 1.85kg, Material: Hardened 52100 Alloy Steel, Shape: Profiled rectangular rail',
     'PRT-LM-101', 'APX-MECH-101', 'Alpine Linear Systems', 'ALS-HGR20-600', 12, '12', 'Linear Motion', 'seed', 'seed'),
    (6, 'PRJ-2026-02 - Helios Wafer Handler', 'Motion Stage', 'bom', 3, '20', 'ASM-WAF-310', false,
     'Brushless Servo Motor 750W; Length: 145mm, Width: 80mm, Height: 80mm, Shaft Diameter: 19mm, Weight: 2.85kg, Material: Die-cast Aluminum / Copper, Shape: Square flange servo motor',
     'PRT-SV-305', 'APX-MTR-305', 'Kestrel Motion Dynamics', 'KMD-BSM750-80F', 6, '6', 'Motors', 'seed', 'seed'),
    (6, 'PRJ-2026-02 - Helios Wafer Handler', 'Motion Stage', 'bom', 4, '30', 'ASM-WAF-310', false,
     'Laser Displacement Sensor 50-200mm; Length: 50mm, Width: 22mm, Height: 58mm, Weight: 0.14kg, Material: Die-Cast Aluminum IP67, Shape: Compact rectangular optical sensor',
     'PRT-SN-602', 'APX-SNS-602', 'Stratos Sensor Technologies', 'SST-LDS200-485', 6, '6', 'Sensors', 'seed', 'seed'),
    (6, 'PRJ-2026-02 - Helios Wafer Handler', 'Motion Stage', 'bom', 5, '40', 'ASM-WAF-310', false,
     'Hardened Linear Shaft 25x800mm; Diameter: 25mm, Length: 800mm, Weight: 3.08kg, Material: Cf53 Induction Hardened Steel HRC60, Shape: Solid precision cylindrical shaft',
     'PRT-SH-712', 'APX-SHF-712', 'Cascade Mechatronics Corp', 'CMC-CF53-25X800', 10, '10', 'Shafting', 'seed', 'seed'),
    (6, 'PRJ-2026-02 - Helios Wafer Handler', 'Motion Stage', 'bom', 6, '50', 'ASM-WAF-310', false,
     'Cable Drag Chain 25x57mm 2m; Length: 2000mm, Width: 75mm, Height: 39mm, Bend Radius: 75mm, Weight: 1.68kg, Material: Glass-fiber reinforced Nylon PA66, Shape: Articulated rectangular chain',
     'PRT-CH-705', 'APX-CHN-705', 'Cascade Mechatronics Corp', 'CMC-EC2557-2M', 8, '8', 'Cable Management', 'seed', 'seed'),

    -- File 7: PRJ-2026-03 Titan CNC Spindle Retrofit
    (7, 'PRJ-2026-03 - Titan CNC Spindle Retrofit', 'Spindle Head', 'bom', 2, '10', 'ASM-SPD-150', false,
     'High-Speed Cartridge Spindle 18kRPM; Outer Diameter: 80mm, Length: 260mm, Weight: 6.90kg, Material: 440C Stainless Steel / Alloy housing, Shape: Cylindrical water-cooled HSK-A63 spindle',
     'PRT-SP-701', 'APX-SPD-701', 'Cascade Mechatronics Corp', 'CMC-HSK63-4500', 4, '4', 'Spindles', 'seed', 'seed'),
    (7, 'PRJ-2026-03 - Titan CNC Spindle Retrofit', 'Spindle Head', 'bom', 3, '20', 'ASM-SPD-150', false,
     'Angular Contact Bearing 40x80x18; Inner Diameter: 40mm, Outer Diameter: 80mm, Thickness: 18mm, Weight: 0.37kg, Material: 52100 Bearing Steel, Shape: Cylindrical precision bearing',
     'PRT-BR-204', 'APX-BRG-204', 'Nordic Precision Bearings', 'NPB-7208B-TVP', 10, '10', 'Bearings', 'seed', 'seed'),
    (7, 'PRJ-2026-03 - Titan CNC Spindle Retrofit', 'Spindle Head', 'bom', 4, '30', 'ASM-SPD-150', false,
     'Cast Iron Flange Pillow Block; Length: 130mm, Width: 130mm, Thickness: 51mm, Bore Diameter: 40mm, Weight: 1.95kg, Material: Ductile Cast Iron / 52100 insert, Shape: Square 4-bolt flange housing',
     'PRT-FL-707', 'APX-FLG-707', 'Nordic Precision Bearings', 'NPB-UCF208-40', 12, '12', 'Bearings', 'seed', 'seed'),
    (7, 'PRJ-2026-03 - Titan CNC Spindle Retrofit', 'Spindle Head', 'bom', 5, '40', 'ASM-SPD-150', false,
     'Precision Ground Ball Screw 1605; Diameter: 16mm, Length: 500mm, Pitch: 5mm, Weight: 1.12kg, Material: SCM415H Alloy Steel, Shape: Threaded cylindrical screw',
     'PRT-BS-703', 'APX-BSC-703', 'Alpine Linear Systems', 'ALS-SFU1605-500C5', 6, '6', 'Linear Motion', 'seed', 'seed'),
    (7, 'PRJ-2026-03 - Titan CNC Spindle Retrofit', 'Spindle Head', 'bom', 6, '50', 'ASM-SPD-150', false,
     'M8x25 Class 12.9 Socket Cap Screw; Diameter: 8mm, Length: 25mm, Weight: 0.018kg, Material: Class 12.9 Alloy Steel, Shape: Hex socket cap screw',
     'PRT-FT-715', 'APX-FST-715', 'Ironwood Fasteners & Hardware', 'IWF-M8X25-129', 80, '80', 'Fasteners', 'seed', 'seed'),

    -- File 8: PRJ-2026-04 Nova Optical Inspection Rig
    (8, 'PRJ-2026-04 - Nova Optical Inspection Rig', 'Optics & Pneumatics', 'bom', 2, '10', 'ASM-OPT-400', false,
     'Proportional Pneumatic Valve 24VDC; Length: 82mm, Width: 45mm, Height: 96mm, Weight: 0.62kg, Material: Anodized Aluminum / Brass, Shape: Rectangular solenoid manifold valve',
     'PRT-VL-410', 'APX-VLV-410', 'Vortex Fluid Controls', 'VFC-PV53-24V', 6, '6', 'Pneumatics', 'seed', 'seed'),
    (8, 'PRJ-2026-04 - Nova Optical Inspection Rig', 'Optics & Pneumatics', 'bom', 3, '20', 'ASM-OPT-400', false,
     'Anodized 6061-T6 Mounting Plate; Length: 300mm, Width: 200mm, Thickness: 15mm, Weight: 2.43kg, Material: 6061-T6 Aluminum clear anodized, Shape: Rectangular mounting plate',
     'PRT-AL-512', 'APX-PLT-512', 'Pacific Alloy Foundry', 'PAF-AL6061-302015', 8, '8', 'Machined Plates', 'seed', 'seed'),
    (8, 'PRJ-2026-04 - Nova Optical Inspection Rig', 'Optics & Pneumatics', 'bom', 4, '30', 'ASM-OPT-400', false,
     'Laser Displacement Sensor 50-200mm; Length: 50mm, Width: 22mm, Height: 58mm, Weight: 0.14kg, Material: Die-Cast Aluminum IP67, Shape: Compact rectangular sensor',
     'PRT-SN-602', 'APX-SNS-602', 'Stratos Sensor Technologies', 'SST-LDS200-485', 4, '4', 'Sensors', 'seed', 'seed'),
    (8, 'PRJ-2026-04 - Nova Optical Inspection Rig', 'Optics & Pneumatics', 'bom', 5, '40', 'ASM-OPT-400', false,
     'DIN Rail PSU 480W 24VDC 20A; Length: 129mm, Width: 86mm, Height: 125mm, Weight: 1.35kg, Material: Anodized Aluminum enclosure, Shape: Rectangular DIN module',
     'PRT-PS-708', 'APX-PSU-708', 'Stratos Sensor Technologies', 'SST-DIN480-24', 6, '6', 'Electrical', 'seed', 'seed'),
    (8, 'PRJ-2026-04 - Nova Optical Inspection Rig', 'Optics & Pneumatics', 'bom', 6, '50', 'ASM-OPT-400', false,
     'Shielded Servo Encoder Cable 5m; Length: 5000mm, Outer Diameter: 7.5mm, Weight: 0.48kg, Material: PUR Jacket / Tinned Copper braid, Shape: Flexible cylindrical cable with M23 connector',
     'PRT-CB-717', 'APX-CBL-717', 'Cascade Mechatronics Corp', 'CMC-ENC-M23-5M', 14, '14', 'Cabling', 'seed', 'seed');

COMMIT;

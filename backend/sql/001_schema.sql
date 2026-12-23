-- ============================================================================
-- SupplyChain Hub PostgreSQL Schema (001_schema.sql)
-- WARNING: DESTRUCTIVE. Drops every non-system schema, and every table and view
-- in `public`, in whichever database you run it against.
-- Completely resets custom schemas/tables in `supplychain` and creates
-- `erp`, `scm`, and `eng` schemas aligned with the Supply Chain ERD.
-- ============================================================================

-- 1. Cleanly drop all existing user schemas and any tables/views/sequences in public
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN
        SELECT schema_name
        FROM information_schema.schemata
        WHERE schema_name NOT LIKE 'pg_%'
          AND schema_name <> 'information_schema'
          AND schema_name <> 'public'
    LOOP
        EXECUTE format('DROP SCHEMA IF EXISTS %I CASCADE', r.schema_name);
    END LOOP;

    FOR r IN
        SELECT tablename
        FROM pg_tables
        WHERE schemaname = 'public'
    LOOP
        EXECUTE format('DROP TABLE IF EXISTS public.%I CASCADE', r.tablename);
    END LOOP;

    FOR r IN
        SELECT viewname
        FROM pg_views
        WHERE schemaname = 'public'
    LOOP
        EXECUTE format('DROP VIEW IF EXISTS public.%I CASCADE', r.viewname);
    END LOOP;
END $$;

CREATE SCHEMA erp;
CREATE SCHEMA scm;
CREATE SCHEMA eng;

-- ============================================================================
-- SCHEMA: erp (9 tables)
-- ============================================================================

CREATE TABLE erp.erp_users (
    id serial PRIMARY KEY,
    email character varying NOT NULL UNIQUE,
    full_name character varying,
    enabled boolean DEFAULT true,
    is_internal boolean DEFAULT true,
    last_active timestamp with time zone,
    erp_created timestamp with time zone,
    synced_at timestamp with time zone,
    department character varying,
    designation character varying,
    category character varying,
    category_source character varying,
    activity character varying,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    created_by text,
    updated_by text
);

CREATE TABLE erp.scm_projects (
    erp_name character varying PRIMARY KEY,
    project_code character varying,
    ko_date date,
    expected_end_date date,
    status character varying,
    erp_priority character varying,
    percent_complete double precision,
    last_synced_at timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    created_by text,
    updated_by text
);

CREATE TABLE erp.scm_purchase_requisitions (
    id serial PRIMARY KEY,
    pr_number character varying NOT NULL UNIQUE,
    project_name character varying NOT NULL,
    project_code character varying,
    engineer_name character varying NOT NULL,
    transaction_date date,
    schedule_date date,
    status character varying DEFAULT 'PENDING'::character varying,
    notes character varying,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    created_by text,
    updated_by text
);

CREATE TABLE erp.scm_pr_items (
    id serial PRIMARY KEY,
    pr_id integer NOT NULL REFERENCES erp.scm_purchase_requisitions(id) ON DELETE CASCADE,
    part_name character varying NOT NULL,
    part_number character varying,
    description character varying,
    quantity_requested double precision NOT NULL,
    quantity_ordered double precision DEFAULT 0,
    unit_price_estimate double precision DEFAULT 0,
    status character varying DEFAULT 'UNFULFILLED'::character varying,
    erp_project character varying,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    created_by text,
    updated_by text,
    item_key text GENERATED ALWAYS AS (
        upper(COALESCE(NULLIF(btrim((part_number)::text), ''::text), btrim((part_name)::text)))
    ) STORED
);

CREATE TABLE erp.scm_purchase_orders (
    id serial PRIMARY KEY,
    po_number character varying NOT NULL UNIQUE,
    vendor_name character varying NOT NULL,
    vendor_email character varying,
    order_date date NOT NULL,
    expected_delivery_date date NOT NULL,
    actual_delivery_date date,
    status character varying DEFAULT 'CREATED'::character varying,
    total_amount double precision DEFAULT 0,
    last_followup_at timestamp with time zone,
    followup_count integer DEFAULT 0,
    project character varying,
    project_code character varying,
    notes character varying,
    created_at timestamp with time zone DEFAULT now(),
    vendor_eta date,
    vendor_status character varying,
    tracking_number character varying,
    courier_name character varying,
    vendor_update_at timestamp with time zone,
    vendor_update_email_id integer,
    buyer_email text,
    currency text DEFAULT 'USD',
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    created_by text,
    updated_by text,
    po_key text GENERATED ALWAYS AS (upper((po_number)::text)) STORED
);

CREATE TABLE erp.scm_po_items (
    id serial PRIMARY KEY,
    po_number character varying NOT NULL,
    idx integer NOT NULL,
    item_code character varying NOT NULL,
    item_name character varying,
    description character varying,
    qty double precision DEFAULT 0,
    received_qty double precision DEFAULT 0,
    uom character varying,
    schedule_date date,
    actual_delivery_date date,
    material_request character varying,
    project character varying,
    synced_at timestamp with time zone DEFAULT now(),
    rate double precision,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    created_by text,
    updated_by text,
    item_key text GENERATED ALWAYS AS (upper(btrim((item_code)::text))) STORED,
    CONSTRAINT uq_scm_po_items_po_number_idx UNIQUE (po_number, idx)
);

CREATE TABLE erp.scm_work_orders (
    id serial PRIMARY KEY,
    wo_name character varying NOT NULL UNIQUE,
    status character varying NOT NULL,
    production_item character varying NOT NULL,
    bom_no character varying,
    qty double precision DEFAULT 1,
    wip_warehouse character varying,
    source_warehouse character varying,
    fg_warehouse character varying,
    project character varying,
    last_synced_at timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    created_by text,
    updated_by text
);

CREATE TABLE erp.scm_wo_required_items (
    id serial PRIMARY KEY,
    wo_name character varying NOT NULL,
    item_code character varying NOT NULL,
    item_name character varying,
    description character varying,
    source_warehouse character varying,
    required_qty double precision DEFAULT 0,
    transferred_qty double precision DEFAULT 0,
    consumed_qty double precision DEFAULT 0,
    available_qty_at_source double precision DEFAULT 0,
    available_qty_at_wip double precision DEFAULT 0,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    created_by text,
    updated_by text,
    item_key text GENERATED ALWAYS AS (upper(btrim((item_code)::text))) STORED,
    CONSTRAINT uq_scm_wo_required_items_wo_name_item_code UNIQUE (wo_name, item_code)
);

CREATE TABLE erp.scm_warehouse_stock (
    id serial PRIMARY KEY,
    item_code character varying NOT NULL,
    warehouse character varying NOT NULL,
    warehouse_type character varying NOT NULL DEFAULT 'OTHER'::character varying,
    actual_qty double precision DEFAULT 0,
    reserved_qty double precision DEFAULT 0,
    available_qty double precision DEFAULT 0,
    last_synced_at timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    created_by text,
    updated_by text,
    CONSTRAINT uq_scm_warehouse_stock_item_code_warehouse UNIQUE (item_code, warehouse)
);

-- ============================================================================
-- SCHEMA: scm (8 tables)
-- ============================================================================

CREATE TABLE scm.work_items (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    check_kind text NOT NULL,
    source_key text NOT NULL,
    severity text NOT NULL,
    status text NOT NULL DEFAULT 'open'::text,
    owner_email text,
    project text,
    title text NOT NULL,
    why text NOT NULL,
    rule text NOT NULL,
    source_doctype text NOT NULL,
    source_ref text NOT NULL,
    po_number text,
    pr_number text,
    need_by date,
    value numeric NOT NULL DEFAULT 0,
    opened_on date,
    facts jsonb NOT NULL DEFAULT '{}'::jsonb,
    first_seen_at timestamp with time zone NOT NULL DEFAULT now(),
    last_seen_at timestamp with time zone NOT NULL DEFAULT now(),
    resolved_at timestamp with time zone,
    times_seen integer NOT NULL DEFAULT 1,
    stage text NOT NULL DEFAULT 'todo'::text,
    stage_changed_by text,
    stage_changed_at timestamp with time zone,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    created_by text,
    updated_by text,
    dismiss_reason text,
    fingerprint text NOT NULL DEFAULT ''::text,
    dismissed_fingerprint text,
    CONSTRAINT uq_work_items_check_source UNIQUE (check_kind, source_key),
    CONSTRAINT chk_work_items_stage CHECK (stage IN ('todo', 'in_progress', 'waiting_for_supplier', 'done'))
);

CREATE TABLE scm.work_item_runs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    trigger text NOT NULL,
    state text NOT NULL,
    started_at timestamp with time zone NOT NULL DEFAULT now(),
    finished_at timestamp with time zone,
    opened integer NOT NULL DEFAULT 0,
    updated integer NOT NULL DEFAULT 0,
    resolved integer NOT NULL DEFAULT 0,
    error text,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    created_by text,
    updated_by text
);

CREATE TABLE scm.project_priorities (
    project text PRIMARY KEY,
    mode text NOT NULL,
    position integer,
    reason text NOT NULL,
    set_by uuid NOT NULL,
    set_by_name text,
    set_at timestamp with time zone NOT NULL DEFAULT now(),
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    created_by text,
    updated_by text
);

CREATE TABLE scm.po_plans (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    po_reference text NOT NULL UNIQUE,
    vendor_name text NOT NULL,
    vendor_email text NOT NULL,
    promised_date date NOT NULL,
    notes text,
    created_by uuid NOT NULL,
    created_by_name text,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_by text
);

CREATE TABLE scm.po_plan_lines (
    id bigserial PRIMARY KEY,
    plan_id uuid NOT NULL REFERENCES scm.po_plans(id) ON DELETE CASCADE,
    part_number text NOT NULL,
    description text,
    required numeric NOT NULL,
    from_stock numeric NOT NULL,
    to_order numeric NOT NULL,
    project text,
    pr_number text,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    created_by text,
    updated_by text
);

CREATE TABLE scm.po_tracker (
    id bigserial PRIMARY KEY,
    po_number text NOT NULL,
    part text NOT NULL DEFAULT ''::text,
    project text,
    vendor_eta date,
    vendor_status text,
    tracking_number text,
    courier_name text,
    source_email_id bigint,
    source_line_id bigint,
    source_received_at timestamp with time zone,
    applied_by text NOT NULL,
    applied_at timestamp with time zone NOT NULL DEFAULT now(),
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    created_by text,
    updated_by text,
    CONSTRAINT uq_po_tracker_po_part UNIQUE (po_number, part)
);

CREATE TABLE scm.followups (
    id bigserial PRIMARY KEY,
    po_number text NOT NULL,
    project text,
    vendor_email text NOT NULL,
    internet_message_id text NOT NULL,
    conversation_id text,
    subject text,
    sent_at timestamp with time zone NOT NULL,
    answered_by_email_id bigint,
    answered_at timestamp with time zone,
    link_method text,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    created_by text,
    updated_by text,
    CONSTRAINT uq_followups_message_po UNIQUE (internet_message_id, po_number)
);

CREATE TABLE scm.drafts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    kind text NOT NULL,
    dedupe_key text NOT NULL UNIQUE,
    projects text[] NOT NULL DEFAULT '{}'::text[],
    supplier text,
    subject text NOT NULL,
    body text NOT NULL,
    status text NOT NULL DEFAULT 'pending_review'::text,
    version integer NOT NULL DEFAULT 1,
    validation jsonb NOT NULL DEFAULT '{}'::jsonb,
    snoozed_until timestamp with time zone,
    reject_reason text,
    created_by text NOT NULL,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    approved_by uuid,
    approved_at timestamp with time zone,
    approved_version integer,
    sent_by uuid,
    sent_at timestamp with time zone,
    delivery_mode text,
    message_id text,
    internet_message_id text,
    conversation_id text,
    error text,
    contact_ref text,
    updated_by text
);

-- ============================================================================
-- SCHEMA: eng (2 tables)
-- ============================================================================

CREATE TABLE eng.bom_files (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    location character varying NOT NULL,
    relative_path character varying NOT NULL,
    file_name character varying NOT NULL,
    project character varying,
    family character varying NOT NULL,
    revision character varying,
    is_current boolean NOT NULL DEFAULT true,
    status character varying NOT NULL,
    error character varying,
    sheet_count integer NOT NULL DEFAULT 0,
    line_count integer NOT NULL DEFAULT 0,
    source_modified_at timestamp with time zone NOT NULL,
    source_size_bytes bigint NOT NULL,
    parser_version integer NOT NULL,
    imported_at timestamp with time zone NOT NULL DEFAULT now(),
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    created_by text,
    updated_by text,
    CONSTRAINT uq_bom_files_location_relative_path UNIQUE (location, relative_path)
);

CREATE TABLE eng.bom_lines (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    file_id bigint NOT NULL REFERENCES eng.bom_files(id) ON DELETE CASCADE,
    project character varying,
    sheet character varying NOT NULL,
    sheet_kind character varying NOT NULL,
    row_number integer NOT NULL,
    item_no character varying,
    assembly character varying,
    is_assembly boolean NOT NULL DEFAULT false,
    description character varying,
    part_number character varying,
    internal_part_number character varying,
    manufacturer character varying,
    manufacturer_part_number character varying,
    qty numeric,
    qty_text character varying,
    category character varying,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    created_by text,
    updated_by text
);

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE INDEX idx_scm_purchase_orders_order_date ON erp.scm_purchase_orders (order_date);
CREATE INDEX idx_scm_purchase_orders_expected_delivery ON erp.scm_purchase_orders (expected_delivery_date);
CREATE INDEX idx_scm_purchase_orders_status ON erp.scm_purchase_orders (status);
CREATE INDEX idx_scm_purchase_orders_project ON erp.scm_purchase_orders (project);

CREATE INDEX idx_scm_po_items_po_number ON erp.scm_po_items (po_number);
CREATE INDEX idx_scm_po_items_item_key ON erp.scm_po_items (item_key);
CREATE INDEX idx_scm_po_items_project ON erp.scm_po_items (project);
CREATE INDEX idx_scm_po_items_material_request ON erp.scm_po_items (material_request);

CREATE INDEX idx_scm_pr_items_pr_id ON erp.scm_pr_items (pr_id);
CREATE INDEX idx_scm_pr_items_item_key ON erp.scm_pr_items (item_key);
CREATE INDEX idx_scm_pr_items_erp_project ON erp.scm_pr_items (erp_project);

CREATE INDEX idx_scm_warehouse_stock_item_key ON erp.scm_warehouse_stock (upper(btrim((item_code)::text)));
CREATE INDEX idx_scm_warehouse_stock_wh_type ON erp.scm_warehouse_stock (warehouse_type);

CREATE INDEX idx_scm_wo_required_items_wo_name ON erp.scm_wo_required_items (wo_name);
CREATE INDEX idx_scm_wo_required_items_item_key ON erp.scm_wo_required_items (item_key);

CREATE INDEX idx_work_items_stage_status ON scm.work_items (stage, status);
CREATE INDEX idx_work_items_po_number ON scm.work_items (po_number);
CREATE INDEX idx_work_items_pr_number ON scm.work_items (pr_number);
CREATE INDEX idx_work_items_project ON scm.work_items (project);

CREATE INDEX idx_po_tracker_po_number ON scm.po_tracker (po_number);
CREATE INDEX idx_followups_po_number ON scm.followups (po_number);
CREATE INDEX idx_drafts_status ON scm.drafts (status);

CREATE INDEX idx_eng_bom_lines_file_id ON eng.bom_lines (file_id);
CREATE INDEX idx_eng_bom_lines_project ON eng.bom_lines (project);
CREATE INDEX idx_eng_bom_lines_part_number ON eng.bom_lines (part_number);

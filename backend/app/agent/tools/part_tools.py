"""Read-only PostgreSQL tools and deterministic physical spec parser for part reuse analysis."""

from __future__ import annotations

import re
from typing import Any

import psycopg

from app.db import get_conn
from app.services.common import matches_project_filter, split_project, to_float

CORE_PHYSICAL_ATTRS: tuple[str, ...] = (
    "Length",
    "Width",
    "Height",
    "Diameter",
    "Inner Diameter",
    "Outer Diameter",
    "Thickness",
    "Wall Thickness",
    "Bore Diameter",
    "Shaft Diameter",
    "Pitch",
    "Weight",
    "Material",
    "Shape",
    "UOM",
)

DIMENSIONAL_ATTRS: frozenset[str] = frozenset(
    {
        "Length",
        "Width",
        "Height",
        "Diameter",
        "Inner Diameter",
        "Outer Diameter",
        "Thickness",
        "Wall Thickness",
        "Bore Diameter",
        "Shaft Diameter",
        "Pitch",
    }
)

PENDING_PATTERN = re.compile(
    r"\b(?:tbd|pending(?:\s+cad(?:\s+revision)?)?|to\s+be\s+determined|not\s+specified)\b",
    re.IGNORECASE,
)

_NUM_UNIT_RE = r"([0-9]+(?:\.[0-9]+)?)\s*(mm|cm|m|in)\b"
_WT_UNIT_RE = r"([0-9]+(?:\.[0-9]+)?)\s*(kg|g|lb|lbs)\b"

_LABELLED_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    ("Inner Diameter", re.compile(rf"\bInner\s+Diameter\s*:\s*{_NUM_UNIT_RE}", re.IGNORECASE)),
    ("Outer Diameter", re.compile(rf"\bOuter\s+Diameter\s*:\s*{_NUM_UNIT_RE}", re.IGNORECASE)),
    ("Bore Diameter", re.compile(rf"\bBore\s+Diameter\s*:\s*{_NUM_UNIT_RE}", re.IGNORECASE)),
    ("Shaft Diameter", re.compile(rf"\bShaft\s+Diameter\s*:\s*{_NUM_UNIT_RE}", re.IGNORECASE)),
    ("Wall Thickness", re.compile(rf"\bWall\s+Thickness\s*:\s*{_NUM_UNIT_RE}", re.IGNORECASE)),
    (
        "Diameter",
        re.compile(
            rf"(?<!Inner\s)(?<!Outer\s)(?<!Bore\s)(?<!Shaft\s)\bDiameter\s*:\s*{_NUM_UNIT_RE}",
            re.IGNORECASE,
        ),
    ),
    ("Length", re.compile(rf"\bLength\s*:\s*{_NUM_UNIT_RE}", re.IGNORECASE)),
    ("Width", re.compile(rf"\bWidth\s*:\s*{_NUM_UNIT_RE}", re.IGNORECASE)),
    ("Height", re.compile(rf"\bHeight\s*:\s*{_NUM_UNIT_RE}", re.IGNORECASE)),
    ("Thickness", re.compile(rf"(?<!Wall\s)\bThickness\s*:\s*{_NUM_UNIT_RE}", re.IGNORECASE)),
    ("Pitch", re.compile(rf"\bPitch\s*:\s*{_NUM_UNIT_RE}", re.IGNORECASE)),
    ("Weight", re.compile(rf"\bWeight\s*:\s*{_WT_UNIT_RE}", re.IGNORECASE)),
)

_MATERIAL_LABEL_RE = re.compile(r"\bMaterial\s*:\s*([^,;\n]+)", re.IGNORECASE)
_SHAPE_LABEL_RE = re.compile(r"\bShape\s*:\s*([^;\n]+)", re.IGNORECASE)

_TRIPLE_DIM_RE = re.compile(
    r"\b([0-9]+(?:\.[0-9]+)?)\s*[xX×]\s*([0-9]+(?:\.[0-9]+)?)\s*[xX×]\s*([0-9]+(?:\.[0-9]+)?)\s*(mm|cm|m|in)?\b"
)
_DIA_LEN_RE = re.compile(
    r"\b([0-9]+(?:\.[0-9]+)?)\s*(mm|cm|m|in)\s*(?:dia|diameter)\s*[xX×]\s*([0-9]+(?:\.[0-9]+)?)\s*(mm|cm|m|in)?\b",
    re.IGNORECASE,
)
_DIA_ONLY_RE = re.compile(
    r"\b([0-9]+(?:\.[0-9]+)?)\s*(mm|cm|m|in)\s*(?:dia|diameter)\b",
    re.IGNORECASE,
)
_TWO_DIM_LEN_RE = re.compile(
    r"\b([0-9]+(?:\.[0-9]+)?)\s*[xX×]\s*([0-9]+(?:\.[0-9]+)?)\s*(mm|cm|m|in)\b"
)
_ID_PREFIX_RE = re.compile(
    r"\bID\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?)\s*(mm|cm|m|in)\b",
    re.IGNORECASE,
)
_ID_SUFFIX_RE = re.compile(
    r"\b([0-9]+(?:\.[0-9]+)?)\s*(mm|cm|m|in)\s*ID\b",
    re.IGNORECASE,
)
_OD_PREFIX_RE = re.compile(
    r"\bOD\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?)\s*(mm|cm|m|in)\b",
    re.IGNORECASE,
)
_OD_SUFFIX_RE = re.compile(
    r"\b([0-9]+(?:\.[0-9]+)?)\s*(mm|cm|m|in)\s*OD\b",
    re.IGNORECASE,
)
_BORE_PREFIX_RE = re.compile(
    r"\bbore\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?)\s*(mm|cm|m|in)\b",
    re.IGNORECASE,
)
_BORE_SUFFIX_RE = re.compile(
    r"\b([0-9]+(?:\.[0-9]+)?)\s*(mm|cm|m|in)\s*bore\b",
    re.IGNORECASE,
)
_SHAFT_PREFIX_RE = re.compile(
    r"\bshaft\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?)\s*(mm|cm|m|in)\b",
    re.IGNORECASE,
)
_SHAFT_SUFFIX_RE = re.compile(
    r"\b([0-9]+(?:\.[0-9]+)?)\s*(mm|cm|m|in)\s*shaft\b",
    re.IGNORECASE,
)
_THICK_COMPACT_RE = re.compile(
    r"\b([0-9]+(?:\.[0-9]+)?)\s*(mm|cm|m|in)\s*T\b",
    re.IGNORECASE,
)
_PITCH_COMPACT_RE = re.compile(
    r"\b([0-9]+(?:\.[0-9]+)?)\s*(mm|cm|m|in)\s*(?:lead|pitch)\b",
    re.IGNORECASE,
)
_LEN_SUFFIX_RE = re.compile(
    r"\b([0-9]+(?:\.[0-9]+)?)\s*(mm|cm|m|in)\s*(?:length|long|L)\b",
    re.IGNORECASE,
)

_MATERIAL_KEYWORDS: tuple[tuple[re.Pattern[str], str], ...] = (
    (re.compile(r"\b6061-T6\s+aluminum(?:\s+clear\s+anodized)?\b", re.IGNORECASE), "6061-T6 Aluminum"),
    (re.compile(r"\b6063-T5\s+(?:extruded\s+)?aluminum\b", re.IGNORECASE), "6063-T5 Extruded Aluminum"),
    (re.compile(r"\b7075-T6\s+aluminum\b", re.IGNORECASE), "7075-T6 Aluminum"),
    (re.compile(r"\banodized\b.*\b(?:brass/alu|aluminum/brass|brass)\b|\bbrass/alu\b", re.IGNORECASE), "Anodized Aluminum / Brass"),
    (re.compile(r"\b316L\s*(?:SS|Stainless\s*Steel)\b", re.IGNORECASE), "316L Stainless Steel"),
    (re.compile(r"\b304\s*(?:SS|Stainless\s*Steel)\b", re.IGNORECASE), "304 Stainless Steel"),
    (re.compile(r"\b440C\s*(?:SS|Stainless\s*Steel)\b", re.IGNORECASE), "440C Stainless Steel"),
    (re.compile(r"\bSS\s+sheath\b|\bstainless\s+steel\b", re.IGNORECASE), "Stainless Steel"),
    (re.compile(r"\bCf53\b[^,;]*", re.IGNORECASE), "Cf53 Induction Hardened Steel"),
    (re.compile(r"\b4140\b[^,;]*", re.IGNORECASE), "4140 Chrome-Moly Steel"),
    (re.compile(r"\b52100\b[^,;]*", re.IGNORECASE), "52100 Bearing Steel"),
    (re.compile(r"\bSCM415H\b[^,;]*", re.IGNORECASE), "SCM415H Alloy Steel"),
    (re.compile(r"\bFKM\s*Fluoroelastomer\b|\bFluoroelastomer\b|\bViton\b", re.IGNORECASE), "FKM Fluoroelastomer"),
    (re.compile(r"\bNylon\s*PA66\b|\bReinforced\s+Nylon\b", re.IGNORECASE), "Nylon PA66"),
    (re.compile(r"\bPolycarbonate\b", re.IGNORECASE), "Polycarbonate"),
    (re.compile(r"\bhardened\s+(?:alloy\s+)?steel\b", re.IGNORECASE), "Hardened Steel"),
    (re.compile(r"\bAnodized\s+Aluminum\b", re.IGNORECASE), "Anodized Aluminum"),
)

_STOPWORDS: frozenset[str] = frozenset(
    {
        "and",
        "the",
        "with",
        "for",
        "from",
        "mm",
        "cm",
        "kg",
        "ea",
        "pcs",
        "length",
        "width",
        "height",
        "diameter",
        "inner",
        "outer",
        "thickness",
        "weight",
        "material",
        "shape",
        "pending",
        "tbd",
    }
)


def _format_num_unit(num_str: str, unit: str | None, default_unit: str = "mm") -> str:
    val = num_str.strip()
    if "." in val:
        val = val.rstrip("0").rstrip(".")
    resolved_unit = (unit or default_unit).lower()
    return f"{val}{resolved_unit}"


def _extract_compact_pair(
    text: str,
    prefix_re: re.Pattern[str],
    suffix_re: re.Pattern[str],
    default_unit: str = "mm",
) -> str | None:
    m = prefix_re.search(text) or suffix_re.search(text)
    if not m:
        return None
    return _format_num_unit(m.group(1), m.group(2) or default_unit, default_unit)


def parse_specs_from_text(
    text: str | None,
    part_name: str | None = None,
    uom: str | None = None,
    category: str | None = None,
) -> dict[str, Any]:
    """Deterministically extract physical and technical specifications from part descriptions."""
    combined = " ; ".join(p.strip() for p in (part_name or "", text or "") if p and p.strip())
    specs: dict[str, Any] = {}

    if not combined:
        if uom:
            specs["UOM"] = uom.strip()
        return specs

    for attr, pattern in _LABELLED_PATTERNS:
        m = pattern.search(combined)
        if m:
            specs[attr] = _format_num_unit(m.group(1), m.group(2))

    mat_match = _MATERIAL_LABEL_RE.search(combined)
    if mat_match:
        specs["Material"] = mat_match.group(1).strip()

    shape_match = _SHAPE_LABEL_RE.search(combined)
    if shape_match:
        specs["Shape"] = shape_match.group(1).strip()

    lowered = combined.lower()

    if "Diameter" not in specs and "Length" not in specs:
        m = _DIA_LEN_RE.search(combined)
        if m:
            unit1 = m.group(2) or "mm"
            unit2 = m.group(4) or unit1
            specs["Diameter"] = _format_num_unit(m.group(1), unit1)
            specs["Length"] = _format_num_unit(m.group(3), unit2)

    if "Diameter" not in specs:
        m = _DIA_ONLY_RE.search(combined)
        if m:
            specs["Diameter"] = _format_num_unit(m.group(1), m.group(2))

    if "Inner Diameter" not in specs:
        val = _extract_compact_pair(combined, _ID_PREFIX_RE, _ID_SUFFIX_RE)
        if val:
            specs["Inner Diameter"] = val

    if "Outer Diameter" not in specs:
        val = _extract_compact_pair(combined, _OD_PREFIX_RE, _OD_SUFFIX_RE)
        if val:
            specs["Outer Diameter"] = val

    if "Bore Diameter" not in specs:
        val = _extract_compact_pair(combined, _BORE_PREFIX_RE, _BORE_SUFFIX_RE)
        if val:
            specs["Bore Diameter"] = val

    if "Shaft Diameter" not in specs:
        val = _extract_compact_pair(combined, _SHAFT_PREFIX_RE, _SHAFT_SUFFIX_RE)
        if val:
            specs["Shaft Diameter"] = val

    if "Thickness" not in specs:
        m = _THICK_COMPACT_RE.search(combined)
        if m:
            specs["Thickness"] = _format_num_unit(m.group(1), m.group(2))

    if "Pitch" not in specs:
        m = _PITCH_COMPACT_RE.search(combined)
        if m:
            specs["Pitch"] = _format_num_unit(m.group(1), m.group(2))

    if "Length" not in specs:
        m = _LEN_SUFFIX_RE.search(combined)
        if m:
            specs["Length"] = _format_num_unit(m.group(1), m.group(2))

    triple = _TRIPLE_DIM_RE.search(combined)
    if triple:
        d1, d2, d3 = triple.group(1), triple.group(2), triple.group(3)
        unit = triple.group(4) or "mm"
        if "bearing" in lowered:
            specs.setdefault("Inner Diameter", _format_num_unit(d1, unit))
            specs.setdefault("Outer Diameter", _format_num_unit(d2, unit))
            specs.setdefault("Thickness", _format_num_unit(d3, unit))
        elif any(tok in lowered for tok in ("plate", "sheet", "window", "gasket", "spacer")):
            specs.setdefault("Length", _format_num_unit(d1, unit))
            specs.setdefault("Width", _format_num_unit(d2, unit))
            specs.setdefault("Thickness", _format_num_unit(d3, unit))
        else:
            specs.setdefault("Length", _format_num_unit(d1, unit))
            specs.setdefault("Width", _format_num_unit(d2, unit))
            specs.setdefault("Height", _format_num_unit(d3, unit))
    elif "Diameter" not in specs and "Length" not in specs:
        two = _TWO_DIM_LEN_RE.search(combined)
        if two:
            v1, v2, unit = two.group(1), two.group(2), two.group(3)
            if any(tok in lowered for tok in ("shaft", "rod", "heater", "screw", "roller")):
                specs.setdefault("Diameter", _format_num_unit(v1, unit))
                specs.setdefault("Length", _format_num_unit(v2, unit))

    if "Material" not in specs:
        for pat, label in _MATERIAL_KEYWORDS:
            if pat.search(combined):
                specs["Material"] = label
                break

    if uom and uom.strip():
        specs["UOM"] = uom.strip().upper()
    elif category and "UOM" not in specs:
        specs["UOM"] = "EA"

    # Supplemental engineering specs (port threads, electrical rating, port count)
    port_m = re.search(r"\b(G[1-9]/[0-9]+|M[0-9]+|NPT\s*[0-9]/[0-9]+)\b", combined, re.IGNORECASE)
    if port_m:
        specs["Port/Thread"] = port_m.group(1).upper()

    power_m = re.search(r"\b([0-9]+W)\b", combined, re.IGNORECASE)
    if power_m:
        specs["Power"] = power_m.group(1).upper()

    volt_m = re.search(r"\b([0-9]+V(?:AC|DC)?)\b", combined, re.IGNORECASE)
    if volt_m:
        specs["Voltage"] = volt_m.group(1).upper()

    ports_m = re.search(r"\b([0-9]+-?port)\b", combined, re.IGNORECASE)
    if ports_m:
        specs["Ports"] = ports_m.group(1).lower()

    if PENDING_PATTERN.search(combined):
        specs["_pending_specs"] = True

    return specs


def _clean_specs(specs: dict[str, Any]) -> dict[str, Any]:
    """Return user-facing specs dictionary without internal flags."""
    return {k: v for k, v in specs.items() if not k.startswith("_")}


def _normalize_numeric_str(val: str) -> tuple[float | None, str]:
    m = re.match(r"^\s*([0-9]+(?:\.[0-9]+)?)\s*([a-zA-Z]+)?\s*$", val)
    if not m:
        return None, val.strip().lower()
    num = float(m.group(1))
    unit = (m.group(2) or "").lower()
    if unit == "cm":
        num *= 10.0
        unit = "mm"
    elif unit == "m":
        num *= 1000.0
        unit = "mm"
    elif unit == "g":
        num /= 1000.0
        unit = "kg"
    return num, unit


def _material_similarity(a: str, b: str) -> str:
    """Return 'exact', 'compatible', or 'diff' for two material strings."""
    na = re.sub(r"[^a-z0-9]+", " ", a.lower()).strip()
    nb = re.sub(r"[^a-z0-9]+", " ", b.lower()).strip()
    if na == nb:
        return "exact"
    if na in nb or nb in na:
        return "exact"

    # Alloy / elastomer family checks
    tokens_a = {t for t in na.split() if len(t) >= 2}
    tokens_b = {t for t in nb.split() if len(t) >= 2}
    if {"fluoroelastomer", "fkm", "viton"} & tokens_a and {"fluoroelastomer", "fkm", "viton"} & tokens_b:
        return "exact"
    if ("stainless" in tokens_a or "ss" in tokens_a) and ("stainless" in tokens_b or "ss" in tokens_b):
        return "compatible"
    if ("aluminum" in tokens_a or "alu" in tokens_a) and ("aluminum" in tokens_b or "alu" in tokens_b):
        if ("brass" in tokens_a) == ("brass" in tokens_b):
            return "exact" if tokens_a & tokens_b else "compatible"
        return "compatible"

    overlap = tokens_a & tokens_b
    if len(overlap) >= 2:
        return "compatible"
    return "diff"


def _shape_similarity(a: str, b: str) -> str:
    na = re.sub(r"[^a-z0-9]+", " ", a.lower()).strip()
    nb = re.sub(r"[^a-z0-9]+", " ", b.lower()).strip()
    if na == nb:
        return "exact"
    ta = {t for t in na.split() if len(t) >= 3 and t not in _STOPWORDS}
    tb = {t for t in nb.split() if len(t) >= 3 and t not in _STOPWORDS}
    if not ta or not tb:
        return "diff"
    overlap = len(ta & tb) / max(len(ta), len(tb))
    if overlap >= 0.6:
        return "exact"
    if overlap >= 0.3:
        return "compatible"
    return "diff"


def _compare_values(attr: str, cur_val: str, cand_val: str) -> str:
    """Return 'match', 'similar', or 'diff'."""
    if attr == "Material":
        sim = _material_similarity(cur_val, cand_val)
        return "match" if sim == "exact" else ("similar" if sim == "compatible" else "diff")
    if attr == "Shape":
        sim = _shape_similarity(cur_val, cand_val)
        return "match" if sim == "exact" else ("similar" if sim == "compatible" else "diff")
    if attr == "UOM":
        return "match" if cur_val.strip().upper() == cand_val.strip().upper() else "diff"

    n1, u1 = _normalize_numeric_str(cur_val)
    n2, u2 = _normalize_numeric_str(cand_val)
    if n1 is not None and n2 is not None and u1 == u2:
        if abs(n1 - n2) <= 1e-4:
            return "match"
        rel = abs(n1 - n2) / max(abs(n1), abs(n2), 1e-6)
        if rel <= 0.02:
            return "similar"
        return "diff"
    return "match" if cur_val.strip().lower() == cand_val.strip().lower() else "diff"


def _fetch_all_part_records(conn: psycopg.Connection) -> list[dict[str, Any]]:
    """
    Query ALL historical records across eng.bom_lines, eng.bom_files, erp.scm_po_items,
    erp.scm_pr_items, erp.scm_wo_required_items, and erp.scm_projects (no date cutoff).
    """
    records: list[dict[str, Any]] = []

    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT
                COALESCE(NULLIF(btrim(bl.project), ''), bf.project) AS erp_project,
                p.project_code,
                bl.part_number AS part_id,
                bl.internal_part_number,
                bl.manufacturer,
                bl.manufacturer_part_number,
                bl.description,
                bl.category,
                bl.assembly,
                bl.qty
            FROM eng.bom_lines bl
            JOIN eng.bom_files bf ON bf.id = bl.file_id
            LEFT JOIN erp.scm_projects p
                ON p.erp_name = COALESCE(NULLIF(btrim(bl.project), ''), bf.project)
            WHERE COALESCE(NULLIF(btrim(bl.part_number), ''), '') <> ''
              AND bl.is_assembly = false
            ORDER BY bl.id ASC
            """
        )
        for r in cur.fetchall():
            pid, pname = split_project(r["erp_project"], r["project_code"])
            desc = (r["description"] or "").strip()
            part_name = desc.split(";", 1)[0].strip() if desc else r["part_id"]
            records.append(
                {
                    "project_id": pid,
                    "project_name": pname,
                    "erp_project": r["erp_project"] or pid,
                    "part_id": r["part_id"].strip(),
                    "part_name": part_name,
                    "category": r["category"],
                    "description": desc,
                    "uom": None,
                    "manufacturer": r["manufacturer"],
                    "mpn": r["manufacturer_part_number"],
                    "source": "eng.bom_lines",
                }
            )

        cur.execute(
            """
            SELECT
                COALESCE(NULLIF(btrim(poi.project), ''), po.project) AS erp_project,
                COALESCE(p.project_code, po.project_code) AS project_code,
                poi.item_code AS part_id,
                COALESCE(NULLIF(btrim(poi.item_name), ''), poi.item_code) AS part_name,
                poi.description,
                poi.uom,
                po.vendor_name
            FROM erp.scm_po_items poi
            JOIN erp.scm_purchase_orders po ON po.po_number = poi.po_number
            LEFT JOIN erp.scm_projects p
                ON p.erp_name = COALESCE(NULLIF(btrim(poi.project), ''), po.project)
            WHERE COALESCE(NULLIF(btrim(poi.item_code), ''), '') <> ''
            ORDER BY poi.id ASC
            """
        )
        for r in cur.fetchall():
            pid, pname = split_project(r["erp_project"], r["project_code"])
            records.append(
                {
                    "project_id": pid,
                    "project_name": pname,
                    "erp_project": r["erp_project"] or pid,
                    "part_id": r["part_id"].strip(),
                    "part_name": (r["part_name"] or r["part_id"]).strip(),
                    "category": None,
                    "description": (r["description"] or "").strip(),
                    "uom": r["uom"],
                    "manufacturer": r["vendor_name"],
                    "mpn": None,
                    "source": "erp.scm_po_items",
                }
            )

        cur.execute(
            """
            SELECT
                COALESCE(NULLIF(btrim(pri.erp_project), ''), pr.project_name) AS erp_project,
                COALESCE(p.project_code, pr.project_code) AS project_code,
                COALESCE(NULLIF(btrim(pri.part_number), ''), pri.part_name) AS part_id,
                pri.part_name,
                pri.description
            FROM erp.scm_pr_items pri
            JOIN erp.scm_purchase_requisitions pr ON pr.id = pri.pr_id
            LEFT JOIN erp.scm_projects p
                ON p.erp_name = COALESCE(NULLIF(btrim(pri.erp_project), ''), pr.project_name)
            WHERE COALESCE(NULLIF(btrim(pri.part_number), ''), NULLIF(btrim(pri.part_name), ''), '') <> ''
            ORDER BY pri.id ASC
            """
        )
        for r in cur.fetchall():
            pid, pname = split_project(r["erp_project"], r["project_code"])
            records.append(
                {
                    "project_id": pid,
                    "project_name": pname,
                    "erp_project": r["erp_project"] or pid,
                    "part_id": r["part_id"].strip(),
                    "part_name": (r["part_name"] or r["part_id"]).strip(),
                    "category": None,
                    "description": (r["description"] or "").strip(),
                    "uom": None,
                    "manufacturer": None,
                    "mpn": None,
                    "source": "erp.scm_pr_items",
                }
            )

        cur.execute(
            """
            SELECT
                wo.project AS erp_project,
                p.project_code,
                wri.item_code AS part_id,
                COALESCE(NULLIF(btrim(wri.item_name), ''), wri.item_code) AS part_name,
                wri.description
            FROM erp.scm_wo_required_items wri
            JOIN erp.scm_work_orders wo ON wo.wo_name = wri.wo_name
            LEFT JOIN erp.scm_projects p ON p.erp_name = wo.project
            WHERE COALESCE(NULLIF(btrim(wri.item_code), ''), '') <> ''
            ORDER BY wri.id ASC
            """
        )
        for r in cur.fetchall():
            pid, pname = split_project(r["erp_project"], r["project_code"])
            records.append(
                {
                    "project_id": pid,
                    "project_name": pname,
                    "erp_project": r["erp_project"] or pid,
                    "part_id": r["part_id"].strip(),
                    "part_name": (r["part_name"] or r["part_id"]).strip(),
                    "category": None,
                    "description": (r["description"] or "").strip(),
                    "uom": None,
                    "manufacturer": None,
                    "mpn": None,
                    "source": "erp.scm_wo_required_items",
                }
            )

    return records


def _aggregate_project_parts(records: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """
    Merge records per (project_id, part_id), preferring eng.bom_lines for rich
    descriptions and categories while preserving UOM and supplemental info from PO/PR/WO.
    """
    source_rank = {
        "eng.bom_lines": 0,
        "erp.scm_po_items": 1,
        "erp.scm_pr_items": 2,
        "erp.scm_wo_required_items": 3,
    }
    grouped: dict[tuple[str, str], dict[str, Any]] = {}

    for rec in sorted(records, key=lambda item: source_rank.get(item["source"], 9)):
        key = (rec["project_id"], rec["part_id"].upper())
        if key not in grouped:
            grouped[key] = {
                "project_id": rec["project_id"],
                "project_name": rec["project_name"],
                "erp_project": rec["erp_project"],
                "part_id": rec["part_id"],
                "part_name": rec["part_name"],
                "category": rec["category"],
                "description": rec["description"],
                "descriptions": [rec["description"]] if rec["description"] else [],
                "uom": rec["uom"],
                "sources": [rec["source"]],
                "source": rec["source"],
                "manufacturer": rec["manufacturer"],
                "mpn": rec["mpn"],
            }
        else:
            entry = grouped[key]
            if rec["source"] not in entry["sources"]:
                entry["sources"].append(rec["source"])
            if rec["description"] and rec["description"] not in entry["descriptions"]:
                entry["descriptions"].append(rec["description"])
            if not entry["description"] and rec["description"]:
                entry["description"] = rec["description"]
            if not entry["category"] and rec["category"]:
                entry["category"] = rec["category"]
            if not entry["uom"] and rec["uom"]:
                entry["uom"] = rec["uom"]
            if not entry["manufacturer"] and rec["manufacturer"]:
                entry["manufacturer"] = rec["manufacturer"]
            if not entry["mpn"] and rec["mpn"]:
                entry["mpn"] = rec["mpn"]

    return list(grouped.values())


def _build_merged_specs(entry: dict[str, Any]) -> dict[str, Any]:
    merged: dict[str, Any] = {}
    for desc in entry.get("descriptions", []):
        parsed = parse_specs_from_text(
            desc,
            part_name=entry.get("part_name"),
            uom=entry.get("uom"),
            category=entry.get("category"),
        )
        for k, v in parsed.items():
            if k not in merged or (k == "_pending_specs" and v):
                merged[k] = v
    if not merged:
        merged = parse_specs_from_text(
            entry.get("description"),
            part_name=entry.get("part_name"),
            uom=entry.get("uom"),
            category=entry.get("category"),
        )
    return merged


def _fetch_warehouse_stock(conn: psycopg.Connection, part_id: str) -> list[dict[str, Any]]:
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT warehouse, warehouse_type, actual_qty, reserved_qty, available_qty
            FROM erp.scm_warehouse_stock
            WHERE upper(btrim(item_code)) = upper(btrim(%s))
            ORDER BY warehouse ASC
            """,
            (part_id,),
        )
        rows = cur.fetchall()
    return [
        {
            "warehouse": r["warehouse"],
            "warehouse_type": r["warehouse_type"],
            "actual_qty": round(to_float(r["actual_qty"]), 2),
            "reserved_qty": round(to_float(r["reserved_qty"]), 2),
            "available_qty": round(to_float(r["available_qty"]), 2),
        }
        for r in rows
    ]


def _resolve_part_entry(
    parts: list[dict[str, Any]],
    part_id: str,
    project_id: str | None = None,
) -> dict[str, Any] | None:
    target_pid_norm = part_id.strip().upper()
    matches = [p for p in parts if p["part_id"].upper() == target_pid_norm]
    if not matches:
        return None
    if project_id:
        # Never substitute another project's record for the one that was asked for
        return next(
            (
                m
                for m in matches
                if matches_project_filter(
                    project_id, m["project_id"], m["project_name"], m["erp_project"]
                )
            ),
            None,
        )
    return matches[0]


def list_historical_parts(
    project_id: str | None = None,
    search: str | None = None,
    limit: int = 50,
) -> dict[str, Any]:
    """List deduplicated historical parts across all projects (no date cutoff)."""
    with get_conn() as conn:
        records = _fetch_all_part_records(conn)

    parts = _aggregate_project_parts(records)
    needle = (search or "").strip().lower()
    filtered: list[dict[str, Any]] = []

    for p in parts:
        if project_id and not matches_project_filter(
            project_id, p["project_id"], p["project_name"], p["erp_project"]
        ):
            continue
        if needle:
            haystack = " ".join(
                [
                    p["project_id"],
                    p["project_name"],
                    p["part_id"],
                    p["part_name"],
                    p["category"] or "",
                    p["description"] or "",
                ]
            ).lower()
            if needle not in haystack:
                continue
        filtered.append(
            {
                "project_id": p["project_id"],
                "project_name": p["project_name"],
                "part_id": p["part_id"],
                "part_name": p["part_name"],
                "category": p["category"],
                "description": p["description"],
                "source": p["source"],
            }
        )

    filtered.sort(key=lambda r: (r["project_id"], r["part_id"]))
    safe_limit = max(1, min(int(limit), 5000))
    return {"total": len(filtered), "parts": filtered[:safe_limit]}


def _count_technical_specs(specs: dict[str, Any]) -> int:
    """Count non-UOM physical or technical specifications extracted for a part."""
    return sum(1 for k in specs if not k.startswith("_") and k != "UOM")


def get_part_specifications(
    part_id: str,
    project_id: str | None = None,
) -> dict[str, Any]:
    """Pull combined metadata and extracted physical specifications for a part."""
    with get_conn() as conn:
        records = _fetch_all_part_records(conn)
        stock = _fetch_warehouse_stock(conn, part_id)

    parts = _aggregate_project_parts(records)
    entry = _resolve_part_entry(parts, part_id, project_id)
    if entry is None:
        return {
            "found": False,
            "part_id": part_id,
            "project_id": project_id,
            "error": f"Part '{part_id}' not found in BOM, PR, PO, or WO records.",
        }

    raw_specs = _build_merged_specs(entry)
    clean_specs = _clean_specs(raw_specs)
    tech_count = _count_technical_specs(clean_specs)
    is_inconclusive = bool(raw_specs.get("_pending_specs")) or tech_count < 2

    return {
        "found": True,
        "project_id": entry["project_id"],
        "project_name": entry["project_name"],
        "part_id": entry["part_id"],
        "part_name": entry["part_name"],
        "category": entry["category"],
        "description": entry["description"],
        "sources": entry["sources"],
        "manufacturer": entry["manufacturer"],
        "manufacturer_part_number": entry["mpn"],
        "specs": clean_specs,
        "is_inconclusive": is_inconclusive,
        "inconclusive_reason": (
            "Key physical dimensions or material specifications are pending/TBD."
            if is_inconclusive
            else None
        ),
        "warehouse_stock": stock,
    }


def _extract_tokens(text: str) -> set[str]:
    cleaned = re.sub(r"[^a-z0-9./-]+", " ", text.lower())
    return {
        tok
        for tok in cleaned.split()
        if len(tok) >= 2 and tok not in _STOPWORDS
    }


def _quick_score_candidate(
    target_entry: dict[str, Any],
    target_specs: dict[str, Any],
    cand_entry: dict[str, Any],
    cand_specs: dict[str, Any],
    category_hint: str | None = None,
    keywords: list[str] | None = None,
) -> tuple[int, int, list[str]]:
    """Compute a deterministic candidate relevance score for ranking search results."""
    score = 0
    matched_dims = 0
    signals: list[str] = []

    target_clean = _clean_specs(target_specs)
    cand_clean = _clean_specs(cand_specs)

    for attr in CORE_PHYSICAL_ATTRS:
        if attr in target_clean and attr in cand_clean:
            cmp = _compare_values(attr, str(target_clean[attr]), str(cand_clean[attr]))
            if attr in DIMENSIONAL_ATTRS:
                if cmp == "match":
                    score += 22
                    matched_dims += 1
                    signals.append(f"{attr}={cand_clean[attr]}")
                elif cmp == "similar":
                    score += 12
                    matched_dims += 1
                    signals.append(f"{attr}~{cand_clean[attr]}")
                else:
                    score -= 10
            elif attr == "Material":
                if cmp == "match":
                    score += 20
                    signals.append(f"Material match")
                elif cmp == "similar":
                    score += 12
                    signals.append("Material compatible")
            elif attr == "Weight":
                if cmp == "match":
                    score += 10
                elif cmp == "similar":
                    score += 6
            elif attr == "Shape":
                if cmp == "match":
                    score += 10
                elif cmp == "similar":
                    score += 5

    # Supplemental matching (Ports, Voltage, Power, Port/Thread)
    for extra in ("Port/Thread", "Power", "Voltage", "Ports"):
        if extra in target_clean and extra in cand_clean:
            if str(target_clean[extra]).lower() == str(cand_clean[extra]).lower():
                score += 15
                signals.append(f"{extra}={cand_clean[extra]}")

    # Token overlap across descriptions/names/categories (helps PR/PO compact rows match BOM rows)
    target_text = " ".join(
        [
            target_entry.get("part_name") or "",
            target_entry.get("description") or "",
            target_entry.get("category") or "",
        ]
    )
    cand_text = " ".join(
        [
            cand_entry.get("part_name") or "",
            cand_entry.get("description") or "",
            cand_entry.get("category") or "",
        ]
    )
    target_toks = _extract_tokens(target_text)
    cand_toks = _extract_tokens(cand_text)
    overlap = target_toks & cand_toks
    if overlap:
        score += min(24, len(overlap) * 4)

    if category_hint and cand_entry.get("category"):
        if category_hint.strip().lower() in cand_entry["category"].lower():
            score += 8

    if keywords:
        cand_lower = cand_text.lower()
        for kw in keywords:
            if kw and kw.strip().lower() in cand_lower:
                score += 8

    # Prefer candidates with a different part_id slightly less penalty, same part_id is also valid
    if target_entry["part_id"].upper() == cand_entry["part_id"].upper():
        score += 5

    return score, matched_dims, signals


def find_candidate_historical_parts(
    target_part_id: str,
    target_project_id: str | None = None,
    category: str | None = None,
    keywords: list[str] | str | None = None,
    limit: int = 25,
) -> dict[str, Any]:
    """
    Search ALL historical projects (excluding target_project_id) across BOM, PO, PR, and WO
    records by physical specs, material, dimensions, category, and keywords.
    """
    with get_conn() as conn:
        records = _fetch_all_part_records(conn)

    parts = _aggregate_project_parts(records)
    target_entry = _resolve_part_entry(parts, target_part_id, target_project_id)
    if target_entry is None:
        return {
            "found_target": False,
            "target_part_id": target_part_id,
            "candidates": [],
            "error": f"Target part '{target_part_id}' not found.",
        }

    target_specs = _build_merged_specs(target_entry)
    target_clean = _clean_specs(target_specs)
    target_tech_count = _count_technical_specs(target_clean)
    if target_specs.get("_pending_specs") or target_tech_count < 2:
        return {
            "found_target": True,
            "target_part_id": target_entry["part_id"],
            "target_project_id": target_entry["project_id"],
            "target_is_inconclusive": True,
            "message": "Target part lacks sufficient physical specifications (pending/TBD); candidates cannot be reliably matched.",
            "candidates": [],
        }

    kw_list: list[str] | None = None
    if isinstance(keywords, str):
        kw_list = [k.strip() for k in re.split(r"[,\s]+", keywords) if k.strip()]
    elif isinstance(keywords, list):
        kw_list = [str(k).strip() for k in keywords if str(k).strip()]

    scored: list[tuple[int, dict[str, Any]]] = []
    for cand in parts:
        if target_project_id and matches_project_filter(
            target_project_id, cand["project_id"], cand["project_name"], cand["erp_project"]
        ):
            continue
        if (
            cand["project_id"] == target_entry["project_id"]
            and cand["part_id"].upper() == target_entry["part_id"].upper()
        ):
            continue

        cand_specs = _build_merged_specs(cand)
        if cand_specs.get("_pending_specs"):
            continue

        score, matched_dims, signals = _quick_score_candidate(
            target_entry,
            target_specs,
            cand,
            cand_specs,
            category_hint=category,
            keywords=kw_list,
        )
        if score <= 10 and matched_dims == 0:
            continue

        scored.append(
            (
                score,
                {
                    "project_id": cand["project_id"],
                    "project_name": cand["project_name"],
                    "part_id": cand["part_id"],
                    "part_name": cand["part_name"],
                    "category": cand["category"],
                    "description": cand["description"],
                    "sources": cand["sources"],
                    "specs": _clean_specs(cand_specs),
                    "relevance_score": max(0, min(100, score)),
                    "match_signals": signals[:6],
                },
            )
        )

    scored.sort(key=lambda item: (-item[0], item[1]["project_id"], item[1]["part_id"]))
    safe_limit = max(1, min(int(limit), 50))
    return {
        "found_target": True,
        "target_part_id": target_entry["part_id"],
        "target_project_id": target_entry["project_id"],
        "target_is_inconclusive": False,
        "total_candidates": len(scored),
        "candidates": [item[1] for item in scored[:safe_limit]],
    }


def compare_part_specs(
    source_part_id: str,
    candidate_part_id: str,
    source_project_id: str | None = None,
    candidate_project_id: str | None = None,
) -> dict[str, Any]:
    """
    Deterministically compare two parts side-by-side on extracted physical/technical specs.
    Returns matching/differing/missing attributes, similarity_score (0-100), and is_inconclusive.
    """
    with get_conn() as conn:
        records = _fetch_all_part_records(conn)

    parts = _aggregate_project_parts(records)
    src = _resolve_part_entry(parts, source_part_id, source_project_id)
    cand = _resolve_part_entry(parts, candidate_part_id, candidate_project_id)

    if src is None or cand is None:
        return {
            "found": False,
            "is_inconclusive": True,
            "similarity_score": 0,
            "error": "One or both parts could not be found in historical records.",
        }

    src_raw = _build_merged_specs(src)
    cand_raw = _build_merged_specs(cand)
    src_specs = _clean_specs(src_raw)
    cand_specs = _clean_specs(cand_raw)

    ordered_attrs: list[str] = list(CORE_PHYSICAL_ATTRS)
    for k in (*src_specs.keys(), *cand_specs.keys()):
        if k not in ordered_attrs:
            ordered_attrs.append(k)

    attribute_comparison: list[dict[str, Any]] = []
    matching_attrs: list[str] = []
    differing_attrs: list[str] = []
    missing_attrs: list[str] = []

    weighted_earned = 0.0
    weighted_possible = 0.0
    dim_matches = 0
    dim_diffs = 0

    for attr in ordered_attrs:
        v_src = src_specs.get(attr)
        v_cand = cand_specs.get(attr)
        if v_src is None and v_cand is None:
            continue

        if v_src is None or v_cand is None:
            status = "missing"
            missing_attrs.append(attr)
            if attr in DIMENSIONAL_ATTRS:
                weighted_possible += 1.0
        else:
            cmp = _compare_values(attr, str(v_src), str(v_cand))
            weight = 2.5 if attr in DIMENSIONAL_ATTRS else (2.0 if attr == "Material" else 1.0)
            weighted_possible += weight
            if cmp == "match":
                status = "match"
                matching_attrs.append(attr)
                weighted_earned += weight
                if attr in DIMENSIONAL_ATTRS:
                    dim_matches += 1
            elif cmp == "similar":
                status = "diff"
                differing_attrs.append(attr)
                weighted_earned += weight * 0.6
                if attr in DIMENSIONAL_ATTRS:
                    dim_matches += 1
            else:
                status = "diff"
                differing_attrs.append(attr)
                if attr in DIMENSIONAL_ATTRS:
                    dim_diffs += 1

        attribute_comparison.append(
            {
                "attribute": attr,
                "current_value": str(v_src) if v_src is not None else None,
                "suggested_value": str(v_cand) if v_cand is not None else None,
                "status": status,
            }
        )

    src_tech = _count_technical_specs(src_specs)
    cand_tech = _count_technical_specs(cand_specs)
    is_inconclusive = bool(
        src_raw.get("_pending_specs")
        or cand_raw.get("_pending_specs")
        or src_tech < 2
        or cand_tech < 2
    )

    if is_inconclusive:
        score = 0
        match_type = "inconclusive"
    else:
        raw_ratio = (weighted_earned / weighted_possible) if weighted_possible > 0 else 0.0
        # Slight penalty if core dimensions actively conflict
        if dim_diffs > 0:
            raw_ratio *= max(0.35, 1.0 - 0.25 * dim_diffs)
        score = max(0, min(100, int(round(raw_ratio * 100))))

        # Exact match when dimensions and material match and no differing core specs (ignoring UOM/Shape minor wording)
        core_diffs = [a for a in differing_attrs if a not in ("Shape", "UOM")]
        if score >= 88 and not core_diffs and dim_matches >= 1:
            match_type = "exact_match"
        elif score >= 80 and not differing_attrs and not missing_attrs:
            match_type = "exact_match"
        else:
            match_type = "similar_match"

    return {
        "found": True,
        "source_project_id": src["project_id"],
        "source_project_name": src["project_name"],
        "source_part_id": src["part_id"],
        "source_part_name": src["part_name"],
        "candidate_project_id": cand["project_id"],
        "candidate_project_name": cand["project_name"],
        "candidate_part_id": cand["part_id"],
        "candidate_part_name": cand["part_name"],
        "match_type": match_type,
        "similarity_score": score,
        "is_inconclusive": is_inconclusive,
        "matching_attributes": matching_attrs,
        "differing_attributes": differing_attrs,
        "missing_attributes": missing_attrs,
        "attribute_comparison": attribute_comparison,
    }


TOOL_REGISTRY = {
    "list_historical_parts": list_historical_parts,
    "get_part_specifications": get_part_specifications,
    "find_candidate_historical_parts": find_candidate_historical_parts,
    "compare_part_specs": compare_part_specs,
}

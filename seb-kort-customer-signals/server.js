const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const pages = new Map([
  ["/", fs.readFileSync(path.join(__dirname, "index.html"))],
  ["/dashboard", fs.readFileSync(path.join(__dirname, "dashboard.html"))],
  ["/sample-call.wav", fs.readFileSync(path.join(__dirname, "sample-call.wav"))]
]);

const WAREHOUSE_ID = process.env.DATABRICKS_WAREHOUSE_ID || "cdf8b3f1834fe4fb";
const GOLD_CSAT_SQL = `
  WITH conv AS (
    SELECT
      conversation_id,
      MAX(week_iso) AS week_iso,
      MAX(persona) AS persona,
      MAX(LOWER(channel)) AS channel,
      MAX(csat_score) AS csat_score
    FROM team_seb.gold.customer_issues
    GROUP BY conversation_id
  )
  SELECT
    week_iso,
    persona,
    COUNT(*) AS total_contacts,
    SUM(CASE WHEN channel = 'email' THEN 1 ELSE 0 END) AS email_count,
    SUM(CASE WHEN channel = 'chat' THEN 1 ELSE 0 END) AS chat_count,
    SUM(CASE WHEN channel = 'phone' THEN 1 ELSE 0 END) AS phone_count,
    COUNT(csat_score) AS responded,
    COALESCE(SUM(csat_score), 0) AS rating_sum,
    SUM(CASE WHEN csat_score IN (1, 2) THEN 1 ELSE 0 END) AS low_count
  FROM conv
  GROUP BY week_iso, persona
`;

let tokenCache = { token: null, expiresAt: 0 };
let csatCache = { data: null, fetchedAt: 0 };
const topicsCache = new Map();
const signalsCache = new Map();
const ALLOWED_PERSONAS = new Set(["private_cardholder", "corporate_cardholder", "corporate_administrator"]);
const WEEK_RE = /^\d{4}-W\d{2}$/;

function normalizeHost(raw) {
  if (!raw) return "";
  return raw.startsWith("http") ? raw.replace(/\/+$/, "") : `https://${raw.replace(/\/+$/, "")}`;
}

async function getAccessToken(host) {
  if (process.env.DATABRICKS_TOKEN) return process.env.DATABRICKS_TOKEN;
  const now = Date.now();
  if (tokenCache.token && now < tokenCache.expiresAt) return tokenCache.token;

  const clientId = process.env.DATABRICKS_CLIENT_ID;
  const clientSecret = process.env.DATABRICKS_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("Missing DATABRICKS_CLIENT_ID / DATABRICKS_CLIENT_SECRET");
  }

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const resp = await fetch(`${host}/oidc/v1/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: "grant_type=client_credentials&scope=all-apis"
  });
  if (!resp.ok) {
    throw new Error(`OAuth token error (${resp.status}): ${await resp.text()}`);
  }
  const json = await resp.json();
  tokenCache = {
    token: json.access_token,
    expiresAt: now + Math.max(60, (json.expires_in || 3600) - 60) * 1000
  };
  return tokenCache.token;
}

async function fetchGoldCsat() {
  const now = Date.now();
  if (csatCache.data && now - csatCache.fetchedAt < 60_000) {
    return csatCache.data;
  }

  const host = normalizeHost(process.env.DATABRICKS_HOST);
  if (!host) throw new Error("DATABRICKS_HOST not set");

  const token = await getAccessToken(host);
  const resp = await fetch(`${host}/api/2.0/sql/statements`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      warehouse_id: WAREHOUSE_ID,
      statement: GOLD_CSAT_SQL,
      wait_timeout: "30s"
    })
  });

  if (!resp.ok) {
    throw new Error(`SQL API error (${resp.status}): ${await resp.text()}`);
  }
  const body = await resp.json();
  if (body.status?.state !== "SUCCEEDED") {
    throw new Error(`SQL state ${body.status?.state}: ${body.status?.error?.message || "unknown"}`);
  }

  const rows = (body.result?.data_array || []).map(
    ([week, persona, total, email, chat, phone, responded, ratingSum, low]) => ({
      week,
      persona,
      total: Number(total || 0),
      email: Number(email || 0),
      chat: Number(chat || 0),
      phone: Number(phone || 0),
      responded: Number(responded || 0),
      ratingSum: Number(ratingSum || 0),
      low: Number(low || 0)
    })
  );

  const payload = {
    source: "team_seb.gold.customer_issues",
    fetchedAt: new Date().toISOString(),
    rows
  };
  csatCache = { data: payload, fetchedAt: now };
  return payload;
}

async function fetchGoldTopics(week, persona) {
  const safeWeek = WEEK_RE.test(week || "") ? week : "";
  const safePersona = ALLOWED_PERSONAS.has(persona || "") ? persona : "";
  const cacheKey = `${safeWeek}|${safePersona}`;
  const now = Date.now();
  const cached = topicsCache.get(cacheKey);
  if (cached && now - cached.fetchedAt < 60_000) {
    return cached.data;
  }

  const host = normalizeHost(process.env.DATABRICKS_HOST);
  if (!host) throw new Error("DATABRICKS_HOST not set");

  const whereParts = [];
  if (safeWeek) whereParts.push(`week_iso = '${safeWeek}'`);
  if (safePersona) whereParts.push(`persona = '${safePersona}'`);
  const whereClause = whereParts.length ? `WHERE ${whereParts.join(" AND ")}` : "";

  const sql = `
    WITH base AS (
      SELECT
        parent_name,
        parent_definition,
        child_name,
        child_definition,
        issue_id,
        conversation_id,
        issue_text,
        SUBSTRING(
          ARRAY_JOIN(
            TRANSFORM(evidence, e -> CONCAT(UPPER(COALESCE(e.role, 'TURN')), ': ', COALESCE(e.text, ''))),
            '\n\n'
          ),
          1,
          1200
        ) AS evidence_text,
        COALESCE(customer_id, cardholder_id, company_id, conversation_id) AS entity_key,
        LOWER(channel) AS channel,
        persona,
        csat_score,
        week_iso
      FROM team_seb.gold.customer_issues
      ${whereClause}
    ),
    ranked AS (
      SELECT
        *,
        ROW_NUMBER() OVER (PARTITION BY parent_name, child_name ORDER BY csat_score ASC NULLS LAST, conversation_id) AS rn
      FROM base
    )
    SELECT
      parent_name,
      MAX(parent_definition) AS parent_definition,
      child_name,
      MAX(child_definition) AS child_definition,
      COUNT(*) AS issue_count,
      COUNT(DISTINCT conversation_id) AS conv_count,
      TO_JSON(
        COLLECT_LIST(
          CASE WHEN rn <= 5 THEN NAMED_STRUCT(
            'issue_id', issue_id,
            'conversation_id', conversation_id,
            'issue_text', issue_text,
            'evidence_text', evidence_text,
            'entity_key', entity_key,
            'channel', channel,
            'persona', persona,
            'csat_score', csat_score,
            'week_iso', week_iso
          ) END
        )
      ) AS sample_issues_json
    FROM ranked
    GROUP BY parent_name, child_name
    ORDER BY issue_count DESC
  `;

  const token = await getAccessToken(host);
  const resp = await fetch(`${host}/api/2.0/sql/statements`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      warehouse_id: WAREHOUSE_ID,
      statement: sql,
      wait_timeout: "30s"
    })
  });

  if (!resp.ok) {
    throw new Error(`SQL API error (${resp.status}): ${await resp.text()}`);
  }
  const body = await resp.json();
  if (body.status?.state !== "SUCCEEDED") {
    throw new Error(`SQL state ${body.status?.state}: ${body.status?.error?.message || "unknown"}`);
  }

  const byParent = new Map();
  for (const row of body.result?.data_array || []) {
    const [pName, pDef, cName, cDef, issueCount, convCount, issuesJson] = row;
    const parentKey = pName || "Uncategorized";
    if (!byParent.has(parentKey)) {
      byParent.set(parentKey, {
        name: parentKey,
        definition: pDef || "",
        issueCount: 0,
        convCount: 0,
        subtopics: []
      });
    }
    const parent = byParent.get(parentKey);
    const iCount = Number(issueCount || 0);
    const cCount = Number(convCount || 0);
    parent.issueCount += iCount;
    parent.convCount += cCount;

    let issues = [];
    try {
      issues = (JSON.parse(issuesJson || "[]") || []).filter(Boolean);
    } catch {}

    parent.subtopics.push({
      name: cName || "General",
      definition: cDef || "",
      issueCount: iCount,
      convCount: cCount,
      issues
    });
  }

  const topics = [...byParent.values()]
    .sort((a, b) => b.issueCount - a.issueCount)
    .map(p => ({
      ...p,
      subtopics: p.subtopics.sort((a, b) => b.issueCount - a.issueCount)
    }));

  const payload = { week: safeWeek, persona: safePersona, topics };
  topicsCache.set(cacheKey, { data: payload, fetchedAt: now });
  return payload;
}

async function fetchGoldSignals(week, persona) {
  const safeWeek = WEEK_RE.test(week || "") ? week : "";
  const safePersona = ALLOWED_PERSONAS.has(persona || "") ? persona : "";
  const cacheKey = `${safeWeek}|${safePersona}`;
  const now = Date.now();
  const cached = signalsCache.get(cacheKey);
  if (cached && now - cached.fetchedAt < 60_000) {
    return cached.data;
  }

  const host = normalizeHost(process.env.DATABRICKS_HOST);
  if (!host) throw new Error("DATABRICKS_HOST not set");

  const whereParts = [];
  if (safeWeek) whereParts.push(`s.week_iso = '${safeWeek}'`);
  if (safePersona) whereParts.push(`s.persona = '${safePersona}'`);
  const whereClause = whereParts.length ? `WHERE ${whereParts.join(" AND ")}` : "";

  const sql = `
    WITH sigs AS (
      SELECT
        s.week_iso,
        s.weekly_rank,
        s.persona,
        s.parent_id,
        s.parent_name,
        s.child_id,
        s.child_name,
        s.issue_count,
        s.conversation_count,
        s.signal_title,
        s.customer_need,
        s.evidence_summary,
        s.suggested_feature,
        s.suggestion_rationale,
        s.supporting_issue_ids
      FROM team_seb.gold.weekly_customer_signals s
      ${whereClause}
    ),
    joined AS (
      SELECT
        s.week_iso,
        s.weekly_rank,
        s.persona,
        s.parent_id,
        s.parent_name,
        s.child_id,
        s.child_name,
        s.issue_count,
        s.conversation_count,
        s.signal_title,
        s.customer_need,
        s.evidence_summary,
        s.suggested_feature,
        s.suggestion_rationale,
        i.issue_id,
        i.conversation_id,
        i.issue_text,
        LOWER(i.channel) AS channel,
        i.csat_score,
        COALESCE(i.customer_id, i.cardholder_id, i.company_id, i.conversation_id) AS entity_key,
        SUBSTRING(
          ARRAY_JOIN(
            TRANSFORM(i.evidence, e -> CONCAT(UPPER(COALESCE(e.role, 'TURN')), ': ', COALESCE(e.text, ''))),
            '\n\n'
          ),
          1,
          1200
        ) AS evidence_text,
        ROW_NUMBER() OVER (
          PARTITION BY s.week_iso, s.persona, s.child_id, s.signal_title
          ORDER BY i.csat_score ASC NULLS LAST, i.conversation_id
        ) AS rn
      FROM sigs s
      LEFT JOIN team_seb.gold.customer_issues i
        ON ARRAY_CONTAINS(s.supporting_issue_ids, i.issue_id)
    )
    SELECT
      week_iso,
      weekly_rank,
      persona,
      parent_name,
      child_id,
      child_name,
      issue_count,
      conversation_count,
      signal_title,
      customer_need,
      evidence_summary,
      suggested_feature,
      suggestion_rationale,
      TO_JSON(
        COLLECT_LIST(
          CASE WHEN issue_id IS NOT NULL AND rn <= 6 THEN NAMED_STRUCT(
            'issue_id', issue_id,
            'conversation_id', conversation_id,
            'issue_text', issue_text,
            'evidence_text', evidence_text,
            'entity_key', entity_key,
            'channel', channel,
            'persona', persona,
            'csat_score', csat_score,
            'week_iso', week_iso
          ) END
        )
      ) AS evidence_json
    FROM joined
    GROUP BY
      week_iso, weekly_rank, persona, parent_name, child_id, child_name,
      issue_count, conversation_count, signal_title, customer_need,
      evidence_summary, suggested_feature, suggestion_rationale
    ORDER BY weekly_rank ASC, issue_count DESC
  `;

  const token = await getAccessToken(host);
  const resp = await fetch(`${host}/api/2.0/sql/statements`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      warehouse_id: WAREHOUSE_ID,
      statement: sql,
      wait_timeout: "30s"
    })
  });

  if (!resp.ok) {
    throw new Error(`SQL API error (${resp.status}): ${await resp.text()}`);
  }
  const body = await resp.json();
  if (body.status?.state !== "SUCCEEDED") {
    throw new Error(`SQL state ${body.status?.state}: ${body.status?.error?.message || "unknown"}`);
  }

  const signals = (body.result?.data_array || []).map(row => {
    const [
      weekIso, weeklyRank, p, parentName, childId, childName,
      issueCount, convCount, signalTitle, customerNeed,
      evidenceSummary, suggestedFeature, suggestionRationale, evJson
    ] = row;
    let evidenceRows = [];
    try {
      evidenceRows = (JSON.parse(evJson || "[]") || []).filter(Boolean);
    } catch {}
    return {
      id: `gold_signal:${weekIso}:${p}:${childId || weeklyRank}`,
      week_iso: weekIso,
      weekly_rank: Number(weeklyRank || 0),
      persona: p,
      parent_name: parentName || "",
      child_name: childName || "",
      issue_count: Number(issueCount || 0),
      conversation_count: Number(convCount || 0),
      signal_title: signalTitle || childName || parentName || "Customer signal",
      customer_need: customerNeed || "",
      evidence_summary: evidenceSummary || "",
      suggested_feature: suggestedFeature || "",
      suggestion_rationale: suggestionRationale || "",
      evidence_rows: evidenceRows
    };
  });

  const payload = { week: safeWeek, persona: safePersona, signals };
  signalsCache.set(cacheKey, { data: payload, fetchedAt: now });
  return payload;
}

http.createServer(async (request, response) => {
  const parsedUrl = new URL(request.url, "http://localhost");
  const route = parsedUrl.pathname;
  if (!["GET", "HEAD"].includes(request.method)) {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }

  if (route === "/api/gold-csat" || route === "/api/gold-topics" || route === "/api/gold-signals") {
    try {
      const payload = route === "/api/gold-csat"
        ? await fetchGoldCsat()
        : route === "/api/gold-topics"
          ? await fetchGoldTopics(parsedUrl.searchParams.get("week"), parsedUrl.searchParams.get("persona"))
          : await fetchGoldSignals(parsedUrl.searchParams.get("week"), parsedUrl.searchParams.get("persona"));
      const body = Buffer.from(JSON.stringify(payload), "utf-8");
      response.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "Content-Length": body.length
      }).end(request.method === "HEAD" ? undefined : body);
    } catch (err) {
      const body = Buffer.from(JSON.stringify({ error: err.message }), "utf-8");
      response.writeHead(502, {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Length": body.length
      }).end(request.method === "HEAD" ? undefined : body);
    }
    return;
  }

  const page = pages.get(route);
  if (!page) {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Page not found");
    return;
  }
  response.writeHead(200, {
    "Content-Type": route === "/sample-call.wav" ? "audio/wav" : "text/html; charset=utf-8",
    "Content-Length": page.length
  }).end(request.method === "HEAD" ? undefined : page);
}).listen(Number(process.env.DATABRICKS_APP_PORT || process.env.PORT || 8000), "0.0.0.0");

// Netlify Edge Function: netlify/edge-functions/garmin.js
// Pulls total daily calorie burn, calorie intake, running km (7d), and latest body weight (kg)
// from the official Garmin Connect Personal API (garmin/connect-personal-api-python).

let cachedToken = "";
let cachedTokenExp = 0;
let cachedKeyHash = "";

function sanitizeGarminKey(raw) {
  let k = String(raw || "").trim();
  k = k.replace(/^["'`]+|["'`]+$/g, "").trim();
  k = k.replace(/^authorization\s*:\s*/i, "").trim();
  k = k.replace(/^(?:apikey|bearer)\s+/i, "").trim();
  k = k.replace(/^["'`]+|["'`]+$/g, "").trim();
  k = k.replace(/[\s\u200B-\u200D\uFEFF]+/g, "");
  return k;
}

function getEnvGarminKey() {
  try {
    if (typeof globalThis.Netlify?.env?.get === "function") {
      return globalThis.Netlify.env.get("GARMIN_PERSONAL_API_KEY") || "";
    }
  } catch {
    // ignore
  }
  try {
    if (typeof globalThis.Deno?.env?.get === "function") {
      return globalThis.Deno.env.get("GARMIN_PERSONAL_API_KEY") || "";
    }
  } catch {
    // ignore
  }
  return "";
}

function getJwtExpiryMs(jwt) {
  try {
    const parts = jwt.split(".");
    if (parts.length < 2) return Date.now() + 23 * 60 * 60 * 1000;
    const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded));
    if (typeof payload.exp === "number" && payload.exp > 0) {
      return payload.exp * 1000 - 5 * 60 * 1000;
    }
  } catch {
    // ignore
  }
  return Date.now() + 23 * 60 * 60 * 1000;
}

async function getAccessToken(apiKey, forceRefresh = false) {
  if (!forceRefresh && cachedToken && cachedKeyHash === apiKey && Date.now() < cachedTokenExp) {
    return { token: cachedToken };
  }
  const tokRes = await fetch(
    "https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token",
    {
      method: "POST",
      headers: {
        Authorization: `ApiKey ${apiKey}`,
        Accept: "*/*"
      }
    }
  );
  const rawText = (await tokRes.text().catch(() => "")).trim();
  if (!tokRes.ok) {
    let errorMsg = `Garmin rejected your key (code ${tokRes.status}). Make sure you pasted your Personal API Key.`;
    if (tokRes.status === 400) {
      errorMsg = "Garmin rejected the key format (code 400). Paste only the raw Personal API Key string (not the key name, and no quotes or 'ApiKey' prefix).";
    } else if (tokRes.status === 401 || tokRes.status === 403) {
      errorMsg = `Garmin unauthorized (code ${tokRes.status}). Your Personal API Key may be expired, revoked, or incomplete — generate a new one in Garmin Connect Web > Account Settings.`;
    } else if (tokRes.status >= 500) {
      errorMsg = `Garmin Personal API returned server error (code ${tokRes.status}). Try again in a moment.`;
    }
    return { error: errorMsg, detail: rawText.slice(0, 200), status: tokRes.status };
  }

  let token = "";
  if (rawText.startsWith("{")) {
    try {
      const tokJson = JSON.parse(rawText);
      token = String(tokJson.access_token || tokJson.token || "").trim();
    } catch {
      token = "";
    }
  } else {
    token = rawText.replace(/^["']|["']$/g, "").trim();
  }

  if (!token) {
    return { error: "Garmin did not return an access token.", status: 502 };
  }
  cachedToken = token;
  cachedKeyHash = apiKey;
  cachedTokenExp = getJwtExpiryMs(token);
  return { token };
}

function daysAgo(isoDate, numDays) {
  const dt = new Date(isoDate + "T12:00:00Z");
  dt.setUTCDate(dt.getUTCDate() - numDays);
  return dt.toISOString().slice(0, 10);
}

async function garminGet(path, token) {
  const res = await fetch(`https://personal.connectapi.garmin.com${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json"
    }
  });
  if (!res.ok) return { ok: false, status: res.status, data: null };
  if (res.status === 204) return { ok: true, status: 204, data: null };
  const data = await res.json().catch(() => null);
  return { ok: true, status: res.status, data };
}

function extractSummaryArray(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw.data)) return raw.data;
  if (Array.isArray(raw.dailySummaries)) return raw.dailySummaries;
  if (typeof raw === "object") return [raw];
  return [];
}

function parseSummaryCalBurn(item) {
  if (!item || typeof item !== "object") return null;
  const src = item.summary && typeof item.summary === "object" ? item.summary : item;
  const totalCal = Number(
    src.totalKilocalories ??
    src.totalCalories ??
    src.total_kilocalories ??
    src.wellnessKilocalories ??
    0
  );
  const bmrCal = Number(src.bmrKilocalories ?? src.bmrCalories ?? src.bmr_kilocalories ?? 0);
  const activeCal = Number(
    src.activeKilocalories ??
    src.activeCalories ??
    src.active_kilocalories ??
    src.wellnessActiveKilocalories ??
    0
  );
  // Prefer total daily burn (BMR + active) to match the 4,000 kcal daily cap and Burn Goal
  const combined = totalCal > 0 ? totalCal : (bmrCal + activeCal > 0 ? bmrCal + activeCal : activeCal);
  return combined > 0 && Number.isFinite(combined) ? Math.round(combined) : null;
}

function parseSummaryCalIn(item) {
  if (!item || typeof item !== "object") return null;
  const src = item.summary && typeof item.summary === "object" ? item.summary : item;
  const eaten = Number(
    src.consumedKilocalories ??
    src.caloriesConsumed ??
    src.consumedCalories ??
    src.foodCalories ??
    src.consumed_kilocalories ??
    0
  );
  return eaten > 0 && Number.isFinite(eaten) ? Math.round(eaten) : null;
}

function extractCaloriesIn(foodData) {
  if (!foodData) return null;

  const directCandidates = [
    foodData.totalCalories,
    foodData.caloriesConsumed,
    foodData.consumedCalories,
    foodData.calories,
    foodData.summary?.calories,
    foodData.summary?.totalCalories,
    foodData.totalNutrition?.calories,
    foodData.nutritionSummary?.calories,
    foodData.totals?.calories,
    foodData.data?.summary?.calories,
    foodData.data?.totalNutrition?.calories,
    foodData.data?.totalCalories
  ];
  for (const val of directCandidates) {
    const n = Number(val);
    if (Number.isFinite(n) && n > 0) return Math.round(n);
  }

  const meals = Array.isArray(foodData)
    ? foodData
    : (
        foodData.mealLogs ||
        foodData.meals ||
        foodData.foodLogs ||
        foodData.loggedFoods ||
        foodData.entries ||
        foodData.items ||
        foodData.data?.mealLogs ||
        foodData.data?.meals ||
        foodData.data?.foodLogs ||
        (Array.isArray(foodData.data) ? foodData.data : [])
      );

  if (!Array.isArray(meals) || !meals.length) return null;

  let total = 0;
  for (const entry of meals) {
    if (!entry || typeof entry !== "object") continue;
    const direct = Number(
      entry.calories ??
      entry.totalCalories ??
      entry.kilocalories ??
      entry.kcal ??
      entry.nutrients?.calories ??
      entry.nutrition?.calories ??
      0
    );
    if (Number.isFinite(direct) && direct > 0) {
      total += direct;
      continue;
    }
    const subItems = entry.foodItems || entry.items || entry.foods || entry.entries || [];
    if (Array.isArray(subItems)) {
      for (const sub of subItems) {
        const c = Number(
          sub?.calories ??
          sub?.kilocalories ??
          sub?.kcal ??
          sub?.nutrients?.calories ??
          sub?.nutrition?.calories ??
          0
        );
        if (Number.isFinite(c) && c > 0) total += c;
      }
    }
  }
  return total > 0 ? Math.round(total) : null;
}

function normalizeWeightToKg(rawVal, unitKey) {
  const n = Number(rawVal || 0);
  if (!Number.isFinite(n) || n <= 0) return null;
  if (typeof unitKey === "string" && unitKey.toLowerCase().includes("lb") && n < 1000) {
    return Number((n * 0.45359237).toFixed(1));
  }
  // Garmin stores scale weight in grams (e.g. 78400 -> 78.4 kg)
  return n > 500 ? Number((n / 1000).toFixed(1)) : Number(n.toFixed(1));
}

function extractWeightKg(weightData) {
  if (!weightData) return null;
  const list = Array.isArray(weightData)
    ? weightData
    : (
        weightData.dailyWeightSummaries ||
        weightData.dateWeightList ||
        weightData.weightSummaries ||
        weightData.data ||
        []
      );

  if (Array.isArray(list) && list.length) {
    for (let i = list.length - 1; i >= 0; i--) {
      const row = list[i];
      if (!row || typeof row !== "object") continue;
      const metrics = Array.isArray(row.allWeightMetrics) ? row.allWeightMetrics : [];
      const latestMetric = metrics.length ? metrics[metrics.length - 1] : null;
      const candidates = [
        row.latestWeight,
        latestMetric,
        metrics[0],
        row
      ];
      for (const c of candidates) {
        if (!c || typeof c !== "object") continue;
        const kg = normalizeWeightToKg(
          c.weight ?? c.weightInGrams ?? c.maxWeight ?? c.minWeight,
          c.unitKey
        );
        if (kg !== null) return kg;
      }
    }
  }

  const fallbacks = [
    [weightData.latestWeight?.weight, weightData.latestWeight?.unitKey],
    [weightData.previousDateWeight?.weight, weightData.previousDateWeight?.unitKey],
    [weightData.totalAverage?.weight, weightData.totalAverage?.unitKey],
    [weightData.weight, weightData.unitKey]
  ];
  for (const [val, unit] of fallbacks) {
    const kg = normalizeWeightToKg(val, unit);
    if (kg !== null) return kg;
  }
  return null;
}

function extractRunningKmByDate(activitiesRaw) {
  const list = Array.isArray(activitiesRaw)
    ? activitiesRaw
    : (activitiesRaw?.activities || activitiesRaw?.activityList || activitiesRaw?.data || []);
  const byDate = {};
  if (!Array.isArray(list)) return byDate;

  for (const act of list) {
    if (!act || typeof act !== "object") continue;
    const typeKey = String(
      act.activityType?.typeKey ??
      act.activityTypeDTO?.typeKey ??
      act.activityType ??
      act.sportType ??
      ""
    ).toLowerCase();
    const isRun =
      typeKey.includes("run") ||
      typeKey.includes("jog") ||
      typeKey.includes("treadmill") ||
      typeKey.includes("trail") ||
      typeKey.includes("track");
    if (!isRun) continue;

    const meters = Number(act.distance ?? act.distanceInMeters ?? act.totalDistance ?? 0);
    if (!Number.isFinite(meters) || meters <= 0) continue;

    const dateStr = String(
      act.startTimeLocal ??
      act.beginTimestampLocal ??
      act.startTimeGMT ??
      act.calendarDate ??
      ""
    ).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) continue;

    byDate[dateStr] = Number(((byDate[dateStr] || 0) + meters / 1000).toFixed(2));
  }

  for (const k of Object.keys(byDate)) {
    byDate[k] = Number(byDate[k].toFixed(1));
  }
  return byDate;
}

export default async (req) => {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, x-garmin-key",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS"
  };

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers });
  }

  try {
    const url = new URL(req.url);
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const apiKey = sanitizeGarminKey(
      req.headers.get("x-garmin-key") ||
      body.apiKey ||
      getEnvGarminKey()
    );

    if (!apiKey) {
      return new Response(
        JSON.stringify({ ok: false, error: "No Garmin key saved yet. Paste your Personal API Key in Setup first." }),
        { status: 400, headers }
      );
    }

    const date = (url.searchParams.get("date") || body.date || new Date().toISOString().slice(0, 10)).slice(0, 10);
    const from6 = daysAgo(date, 6);
    const from90 = daysAgo(date, 90);

    let tok = await getAccessToken(apiKey, false);
    if (tok.error) {
      return new Response(
        JSON.stringify({ ok: false, error: tok.error, detail: tok.detail }),
        { status: 502, headers }
      );
    }

    // 1. Official v2 Daily Summaries (7-day window so today + recent burn are fetched)
    let sumRes = await garminGet(`/usersummary-service/v2/dailysummaries?startDate=${from6}&endDate=${date}`, tok.token);
    if (sumRes.status === 401) {
      tok = await getAccessToken(apiKey, true);
      if (tok.error) return new Response(JSON.stringify({ ok: false, error: tok.error }), { status: 502, headers });
      sumRes = await garminGet(`/usersummary-service/v2/dailysummaries?startDate=${from6}&endDate=${date}`, tok.token);
    }

    // 2. Parallel fetch: Weight (90d), Nutrition food logs (today), Running Activities (7d)
    const [weightRangeRes, foodRes, activitiesRes] = await Promise.all([
      garminGet(`/weight-service/weight/range/${from90}/${date}?includeAll=true`, tok.token),
      garminGet(`/nutrition-service/food/logs/${date}`, tok.token),
      garminGet(`/activitylist-service/activities/search/activities?start=0&limit=30&startDate=${from6}&endDate=${date}`, tok.token)
    ]);

    // Extract daily summaries by calendar date
    const summaries = sumRes.ok ? extractSummaryArray(sumRes.data) : [];
    const recentCalBurn = {};
    let todaySummary = null;

    for (const s of summaries) {
      const sDate = String(s?.calendarDate ?? s?.summaryDate ?? s?.date ?? "").slice(0, 10);
      const b = parseSummaryCalBurn(s);
      if (/^\d{4}-\d{2}-\d{2}$/.test(sDate) && b !== null) {
        recentCalBurn[sDate] = b;
      }
      if (sDate === date) {
        todaySummary = s;
      }
    }
    if (!todaySummary && summaries.length === 1) {
      todaySummary = summaries[0];
    }

    // Fallback to single-day legacy endpoint if today's summary was missing
    if (!todaySummary) {
      const legacySum = await garminGet(`/usersummary-service/usersummary/daily?calendarDate=${date}`, tok.token);
      if (legacySum.ok && legacySum.data) {
        todaySummary = extractSummaryArray(legacySum.data)[0] || legacySum.data;
      }
    }

    const calBurn = parseSummaryCalBurn(todaySummary);
    let calIn = parseSummaryCalIn(todaySummary);
    if (calIn === null && foodRes.ok && foodRes.data) {
      calIn = extractCaloriesIn(foodRes.data);
    }

    // Running km from actual running activities (7-day map + today)
    const recentRunKm = activitiesRes.ok ? extractRunningKmByDate(activitiesRes.data) : {};
    const km = recentRunKm[date] ?? null;

    // Body weight (kg): 90d weigh-ins -> fallback to user profile weight
    let kg = weightRangeRes.ok ? extractWeightKg(weightRangeRes.data) : null;
    if (kg === null) {
      const profileRes = await garminGet("/userprofile-service/userprofile/settings", tok.token);
      if (profileRes.ok && profileRes.data) {
        kg = normalizeWeightToKg(
          profileRes.data?.userData?.weight ?? profileRes.data?.weight,
          profileRes.data?.userData?.measurementSystem
        );
      }
    }

    return new Response(
      JSON.stringify({
        ok: true,
        date,
        calBurn,
        calIn,
        km,
        kg,
        recentRunKm,
        recentCalBurn,
        statusCodes: {
          summary: sumRes.status,
          weight: weightRangeRes.status,
          nutrition: foodRes.status,
          activities: activitiesRes.status
        }
      }),
      { status: 200, headers }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: err?.message || "Server error while reaching Garmin." }),
      { status: 500, headers }
    );
  }
};

export const config = {
  path: "/api/garmin"
};

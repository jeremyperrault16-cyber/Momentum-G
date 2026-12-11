// Netlify Edge Function: netlify/edge-functions/garmin.js (Momentum 1.3)
// Manual-sync Garmin Connect Personal API proxy:
// - Extracts Active Calories (activeKilocalories with total-bmr & activity fallbacks)
// - Sorts all 90d weigh-ins chronologically descending to always return the newest body weight
// - Extracts Calories In (daily summary + nutrition food logs) & 7d Running km
// - Returns a safe, secret-free diagnostic `debug` object for Setup's Sync Details panel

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
  if (Array.isArray(raw.summaries)) return raw.summaries;
  if (typeof raw === "object") return [raw];
  return [];
}

function unwrapSummaryObj(item) {
  if (!item || typeof item !== "object") return null;
  if (item.summary && typeof item.summary === "object") return item.summary;
  if (item.dailySummary && typeof item.dailySummary === "object") return item.dailySummary;
  return item;
}

function parseSummaryCalories(item) {
  const src = unwrapSummaryObj(item);
  if (!src) {
    return { activeCal: null, totalCal: null, bmrCal: null, calIn: null, summaryKeys: [] };
  }

  const pickNum = (...vals) => {
    for (const v of vals) {
      if (v === null || v === undefined || v === "") continue;
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) return Math.round(n);
    }
    return null;
  };

  const activeDirect = pickNum(
    src.activeKilocalories,
    src.activeCalories,
    src.wellnessActiveKilocalories,
    src.active_kilocalories,
    src.activityKilocalories,
    src.activeBurnKilocalories
  );
  const totalCal = pickNum(
    src.totalKilocalories,
    src.totalCalories,
    src.wellnessKilocalories,
    src.burnedKilocalories,
    src.total_kilocalories
  );
  const bmrCal = pickNum(
    src.bmrKilocalories,
    src.bmrCalories,
    src.bmr_kilocalories
  );
  const calIn = pickNum(
    src.consumedKilocalories,
    src.caloriesConsumed,
    src.consumedCalories,
    src.foodCalories,
    src.consumed_kilocalories
  );

  // If Garmin omitted activeKilocalories directly, derive from total - BMR when valid
  let activeCal = activeDirect;
  if (activeCal === null && totalCal !== null && bmrCal !== null && totalCal > bmrCal) {
    activeCal = Math.round(totalCal - bmrCal);
  }

  return {
    activeCal,
    totalCal,
    bmrCal,
    calIn,
    summaryKeys: Object.keys(src).slice(0, 24)
  };
}

function extractActivityCaloriesForDate(activitiesRaw, wellnessRaw, targetDate) {
  let fromActivities = 0;
  const actList = Array.isArray(activitiesRaw)
    ? activitiesRaw
    : (activitiesRaw?.activities || activitiesRaw?.activityList || activitiesRaw?.data || []);

  if (Array.isArray(actList)) {
    for (const act of actList) {
      if (!act || typeof act !== "object") continue;
      const dateStr = String(
        act.startTimeLocal ??
        act.beginTimestampLocal ??
        act.startTimeGMT ??
        act.calendarDate ??
        ""
      ).slice(0, 10);
      if (dateStr !== targetDate) continue;
      const c = Number(act.calories ?? act.activeKilocalories ?? act.kilocalories ?? 0);
      if (Number.isFinite(c) && c > 0) fromActivities += c;
    }
  }

  let fromWellness = 0;
  const wList = Array.isArray(wellnessRaw)
    ? wellnessRaw
    : (wellnessRaw?.data || wellnessRaw?.activitySummaries || wellnessRaw?.summaries || []);
  if (Array.isArray(wList)) {
    for (const w of wList) {
      if (!w || typeof w !== "object") continue;
      const c = Number(w.activeKilocalories ?? w.calories ?? w.kilocalories ?? 0);
      if (Number.isFinite(c) && c > 0) fromWellness += c;
    }
  }

  const best = Math.max(Math.round(fromActivities), Math.round(fromWellness));
  return best > 0 ? best : null;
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

function parseTimestampMs(raw) {
  if (raw === null || raw === undefined || raw === "") return 0;
  if (typeof raw === "number" && Number.isFinite(raw)) {
    // Handle seconds vs milliseconds epoch
    if (raw > 1e12) return raw;
    if (raw > 1e9) return raw * 1000;
    return raw;
  }
  const str = String(raw).trim();
  if (/^\d{10,13}$/.test(str)) {
    const num = Number(str);
    return num > 1e12 ? num : num * 1000;
  }
  const parsed = Date.parse(str.length === 10 ? `${str}T12:00:00Z` : str);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatDateLabel(tsMs, fallbackDate) {
  if (fallbackDate && /^\d{4}-\d{2}-\d{2}/.test(String(fallbackDate))) {
    return String(fallbackDate).slice(0, 10);
  }
  if (tsMs > 0) {
    try {
      return new Date(tsMs).toISOString().slice(0, 10);
    } catch {
      // ignore
    }
  }
  return null;
}

/**
 * Collects EVERY weight entry across Garmin's weight-range payload, sorts
 * chronologically descending by timestamp/date, and returns the true newest weigh-in.
 */
function extractLatestWeight(weightData) {
  if (!weightData || typeof weightData !== "object") {
    return { kg: null, date: null, sampleId: null, count: 0, source: "none" };
  }

  const entries = [];

  const pushEntry = (obj, fallbackDate, sourceTag) => {
    if (!obj || typeof obj !== "object") return;
    const rawW = obj.weight ?? obj.weightInGrams ?? obj.averageWeight ?? obj.maxWeight ?? obj.minWeight;
    const kg = normalizeWeightToKg(rawW, obj.unitKey ?? obj.unit);
    if (kg === null) return;

    const ts =
      parseTimestampMs(obj.timestampGMT) ||
      parseTimestampMs(obj.timestamp) ||
      parseTimestampMs(obj.date) ||
      parseTimestampMs(obj.calendarDate) ||
      parseTimestampMs(obj.summaryDate) ||
      parseTimestampMs(fallbackDate) ||
      0;

    const samplePk = Number(obj.samplePk || 0);
    const dateLabel = formatDateLabel(
      ts,
      obj.calendarDate ?? obj.summaryDate ?? (typeof obj.date === "string" ? obj.date : fallbackDate)
    );
    entries.push({ kg, ts, samplePk, date: dateLabel, source: sourceTag });
  };

  // 1. Top-level dateWeightList (often contains exact per-measurement timestamps)
  if (Array.isArray(weightData.dateWeightList)) {
    for (const item of weightData.dateWeightList) {
      pushEntry(item, item?.calendarDate ?? item?.date, "dateWeightList");
    }
  }

  // 2. dailyWeightSummaries / weightSummaries / data / root array
  const summaryList = Array.isArray(weightData)
    ? weightData
    : (
        weightData.dailyWeightSummaries ||
        weightData.weightSummaries ||
        weightData.data ||
        []
      );

  if (Array.isArray(summaryList)) {
    for (const row of summaryList) {
      if (!row || typeof row !== "object") continue;
      const rowDate = row.summaryDate ?? row.calendarDate ?? row.date ?? null;
      if (row.latestWeight) {
        pushEntry(row.latestWeight, rowDate, "dailyWeightSummaries.latestWeight");
      }
      if (Array.isArray(row.allWeightMetrics)) {
        for (const m of row.allWeightMetrics) {
          pushEntry(m, rowDate, "dailyWeightSummaries.allWeightMetrics");
        }
      }
      if (!row.latestWeight && (!Array.isArray(row.allWeightMetrics) || !row.allWeightMetrics.length)) {
        pushEntry(row, rowDate, "dailyWeightSummaries.row");
      }
    }
  }

  // 3. Direct latestWeight or previousDateWeight anchors
  if (weightData.latestWeight) {
    pushEntry(weightData.latestWeight, weightData.endDate, "latestWeight");
  }
  if (weightData.previousDateWeight) {
    pushEntry(weightData.previousDateWeight, weightData.previousDateWeight?.calendarDate, "previousDateWeight");
  }

  if (entries.length > 0) {
    entries.sort((a, b) => {
      if (b.ts !== a.ts) return b.ts - a.ts;
      return b.samplePk - a.samplePk;
    });
    const newest = entries[0];
    const sampleId =
      newest.samplePk > 0
        ? String(newest.samplePk)
        : newest.ts > 0
        ? String(newest.ts)
        : newest.date
        ? `${newest.date}:${newest.kg}`
        : null;
    return {
      kg: newest.kg,
      date: newest.date,
      sampleId,
      count: entries.length,
      source: newest.source
    };
  }

  // Last resort inside weight payload: totalAverage or root weight
  const avgKg = normalizeWeightToKg(weightData.totalAverage?.weight ?? weightData.weight, weightData.unitKey);
  if (avgKg !== null) {
    return { kg: avgKg, date: null, sampleId: null, count: 1, source: "totalAverage" };
  }

  return { kg: null, date: null, sampleId: null, count: 0, source: "none" };
}

function extractRunningKmByDate(activitiesRaw) {
  const list = Array.isArray(activitiesRaw)
    ? activitiesRaw
    : (activitiesRaw?.activities || activitiesRaw?.activityList || activitiesRaw?.data || []);
  const byDate = {};
  let runCount = 0;
  if (!Array.isArray(list)) return { byDate, runCount };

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

    runCount += 1;
    byDate[dateStr] = Number(((byDate[dateStr] || 0) + meters / 1000).toFixed(2));
  }

  for (const k of Object.keys(byDate)) {
    byDate[k] = Number(byDate[k].toFixed(1));
  }
  return { byDate, runCount };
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

    // 1. Official v2 Daily Summary for today specifically (retry token on 401)
    let sumRes = await garminGet(`/usersummary-service/v2/dailysummaries?startDate=${date}&endDate=${date}`, tok.token);
    if (sumRes.status === 401) {
      tok = await getAccessToken(apiKey, true);
      if (tok.error) return new Response(JSON.stringify({ ok: false, error: tok.error }), { status: 502, headers });
      sumRes = await garminGet(`/usersummary-service/v2/dailysummaries?startDate=${date}&endDate=${date}`, tok.token);
    }

    // 2. Parallel fetch: Weight (90d), Nutrition food logs (today), Activities (7d), Wellness Activity Summaries (today)
    const [weightRangeRes, foodRes, activitiesRes, wellnessActRes] = await Promise.all([
      garminGet(`/weight-service/weight/range/${from90}/${date}?includeAll=true`, tok.token),
      garminGet(`/nutrition-service/food/logs/${date}`, tok.token),
      garminGet(`/activitylist-service/activities/search/activities?start=0&limit=30&startDate=${from6}&endDate=${date}`, tok.token),
      garminGet(`/wellnessactivity-service/activity/summary/range/${date}/${date}`, tok.token)
    ]);

    // Locate today's summary object
    const summaries = sumRes.ok ? extractSummaryArray(sumRes.data) : [];
    let todaySummary =
      summaries.find((s) => {
        const d = String(s?.calendarDate ?? s?.summaryDate ?? s?.date ?? "").slice(0, 10);
        return d === date;
      }) || (summaries.length === 1 ? summaries[0] : summaries[summaries.length - 1] || null);

    let parsedSummary = parseSummaryCalories(todaySummary);
    let legacySummaryStatus = null;

    // Fallback to legacy daily summary endpoint if v2 summary had no active calories
    if (parsedSummary.activeCal === null) {
      const legacySum = await garminGet(`/usersummary-service/usersummary/daily?calendarDate=${date}`, tok.token);
      legacySummaryStatus = legacySum.status;
      if (legacySum.ok && legacySum.data) {
        const legacyItem = extractSummaryArray(legacySum.data)[0] || legacySum.data;
        const parsedLegacy = parseSummaryCalories(legacyItem);
        if (parsedLegacy.activeCal !== null) {
          todaySummary = legacyItem;
          parsedSummary = parsedLegacy;
        } else if (!todaySummary) {
          todaySummary = legacyItem;
          parsedSummary = parsedLegacy;
        }
      }
    }

    // Activity calories fallback for today
    const activityCaloriesToday = extractActivityCaloriesForDate(
      activitiesRes.ok ? activitiesRes.data : null,
      wellnessActRes.ok ? wellnessActRes.data : null,
      date
    );

    let calBurn = null;
    let activeCalSource = "none";
    if (parsedSummary.activeCal !== null && parsedSummary.activeCal > 0) {
      calBurn = parsedSummary.activeCal;
      activeCalSource = legacySummaryStatus === 200 ? "legacyDailySummary.activeKilocalories" : "v2DailySummary.activeKilocalories";
    } else if (activityCaloriesToday !== null && activityCaloriesToday > 0) {
      calBurn = activityCaloriesToday;
      activeCalSource = "todayActivitiesFallback";
    }

    // Total daily calories spent (BMR + active — NOT active-only) for the Calories In vs Spent comparison ring
    let calTotalBurn = null;
    if (parsedSummary.totalCal !== null && parsedSummary.totalCal > 0) {
      calTotalBurn = parsedSummary.totalCal;
    } else if (
      parsedSummary.bmrCal !== null &&
      parsedSummary.bmrCal > 0 &&
      (calBurn ?? 0) >= 0
    ) {
      calTotalBurn = Math.round(parsedSummary.bmrCal + (calBurn ?? 0));
    }

    // Calories In
    let calIn = parsedSummary.calIn;
    if (calIn === null && foodRes.ok && foodRes.data) {
      calIn = extractCaloriesIn(foodRes.data);
    }

    // Running km (7d map + today)
    const { byDate: recentRunKm, runCount: runActivitiesCount } = activitiesRes.ok
      ? extractRunningKmByDate(activitiesRes.data)
      : { byDate: {}, runCount: 0 };
    const km = recentRunKm[date] ?? null;

    // Body weight (kg): chronologically newest entry across 90d weigh-ins -> profile fallback
    let weightResult = weightRangeRes.ok
      ? extractLatestWeight(weightRangeRes.data)
      : { kg: null, date: null, sampleId: null, count: 0, source: "none" };

    if (weightResult.kg === null) {
      const profileRes = await garminGet("/userprofile-service/userprofile/settings", tok.token);
      if (profileRes.ok && profileRes.data) {
        const profKg = normalizeWeightToKg(
          profileRes.data?.userData?.weight ?? profileRes.data?.weight,
          profileRes.data?.userData?.measurementSystem
        );
        if (profKg !== null) {
          weightResult = { kg: profKg, date: null, sampleId: null, count: 1, source: "userprofile.settings" };
        }
      }
    }

    const summaryDate = todaySummary
      ? String(todaySummary.calendarDate ?? todaySummary.summaryDate ?? todaySummary.date ?? "").slice(0, 10) || null
      : null;

    return new Response(
      JSON.stringify({
        ok: true,
        date,
        calBurn,
        calTotalBurn,
        calIn,
        km,
        kg: weightResult.kg,
        weightDate: weightResult.date,
        weightSampleId: weightResult.sampleId,
        weightSource: weightResult.source,
        recentRunKm,
        debug: {
          date,
          statusCodes: {
            summary: sumRes.status,
            legacySummary: legacySummaryStatus,
            weight: weightRangeRes.status,
            nutrition: foodRes.status,
            activities: activitiesRes.status,
            wellnessActivities: wellnessActRes.status
          },
          activeCalSource,
          activeKilocalories: parsedSummary.activeCal,
          totalKilocalories: parsedSummary.totalCal,
          bmrKilocalories: parsedSummary.bmrCal,
          activityCaloriesToday,
          summaryDate,
          summaryKeys: parsedSummary.summaryKeys,
          latestWeightKg: weightResult.kg,
          latestWeightDate: weightResult.date,
          latestWeightSampleId: weightResult.sampleId,
          weightEntriesFound: weightResult.count,
          weightSource: weightResult.source,
          foodCalories: calIn,
          runKmToday: km,
          runActivitiesCount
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

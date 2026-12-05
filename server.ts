import express from 'express';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const rootDir = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    return null;
  }
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const BILINGUAL_TEXT = {
  type: Type.OBJECT,
  properties: {
    en: { type: Type.STRING },
    fr: { type: Type.STRING },
  },
  required: ['en', 'fr'],
};

const BUILDING_BLUEPRINT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING, description: 'URL-safe lowercase slug for the building' },
    name: BILINGUAL_TEXT,
    city: BILINGUAL_TEXT,
    country: BILINGUAL_TEXT,
    yearRange: { type: Type.STRING, description: 'Concise construction span, e.g. "532–537 AD" or "1882–Present"' },
    completionYear: { type: Type.STRING, description: 'Short completion or iconic year, e.g. "537 AD" or "1931"' },
    architecturalStyle: BILINGUAL_TEXT,
    heightMeters: { type: Type.NUMBER, description: 'Real whole-meter height of the building (10 to 850)' },
    widthMeters: { type: Type.NUMBER, description: 'Real whole-meter footprint width along X (15 to 450)' },
    depthMeters: { type: Type.NUMBER, description: 'Real whole-meter footprint depth along Z (15 to 450)' },
    archetype: {
      type: Type.STRING,
      enum: [
        'amphitheatre',
        'mausoleum_dome',
        'classical_temple',
        'gothic_cathedral',
        'stepped_pyramid',
        'skyscraper_tower',
        'pagoda_tiered',
        'basilica_dome',
        'suspension_bridge',
        'palace_courtyard',
        'iron_lattice_tower',
      ],
      description: 'Closest primary 3D architectural archetype for structural composition',
    },
    palette: {
      type: Type.OBJECT,
      properties: {
        primaryHex: { type: Type.STRING, description: 'Primary facade hex color like #d8cfc0' },
        secondaryHex: { type: Type.STRING, description: 'Secondary trim/stone hex color like #b9ae9c' },
        accentHex: { type: Type.STRING, description: 'Accent metal/bronze/gold hex color like #8b7348' },
        roofHex: { type: Type.STRING, description: 'Roof/dome/spire hex color like #5d6a64' },
        groundHex: { type: Type.STRING, description: 'Surrounding plaza/terrain hex color like #c9c2b6' },
        materialKind: {
          type: Type.STRING,
          enum: ['limestone', 'marble', 'sandstone', 'granite', 'brick', 'iron', 'timber', 'concrete'],
        },
        hasWaterFeature: { type: Type.BOOLEAN, description: 'True if reflecting pool, moat, or river borders the monument' },
      },
      required: ['primaryHex', 'secondaryHex', 'accentHex', 'roofHex', 'groundHex', 'materialKind', 'hasWaterFeature'],
    },
    architecture: {
      type: Type.OBJECT,
      properties: {
        plinthHeightRatio: { type: Type.NUMBER, description: '0.02 to 0.20 of total height' },
        tierCount: { type: Type.INTEGER, description: 'Number of primary vertical tiers/stories (1 to 10)' },
        bayCountX: { type: Type.INTEGER, description: 'Columns/arches along width (4 to 24)' },
        bayCountZ: { type: Type.INTEGER, description: 'Columns/arches along depth (4 to 24)' },
        hasCentralDome: { type: Type.BOOLEAN },
        domeStyle: {
          type: Type.STRING,
          enum: ['none', 'hemisphere', 'onion', 'ribbed', 'conical', 'pointed'],
        },
        domeHeightRatio: { type: Type.NUMBER, description: '0.12 to 0.42 of total height when hasCentralDome is true' },
        domeRadiusRatio: { type: Type.NUMBER, description: '0.16 to 0.44 of footprint width when hasCentralDome is true' },
        towerCount: { type: Type.INTEGER, description: '0, 1, 2, 4, or 8 flanking/corner towers or minarets' },
        towerHeightRatio: { type: Type.NUMBER, description: '0.45 to 1.0 of total height when towerCount > 0' },
        hasSpire: { type: Type.BOOLEAN },
        spireHeightRatio: { type: Type.NUMBER, description: '0.12 to 0.38 of total height when hasSpire is true' },
        hasFlyingButtresses: { type: Type.BOOLEAN },
        hasPediment: { type: Type.BOOLEAN },
        hasArches: { type: Type.BOOLEAN },
        hasCourtyard: { type: Type.BOOLEAN },
        taperRatio: { type: Type.NUMBER, description: 'Top width / base width from 0.08 (pyramid/tower) to 1.0 (box)' },
        extraParts: {
          type: Type.ARRAY,
          description: 'Up to 6 distinctive supplementary structural parts normalized to monument footprint (width=1, depth=1, height=1)',
          items: {
            type: Type.OBJECT,
            properties: {
              kind: {
                type: Type.STRING,
                enum: ['box', 'cylinder', 'dome', 'cone', 'pyramid', 'arch_gate', 'colonnade_ring', 'obelisk'],
              },
              x: { type: Type.NUMBER, description: 'Normalized X offset in [-0.7, 0.7]' },
              y: { type: Type.NUMBER, description: 'Normalized base elevation in [0.0, 0.92]' },
              z: { type: Type.NUMBER, description: 'Normalized Z offset in [-0.7, 0.7]' },
              w: { type: Type.NUMBER, description: 'Normalized width in [0.04, 0.9]' },
              h: { type: Type.NUMBER, description: 'Normalized height in [0.04, 0.7]' },
              d: { type: Type.NUMBER, description: 'Normalized depth in [0.04, 0.9]' },
              tone: { type: Type.STRING, enum: ['primary', 'secondary', 'accent', 'roof'] },
              buildStart: { type: Type.NUMBER, description: 'Construction start step in [0.5, 8.5]' },
              buildEnd: { type: Type.NUMBER, description: 'Construction end step in [1.5, 10.6]' },
            },
            required: ['kind', 'x', 'y', 'z', 'w', 'h', 'd', 'tone', 'buildStart', 'buildEnd'],
          },
        },
      },
      required: [
        'plinthHeightRatio',
        'tierCount',
        'bayCountX',
        'bayCountZ',
        'hasCentralDome',
        'domeStyle',
        'domeHeightRatio',
        'domeRadiusRatio',
        'towerCount',
        'towerHeightRatio',
        'hasSpire',
        'spireHeightRatio',
        'hasFlyingButtresses',
        'hasPediment',
        'hasArches',
        'hasCourtyard',
        'taperRatio',
        'extraParts',
      ],
    },
    stops: {
      type: Type.ARRAY,
      description: 'Exactly 8 chronological stops: Stop 1 is the design elevation drawing (step 11), Stops 2-7 are chronological construction/completion milestones rising from step 0.8 to 11.0, and Stop 8 is the Complete 3D Showcase (step 11). Titles must be concise, literal, and contain zero colons.',
      items: {
        type: Type.OBJECT,
        properties: {
          stopId: { type: Type.STRING },
          kind: { type: Type.STRING, enum: ['elevation_plate', 'construction_plate', 'hero_3d_model_finale'] },
          calibratedStep: { type: Type.NUMBER, description: '0.6 to 11.0' },
          dateLabel: BILINGUAL_TEXT,
          headline: BILINGUAL_TEXT,
          elevationSummary: BILINGUAL_TEXT,
          narrative: BILINGUAL_TEXT,
          cameraAzimuthDeg: { type: Type.NUMBER, description: 'Viewing azimuth in degrees (-180 to 180)' },
          cameraElevationDeg: { type: Type.NUMBER, description: 'Viewing elevation angle in degrees (6 to 38)' },
          cameraDistanceScale: { type: Type.NUMBER, description: 'Camera distance multiplier relative to building size (1.25 to 2.6)' },
          cameraTargetHeightRatio: { type: Type.NUMBER, description: 'Target Y ratio relative to total building height (0.12 to 0.72)' },
        },
        required: [
          'stopId',
          'kind',
          'calibratedStep',
          'dateLabel',
          'headline',
          'elevationSummary',
          'narrative',
          'cameraAzimuthDeg',
          'cameraElevationDeg',
          'cameraDistanceScale',
          'cameraTargetHeightRatio',
        ],
      },
    },
    vantages: {
      type: Type.ARRAY,
      description: 'Exactly 5 3D architectural detail vantages: index 0 is Full Elevation overview, indices 1-4 are key architectural craftsmanship details (e.g., foundations/plinth, portals/colonnade, dome/vaults, crown/spire).',
      items: {
        type: Type.OBJECT,
        properties: {
          presetId: { type: Type.STRING },
          numeral: { type: Type.STRING, description: '"0", "I", "II", "III", or "IV"' },
          label: BILINGUAL_TEXT,
          caption: BILINGUAL_TEXT,
          azimuthDeg: { type: Type.NUMBER },
          elevationDeg: { type: Type.NUMBER },
          distanceScale: { type: Type.NUMBER },
          targetHeightRatio: { type: Type.NUMBER },
          fovYDeg: { type: Type.NUMBER },
        },
        required: [
          'presetId',
          'numeral',
          'label',
          'caption',
          'azimuthDeg',
          'elevationDeg',
          'distanceScale',
          'targetHeightRatio',
          'fovYDeg',
        ],
      },
    },
  },
  required: [
    'id',
    'name',
    'city',
    'country',
    'yearRange',
    'completionYear',
    'architecturalStyle',
    'heightMeters',
    'widthMeters',
    'depthMeters',
    'archetype',
    'palette',
    'architecture',
    'stops',
    'vantages',
  ],
};

function sanitizeGeneratedSpec(raw: Record<string, any>, fallbackQuery: string) {
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Number.isFinite(v) ? v : lo));
  const cleanTitle = (s: unknown, fallback: string) => {
    const str = String(s || fallback).trim().replace(/:/g, ' —');
    return str || fallback;
  };

  const heightMeters = Math.round(clamp(Number(raw.heightMeters) || 60, 12, 850));
  const widthMeters = Math.round(clamp(Number(raw.widthMeters) || 55, 16, 450));
  const depthMeters = Math.round(clamp(Number(raw.depthMeters) || 55, 16, 450));

  const slug = String(raw.id || fallbackQuery)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'custom_monument';

  const stopsRaw = Array.isArray(raw.stops) && raw.stops.length >= 4 ? raw.stops.slice(0, 10) : [];
  const stops = stopsRaw.map((s: any, idx: number) => {
    const isFirst = idx === 0;
    const isLast = idx === stopsRaw.length - 1;
    const kind = isLast
      ? 'hero_3d_model_finale'
      : isFirst
      ? 'elevation_plate'
      : 'construction_plate';
    const step = isFirst || isLast
      ? 11.0
      : Number(clamp(Number(s.calibratedStep) || (1.0 + (idx / Math.max(1, stopsRaw.length - 2)) * 9.5), 0.55, 11.0).toFixed(2));
    return {
      stopIndex: idx + 1,
      stopNumber: idx + 1,
      stopId: String(s.stopId || `${slug}_stop_${String(idx + 1).padStart(2, '0')}`),
      kind,
      primaryPhotoId: isLast ? null : `${slug}_p${String(idx + 1).padStart(2, '0')}`,
      photoId: isLast ? null : `${slug}_p${String(idx + 1).padStart(2, '0')}`,
      calibratedStep: step,
      dateLabel: {
        en: String(s.dateLabel?.en || raw.yearRange || 'Historical').trim(),
        fr: String(s.dateLabel?.fr || s.dateLabel?.en || raw.yearRange || 'Historique').trim(),
      },
      headline: {
        en: cleanTitle(s.headline?.en, `Stage ${idx + 1}`),
        fr: cleanTitle(s.headline?.fr || s.headline?.en, `Étape ${idx + 1}`),
      },
      elevationSummary: {
        en: String(s.elevationSummary?.en || `${heightMeters} m Elevation`).trim(),
        fr: String(s.elevationSummary?.fr || s.elevationSummary?.en || `Élévation de ${heightMeters} m`).trim(),
      },
      narrative: {
        en: String(s.narrative?.en || '').trim(),
        fr: String(s.narrative?.fr || s.narrative?.en || '').trim(),
      },
      cameraAzimuthDeg: clamp(Number(s.cameraAzimuthDeg) || (idx * 34 - 38), -180, 180),
      cameraElevationDeg: clamp(Number(s.cameraElevationDeg) || (isFirst ? 8 : 16), 5, 42),
      cameraDistanceScale: clamp(Number(s.cameraDistanceScale) || (isFirst ? 2.15 : 1.75), 1.15, 2.8),
      cameraTargetHeightRatio: clamp(Number(s.cameraTargetHeightRatio) || 0.42, 0.1, 0.78),
      placard: {
        normBboxXYWH: [0.035, 0.08, 0.28, 0.34],
        surfaceTheme: isFirst || isLast ? 'light_vellum' : idx % 3 === 0 ? 'dark_plinth' : 'light_vellum',
      },
    };
  });

  const vantagesRaw = Array.isArray(raw.vantages) && raw.vantages.length >= 3 ? raw.vantages.slice(0, 5) : [];
  const numerals = ['0', 'I', 'II', 'III', 'IV'];
  const vantages = vantagesRaw.map((v: any, idx: number) => ({
    presetId: idx === 0 ? 'overview' : String(v.presetId || `detail_${idx}`),
    numeral: numerals[idx] || String(idx),
    label: {
      en: cleanTitle(v.label?.en, idx === 0 ? `Full ${heightMeters} m Elevation` : `Detail ${numerals[idx]}`),
      fr: cleanTitle(v.label?.fr || v.label?.en, idx === 0 ? `Élévation complète de ${heightMeters} m` : `Détail ${numerals[idx]}`),
    },
    caption: {
      en: String(v.caption?.en || '').trim(),
      fr: String(v.caption?.fr || v.caption?.en || '').trim(),
    },
    azimuthDeg: clamp(Number(v.azimuthDeg) || (idx === 0 ? 32 : idx * 58 - 40), -180, 180),
    elevationDeg: clamp(Number(v.elevationDeg) || (idx === 0 ? 15 : 18), 5, 45),
    distanceScale: clamp(Number(v.distanceScale) || (idx === 0 ? 2.05 : 1.05), 0.55, 2.8),
    targetHeightRatio: clamp(Number(v.targetHeightRatio) || (idx === 0 ? 0.44 : 0.2 + idx * 0.18), 0.06, 0.92),
    fovYDeg: clamp(Number(v.fovYDeg) || (idx === 0 ? 42 : 36), 30, 52),
    enableTurntable: idx === 0,
  }));

  return {
    id: slug,
    source: 'generated',
    name: {
      en: String(raw.name?.en || fallbackQuery).trim(),
      fr: String(raw.name?.fr || raw.name?.en || fallbackQuery).trim(),
    },
    city: {
      en: String(raw.city?.en || '').trim(),
      fr: String(raw.city?.fr || raw.city?.en || '').trim(),
    },
    country: {
      en: String(raw.country?.en || '').trim(),
      fr: String(raw.country?.fr || raw.country?.en || '').trim(),
    },
    yearRange: String(raw.yearRange || '').trim(),
    completionYear: String(raw.completionYear || raw.yearRange || '').trim(),
    architecturalStyle: {
      en: String(raw.architecturalStyle?.en || 'Historical Architecture').trim(),
      fr: String(raw.architecturalStyle?.fr || raw.architecturalStyle?.en || 'Architecture historique').trim(),
    },
    heightMeters,
    widthMeters,
    depthMeters,
    archetype: raw.archetype || 'basilica_dome',
    palette: {
      primaryHex: /^#[0-9a-fA-F]{6}$/.test(raw.palette?.primaryHex) ? raw.palette.primaryHex : '#d4ccc0',
      secondaryHex: /^#[0-9a-fA-F]{6}$/.test(raw.palette?.secondaryHex) ? raw.palette.secondaryHex : '#b4aa9a',
      accentHex: /^#[0-9a-fA-F]{6}$/.test(raw.palette?.accentHex) ? raw.palette.accentHex : '#7f6e52',
      roofHex: /^#[0-9a-fA-F]{6}$/.test(raw.palette?.roofHex) ? raw.palette.roofHex : '#646b67',
      groundHex: /^#[0-9a-fA-F]{6}$/.test(raw.palette?.groundHex) ? raw.palette.groundHex : '#cbc4b8',
      materialKind: raw.palette?.materialKind || 'limestone',
      hasWaterFeature: Boolean(raw.palette?.hasWaterFeature),
    },
    architecture: {
      plinthHeightRatio: clamp(Number(raw.architecture?.plinthHeightRatio) || 0.08, 0.02, 0.22),
      tierCount: Math.round(clamp(Number(raw.architecture?.tierCount) || 3, 1, 10)),
      bayCountX: Math.round(clamp(Number(raw.architecture?.bayCountX) || 8, 3, 24)),
      bayCountZ: Math.round(clamp(Number(raw.architecture?.bayCountZ) || 8, 3, 24)),
      hasCentralDome: Boolean(raw.architecture?.hasCentralDome),
      domeStyle: raw.architecture?.domeStyle || 'none',
      domeHeightRatio: clamp(Number(raw.architecture?.domeHeightRatio) || 0.24, 0.1, 0.45),
      domeRadiusRatio: clamp(Number(raw.architecture?.domeRadiusRatio) || 0.28, 0.12, 0.48),
      towerCount: Math.round(clamp(Number(raw.architecture?.towerCount) || 0, 0, 8)),
      towerHeightRatio: clamp(Number(raw.architecture?.towerHeightRatio) || 0.78, 0.35, 1.0),
      hasSpire: Boolean(raw.architecture?.hasSpire),
      spireHeightRatio: clamp(Number(raw.architecture?.spireHeightRatio) || 0.22, 0.08, 0.42),
      hasFlyingButtresses: Boolean(raw.architecture?.hasFlyingButtresses),
      hasPediment: Boolean(raw.architecture?.hasPediment),
      hasArches: Boolean(raw.architecture?.hasArches),
      hasCourtyard: Boolean(raw.architecture?.hasCourtyard),
      taperRatio: clamp(Number(raw.architecture?.taperRatio) || 0.85, 0.08, 1.0),
      extraParts: Array.isArray(raw.architecture?.extraParts) ? raw.architecture.extraParts.slice(0, 6) : [],
    },
    stops,
    vantages,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/building/generate', async (req, res) => {
    const rawQuery = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    if (rawQuery.length < 2 || rawQuery.length > 120) {
      res.status(400).json({ error: 'Please enter a historical building name between 2 and 120 characters.' });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to generate custom buildings.',
      });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Generate a historically accurate architectural monograph and 3D procedural construction specification for the historical building: "${rawQuery}".`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You are a senior architectural historian and museum exhibition curator. Return strictly factual, whole-meter structural dimensions, historically accurate construction chronologies, and faithful geometric blueprint parameters for the requested historical building. Write calm, literal, museum-placard prose in both English and French (2–3 sentences per stop, zero colons in titles, zero poetic filler). Use realistic muted archival material hex colors.',
          responseMimeType: 'application/json',
          responseSchema: BUILDING_BLUEPRINT_SCHEMA,
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'The model returned an empty architectural specification. Please try again.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      const spec = sanitizeGeneratedSpec(parsed, rawQuery);
      res.json({ building: spec });
    } catch (err: any) {
      const message = String(err?.message || 'Unable to generate historical building exhibition.');
      const status =
        /API_KEY_INVALID|PERMISSION_DENIED/i.test(message)
          ? 403
          : /RESOURCE_EXHAUSTED|429/i.test(message)
          ? 429
          : 500;
      console.error('[api/building/generate] Error:', err);
      res.status(status).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      root: rootDir,
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'mpa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = resolve(rootDir, 'dist');
    app.use(express.static(distDir, { index: 'index.html' }));
    app.get('*', (_req, res) => {
      const idx = resolve(distDir, 'index.html');
      if (existsSync(idx)) {
        res.sendFile(idx);
      } else {
        res.status(404).send('Not Found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Monument Archive] Listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Monument Archive] Failed to start server:', err);
  process.exit(1);
});

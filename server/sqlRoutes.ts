import type { Express, NextFunction, Response } from 'express';
import type { AuthRequest } from '../src/middleware/auth.ts';

function isFiniteNumber(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

type SqlDeps = {
  requireAuth: typeof import('../src/middleware/auth.ts').requireAuth;
  getOrCreateUser: typeof import('../src/db/users.ts').getOrCreateUser;
  listUserAeroConfigurations: typeof import('../src/db/users.ts').listUserAeroConfigurations;
  listUserVaultLedgerRecords: typeof import('../src/db/users.ts').listUserVaultLedgerRecords;
  recordVaultLedgerEntry: typeof import('../src/db/users.ts').recordVaultLedgerEntry;
  saveAeroConfiguration: typeof import('../src/db/users.ts').saveAeroConfiguration;
};

let sqlDepsPromise: Promise<SqlDeps> | null = null;

function getSqlDeps(): Promise<SqlDeps> {
  if (!sqlDepsPromise) {
    sqlDepsPromise = Promise.all([
      import('../src/middleware/auth.ts'),
      import('../src/db/users.ts'),
    ]).then(([authMod, usersMod]) => ({
      requireAuth: authMod.requireAuth,
      getOrCreateUser: usersMod.getOrCreateUser,
      listUserAeroConfigurations: usersMod.listUserAeroConfigurations,
      listUserVaultLedgerRecords: usersMod.listUserVaultLedgerRecords,
      recordVaultLedgerEntry: usersMod.recordVaultLedgerEntry,
      saveAeroConfiguration: usersMod.saveAeroConfiguration,
    }));
  }
  return sqlDepsPromise;
}

const lazyRequireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { requireAuth } = await getSqlDeps();
    return requireAuth(req, res, next);
  } catch (error) {
    console.error('Failed to initialize SQL auth middleware:', error);
    return res.status(500).json({ error: 'Authentication service unavailable' });
  }
};

export function registerCloudSqlRoutes(app: Express) {
  app.get('/api/sql/profile', lazyRequireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user?.uid;
      const email = String(req.user?.email || '').toLowerCase();
      if (!uid || !email) {
        return res.status(401).json({ error: 'Unauthorized' });
      }
      const { getOrCreateUser } = await getSqlDeps();
      const user = await getOrCreateUser(
        uid,
        email,
        typeof req.user?.name === 'string' ? req.user.name : undefined
      );
      return res.json({
        user: {
          id: user.id,
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          role: user.role,
          createdAt: user.createdAt,
        },
      });
    } catch (error: any) {
      console.error('Failed to load SQL user profile:', error);
      return res.status(500).json({ error: error?.message || 'Failed to load profile' });
    }
  });

  app.get('/api/sql/aerodynamics', lazyRequireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: 'Unauthorized' });
      const { listUserAeroConfigurations } = await getSqlDeps();
      const items = await listUserAeroConfigurations(uid);
      return res.json({ items });
    } catch (error: any) {
      console.error('Failed to fetch aerodynamics configurations:', error);
      return res.status(500).json({ error: error?.message || 'Failed to fetch aerodynamics configurations' });
    }
  });

  app.post('/api/sql/aerodynamics', lazyRequireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user?.uid;
      const email = String(req.user?.email || '').toLowerCase();
      if (!uid || !email) return res.status(401).json({ error: 'Unauthorized' });

      const {
        designName,
        chordLengthM,
        wingspanM,
        angleOfAttackDeg,
        camberPct,
        cruiseVelocityMs,
        airDensityKgM3,
        peakLiftN,
        liftToDragRatio,
      } = req.body || {};

      if (
        typeof designName !== 'string' ||
        designName.trim().length < 1 ||
        designName.trim().length > 160 ||
        !isFiniteNumber(chordLengthM, 0.05, 50) ||
        !isFiniteNumber(wingspanM, 0.1, 200) ||
        !isFiniteNumber(angleOfAttackDeg, -30, 45) ||
        !isFiniteNumber(camberPct, 0, 25) ||
        !isFiniteNumber(cruiseVelocityMs, 0.1, 2000) ||
        !isFiniteNumber(airDensityKgM3, 0.01, 20) ||
        !isFiniteNumber(peakLiftN, -1_000_000_000, 1_000_000_000) ||
        !isFiniteNumber(liftToDragRatio, -1000, 1000)
      ) {
        return res.status(400).json({ error: 'Invalid aerodynamics configuration payload.' });
      }

      const { saveAeroConfiguration } = await getSqlDeps();
      const saved = await saveAeroConfiguration(
        uid,
        email,
        {
          designName: designName.trim(),
          chordLengthM,
          wingspanM,
          angleOfAttackDeg,
          camberPct,
          cruiseVelocityMs,
          airDensityKgM3,
          peakLiftN,
          liftToDragRatio,
        },
        typeof req.user?.name === 'string' ? req.user.name : undefined
      );

      return res.status(201).json({ item: saved });
    } catch (error: any) {
      console.error('Failed to persist aerodynamics configuration:', error);
      return res.status(500).json({ error: error?.message || 'Failed to save aerodynamics configuration' });
    }
  });

  app.get('/api/sql/ledger', lazyRequireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: 'Unauthorized' });
      const { listUserVaultLedgerRecords } = await getSqlDeps();
      const items = await listUserVaultLedgerRecords(uid);
      return res.json({ items });
    } catch (error: any) {
      console.error('Failed to fetch vault ledger records:', error);
      return res.status(500).json({ error: error?.message || 'Failed to fetch vault ledger records' });
    }
  });

  app.post('/api/sql/ledger', lazyRequireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.user?.uid;
      const email = String(req.user?.email || '').toLowerCase();
      if (!uid || !email) return res.status(401).json({ error: 'Unauthorized' });

      const { referenceCode, poolSource, assetSymbol, amount, status } = req.body || {};

      if (
        typeof referenceCode !== 'string' ||
        referenceCode.trim().length < 2 ||
        referenceCode.trim().length > 128 ||
        typeof poolSource !== 'string' ||
        poolSource.trim().length < 1 ||
        poolSource.trim().length > 128 ||
        typeof assetSymbol !== 'string' ||
        assetSymbol.trim().length < 1 ||
        assetSymbol.trim().length > 24 ||
        !isFiniteNumber(amount, 0, 1_000_000_000_000) ||
        (status !== undefined && (typeof status !== 'string' || status.trim().length > 48))
      ) {
        return res.status(400).json({ error: 'Invalid vault ledger payload.' });
      }

      const { recordVaultLedgerEntry } = await getSqlDeps();
      const saved = await recordVaultLedgerEntry(
        uid,
        email,
        {
          referenceCode: referenceCode.trim(),
          poolSource: poolSource.trim(),
          assetSymbol: assetSymbol.trim().toUpperCase(),
          amount,
          status: typeof status === 'string' && status.trim() ? status.trim().toUpperCase() : 'RECORDED',
        },
        typeof req.user?.name === 'string' ? req.user.name : undefined
      );

      return res.status(201).json({ item: saved });
    } catch (error: any) {
      console.error('Failed to save vault ledger record:', error);
      return res.status(500).json({ error: error?.message || 'Failed to save vault ledger record' });
    }
  });
}

import { desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { aeroConfigurations, users, vaultLedgerRecords } from './schema.ts';

export async function getOrCreateUser(uid: string, email: string, displayName?: string) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: displayName || null,
        role: 'principal',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          ...(displayName ? { displayName } : {}),
          updatedAt: new Date(),
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getUsers() {
  try {
    return await db.select().from(users);
  } catch (error) {
    console.error('Database query failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export interface SaveAeroConfigInput {
  designName: string;
  chordLengthM: number;
  wingspanM: number;
  angleOfAttackDeg: number;
  camberPct: number;
  cruiseVelocityMs: number;
  airDensityKgM3: number;
  peakLiftN: number;
  liftToDragRatio: number;
}

export async function listUserAeroConfigurations(uid: string) {
  try {
    return await db
      .select({
        id: aeroConfigurations.id,
        designName: aeroConfigurations.designName,
        chordLengthM: aeroConfigurations.chordLengthM,
        wingspanM: aeroConfigurations.wingspanM,
        angleOfAttackDeg: aeroConfigurations.angleOfAttackDeg,
        camberPct: aeroConfigurations.camberPct,
        cruiseVelocityMs: aeroConfigurations.cruiseVelocityMs,
        airDensityKgM3: aeroConfigurations.airDensityKgM3,
        peakLiftN: aeroConfigurations.peakLiftN,
        liftToDragRatio: aeroConfigurations.liftToDragRatio,
        createdAt: aeroConfigurations.createdAt,
      })
      .from(aeroConfigurations)
      .innerJoin(users, eq(aeroConfigurations.userId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(aeroConfigurations.createdAt))
      .limit(50);
  } catch (error) {
    console.error('Failed to list aerodynamics configurations:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function saveAeroConfiguration(
  uid: string,
  email: string,
  input: SaveAeroConfigInput,
  displayName?: string
) {
  try {
    const user = await getOrCreateUser(uid, email, displayName);
    const inserted = await db
      .insert(aeroConfigurations)
      .values({
        userId: user.id,
        designName: input.designName,
        chordLengthM: input.chordLengthM,
        wingspanM: input.wingspanM,
        angleOfAttackDeg: input.angleOfAttackDeg,
        camberPct: input.camberPct,
        cruiseVelocityMs: input.cruiseVelocityMs,
        airDensityKgM3: input.airDensityKgM3,
        peakLiftN: input.peakLiftN,
        liftToDragRatio: input.liftToDragRatio,
      })
      .returning();

    return inserted[0];
  } catch (error) {
    console.error('Failed to save aerodynamics configuration:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export interface CreateVaultLedgerInput {
  referenceCode: string;
  poolSource: string;
  assetSymbol: string;
  amount: number;
  status?: string;
}

export async function listUserVaultLedgerRecords(uid: string) {
  try {
    return await db
      .select({
        id: vaultLedgerRecords.id,
        referenceCode: vaultLedgerRecords.referenceCode,
        poolSource: vaultLedgerRecords.poolSource,
        assetSymbol: vaultLedgerRecords.assetSymbol,
        amount: vaultLedgerRecords.amount,
        status: vaultLedgerRecords.status,
        createdAt: vaultLedgerRecords.createdAt,
      })
      .from(vaultLedgerRecords)
      .innerJoin(users, eq(vaultLedgerRecords.userId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(vaultLedgerRecords.createdAt))
      .limit(50);
  } catch (error) {
    console.error('Failed to list vault ledger records:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function recordVaultLedgerEntry(
  uid: string,
  email: string,
  input: CreateVaultLedgerInput,
  displayName?: string
) {
  try {
    const user = await getOrCreateUser(uid, email, displayName);
    const inserted = await db
      .insert(vaultLedgerRecords)
      .values({
        userId: user.id,
        referenceCode: input.referenceCode,
        poolSource: input.poolSource,
        assetSymbol: input.assetSymbol,
        amount: input.amount,
        status: input.status || 'RECORDED',
      })
      .onConflictDoUpdate({
        target: vaultLedgerRecords.referenceCode,
        set: {
          status: input.status || 'RECORDED',
          amount: input.amount,
        },
      })
      .returning();

    return inserted[0];
  } catch (error) {
    console.error('Failed to record vault ledger entry:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

import { relations } from 'drizzle-orm';
import {
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  role: text('role').notNull().default('principal'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const aeroConfigurations = pgTable('aero_configurations', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  designName: text('design_name').notNull(),
  chordLengthM: doublePrecision('chord_length_m').notNull(),
  wingspanM: doublePrecision('wingspan_m').notNull(),
  angleOfAttackDeg: doublePrecision('angle_of_attack_deg').notNull(),
  camberPct: doublePrecision('camber_pct').notNull(),
  cruiseVelocityMs: doublePrecision('cruise_velocity_ms').notNull(),
  airDensityKgM3: doublePrecision('air_density_kg_m3').notNull(),
  peakLiftN: doublePrecision('peak_lift_n').notNull(),
  liftToDragRatio: doublePrecision('lift_to_drag_ratio').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const vaultLedgerRecords = pgTable('vault_ledger_records', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  referenceCode: text('reference_code').notNull().unique(),
  poolSource: text('pool_source').notNull(),
  assetSymbol: text('asset_symbol').notNull(),
  amount: doublePrecision('amount').notNull(),
  status: text('status').notNull().default('RECORDED'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  aeroConfigurations: many(aeroConfigurations),
  vaultLedgerRecords: many(vaultLedgerRecords),
}));

export const aeroConfigurationsRelations = relations(aeroConfigurations, ({ one }) => ({
  author: one(users, {
    fields: [aeroConfigurations.userId],
    references: [users.id],
  }),
}));

export const vaultLedgerRecordsRelations = relations(vaultLedgerRecords, ({ one }) => ({
  owner: one(users, {
    fields: [vaultLedgerRecords.userId],
    references: [users.id],
  }),
}));

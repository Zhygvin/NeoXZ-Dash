export type ConsentStatus = 'granted' | 'denied';

export interface GoogleConsentModeV2State {
  ad_storage: ConsentStatus;
  analytics_storage: ConsentStatus;
  ad_user_data: ConsentStatus;
  ad_personalization: ConsentStatus;
  functionality_storage: ConsentStatus;
  personalization_storage: ConsentStatus;
  security_storage: ConsentStatus;
}

export interface ConsentService {
  id: string;
  templateId?: string;
  name: string;
  category: 'essential' | 'functional' | 'analytics' | 'marketing';
  description: string;
  dataProcessed: string[];
  retentionPeriod: string;
  legalBasis: 'Legitimate Interest' | 'Consent';
  isConsented: boolean;
}

export interface ConsentCategory {
  id: 'essential' | 'functional' | 'analytics' | 'marketing';
  title: string;
  description: string;
  isEssential: boolean;
  isConsented: boolean;
  services: ConsentService[];
}

export interface UsercentricsConfig {
  settingsId: string;
  companyId: string;
  companyUrl: string;
  ruleSetId?: string;
  defaultLanguage: string;
  consentMediation: boolean;
  googleConsentModeV2: boolean;
  tcfV2Enabled: boolean;
  loggerLevel: 'DEBUG' | 'WARN' | 'ERROR' | 'NONE';
  controllerId: string;
  status: 'INITIALIZED' | 'PENDING_CONSENT' | 'CONSENT_GIVEN';
  dssBond: string;
  lastSyncedAt: string;
  sdkVersion: string;
}

export interface ConsentAuditRecord {
  id: string;
  timestamp: string;
  controllerId: string;
  action: 'CONSENT_INITIALIZED' | 'FIRST_LAYER_ACCEPTED_ALL' | 'FIRST_LAYER_DENIED_ALL' | 'CUSTOM_PREFERENCES_SAVED' | 'CONSENT_RESET';
  tcfString: string;
  categoriesGranted: string[];
  dssHash: string;
  consentModeV2Summary: string;
}

export interface UsercentricsCodeSnippet {
  platform: 'android' | 'ios' | 'flutter' | 'react_web';
  title: string;
  language: string;
  code: string;
}

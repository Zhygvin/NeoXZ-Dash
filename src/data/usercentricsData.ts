import {
  UsercentricsConfig,
  GoogleConsentModeV2State,
  ConsentCategory,
  ConsentAuditRecord,
  UsercentricsCodeSnippet
} from '../types/usercentrics';

export const INITIAL_USERCENTRICS_CONFIG: UsercentricsConfig = {
  settingsId: "BKb-iFKs0aCStQ",
  companyId: "BKb-iFKs0aCStQ",
  companyUrl: "https://account.usercentrics.eu/company/BKb-iFKs0aCStQ/configurations",
  ruleSetId: "ruleset_global_compliance_v2",
  defaultLanguage: "en",
  consentMediation: true,
  googleConsentModeV2: true,
  tcfV2Enabled: true,
  loggerLevel: "DEBUG",
  controllerId: "neilbalog07@gmail.com",
  status: "CONSENT_GIVEN",
  dssBond: "0x81663091965.dss-usercentrics-cmp.bond.verified",
  lastSyncedAt: new Date().toISOString(),
  sdkVersion: "2.14.0"
};

export const INITIAL_CONSENT_MODE_V2: GoogleConsentModeV2State = {
  ad_storage: "granted",
  analytics_storage: "granted",
  ad_user_data: "granted",
  ad_personalization: "granted",
  functionality_storage: "granted",
  personalization_storage: "granted",
  security_storage: "granted"
};

export const INITIAL_CONSENT_CATEGORIES: ConsentCategory[] = [
  {
    id: "essential",
    title: "Strictly Necessary / Sovereign Security",
    description: "Required for core system operation, zero-human interceptable window handshakes, and cryptographic node verification.",
    isEssential: true,
    isConsented: true,
    services: [
      {
        id: "svc_dss_node",
        templateId: "dss_node_core",
        name: "NEOXZ Discrete Sovereign Settlement (DSS) Node",
        category: "essential",
        description: "Background handshake execution between banking/ledger gateways with zero message interception.",
        dataProcessed: ["Node IP", "Public Key Hash", "Handshake Nonce"],
        retentionPeriod: "Perpetual Sovereign Ledger",
        legalBasis: "Legitimate Interest",
        isConsented: true
      },
      {
        id: "svc_firebase_auth",
        templateId: "firebase_auth_v12",
        name: "Firebase Authentication & Sovereign Firestore",
        category: "essential",
        description: "User authentication, security rules enforcement, and session encryption.",
        dataProcessed: ["UID", "Account Email", "Access Token"],
        retentionPeriod: "Session Duration",
        legalBasis: "Legitimate Interest",
        isConsented: true
      },
      {
        id: "svc_gcp_iam",
        templateId: "gcp_iam_admin",
        name: "Google Cloud IAM (resourcemanager.projectIamAdmin)",
        category: "essential",
        description: "Sovereign policy bindings and role validations.",
        dataProcessed: ["IAM Role", "Policy Expression", "Principal Email"],
        retentionPeriod: "Organization Policy",
        legalBasis: "Legitimate Interest",
        isConsented: true
      }
    ]
  },
  {
    id: "functional",
    title: "Functional & Cloud Productivity",
    description: "Enables Google Workspace integration, document exports, automated notifications, and IDE synchronization.",
    isEssential: false,
    isConsented: true,
    services: [
      {
        id: "svc_gworkspace",
        templateId: "gworkspace_apis",
        name: "Google Workspace APIs (Drive, Sheets, Docs, Gmail)",
        category: "functional",
        description: "Seamless synchronization of spreadsheets, documents, and communication streams.",
        dataProcessed: ["Spreadsheet IDs", "Document Metadata", "Email Headers"],
        retentionPeriod: "User Controlled",
        legalBasis: "Consent",
        isConsented: true
      },
      {
        id: "svc_jotform_app",
        templateId: "jotform_ai_builder",
        name: "Jotform AI App Builder (pressneoxz)",
        category: "functional",
        description: "Autonomous no-code application deployment and form sync.",
        dataProcessed: ["Form IDs", "Webhook Payloads"],
        retentionPeriod: "Project Lifecycle",
        legalBasis: "Consent",
        isConsented: true
      },
      {
        id: "svc_netwrix",
        templateId: "netwrix_1secure",
        name: "Netwrix 1Secure Identity Monitor",
        category: "functional",
        description: "Data security and identity access governance.",
        dataProcessed: ["Audit Events", "Directory Hashes"],
        retentionPeriod: "Audit Window (90 Days)",
        legalBasis: "Consent",
        isConsented: true
      }
    ]
  },
  {
    id: "analytics",
    title: "Analytics & Telemetry Optimization",
    description: "Helps analyze platform latency, QPU quantum microwave coherence, and BigQuery BI Engine performance.",
    isEssential: false,
    isConsented: true,
    services: [
      {
        id: "svc_firebase_analytics",
        templateId: "diWdt4yLB", // Official Usercentrics Google Analytics for Firebase Template ID
        name: "Google Analytics for Firebase (Template ID: diWdt4yLB)",
        category: "analytics",
        description: "Aggregated performance analytics synchronized with Google Consent Mode v2 via Usercentrics Consent Mediation.",
        dataProcessed: ["App Instance ID", "Performance Timings", "Operating System"],
        retentionPeriod: "14 Months",
        legalBasis: "Consent",
        isConsented: true
      },
      {
        id: "svc_looker_bi_engine",
        templateId: "looker_bi_engine",
        name: "Looker Connected Sheets BI Engine Telemetry",
        category: "analytics",
        description: "In-memory query acceleration monitoring and latency tracking.",
        dataProcessed: ["Explore Query Hashes", "Execution Latencies"],
        retentionPeriod: "30 Days",
        legalBasis: "Consent",
        isConsented: true
      },
      {
        id: "svc_synthid_provenance",
        templateId: "deepmind_synthid",
        name: "DeepMind SynthID Authenticity Verifier",
        category: "analytics",
        description: "Logit tournament sampling and provenance confidence scoring for generated media.",
        dataProcessed: ["Watermark Token Counts", "Authenticity Probabilities"],
        retentionPeriod: "Asset Lifetime",
        legalBasis: "Consent",
        isConsented: true
      }
    ]
  },
  {
    id: "marketing",
    title: "Payments & Financial Rail Settlement",
    description: "Processes multi-currency merchant settlements, dynamic QR payment collection, and corporate treasury disbursements.",
    isEssential: false,
    isConsented: true,
    services: [
      {
        id: "svc_maya_pbm",
        templateId: "maya_pbm_rail",
        name: "Maya Merchant & Business PBM Rails",
        category: "marketing",
        description: "Payment clearing and corporate disbursement gateway.",
        dataProcessed: ["Transaction References", "Amount Values (PHP)"],
        retentionPeriod: "Statutory Financial Record (5 Years)",
        legalBasis: "Consent",
        isConsented: true
      },
      {
        id: "svc_hitpay_qr",
        templateId: "hitpay_qr_terminal",
        name: "HitPay QR & PayNow Terminal (neoxz-engineering-inc)",
        category: "marketing",
        description: "Dynamic QR collection and real-time customer settlement.",
        dataProcessed: ["Invoice Numbers", "Settlement Hashes"],
        retentionPeriod: "Statutory Financial Record",
        legalBasis: "Consent",
        isConsented: true
      },
      {
        id: "svc_wise_treasury",
        templateId: "wise_group_73418856",
        name: "Wise Corporate Treasury Group (73418856)",
        category: "marketing",
        description: "Cross-border multi-currency FX clearing.",
        dataProcessed: ["Treasury Group ID", "Disbursement Route"],
        retentionPeriod: "Statutory Financial Record",
        legalBasis: "Consent",
        isConsented: true
      }
    ]
  }
];

export const INITIAL_USERCENTRICS_AUDIT_LOGS: ConsentAuditRecord[] = [
  {
    id: "audit_uc_001",
    timestamp: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    controllerId: "neilbalog07@gmail.com",
    action: "FIRST_LAYER_ACCEPTED_ALL",
    tcfString: "CP0A_oAP0A_oAAkAKAENA4CsAP_AAH_AAAAAGmwAQF5gAIAEAAKAAA",
    categoriesGranted: ["essential", "functional", "analytics", "marketing"],
    dssHash: "a7b9c24e88ff102b543789ccba01e4598d7612f043e871da6c2304918e951bfa",
    consentModeV2Summary: "ad_storage: granted, analytics_storage: granted, ad_user_data: granted, ad_personalization: granted"
  },
  {
    id: "audit_uc_002",
    timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    controllerId: "neilbalog07@gmail.com",
    action: "CONSENT_INITIALIZED",
    tcfString: "CP0A_oAP0A_oAAkAKAENA4CsAP_AAH_AAAAAGmwAQF5gAIAEAAKAAA",
    categoriesGranted: ["essential"],
    dssHash: "d41d8cd98f00b204e9800998ecf8427e02b883fe4d921501c59029763024857b",
    consentModeV2Summary: "Default EEA Consent Mode v2: all denied except security_storage"
  }
];

export const USERCENTRICS_SDK_SNIPPETS: UsercentricsCodeSnippet[] = [
  {
    platform: "android",
    title: "Android (Kotlin) with Google Consent Mode v2 Consent Mediation",
    language: "kotlin",
    code: `// In your Android Application or MainActivity.kt
import com.usercentrics.sdk.*
import com.usercentrics.sdk.models.common.UsercentricsLoggerLevel

class SovereignApplication : Application() {
    override fun onCreate() {
        super.onCreate()

        // Initialize Usercentrics In-App SDK with Consent Mediation
        val options = UsercentricsOptions(
            settingsId = "BKb-iFKs0aCStQ",
            defaultLanguage = "en",
            loggerLevel = UsercentricsLoggerLevel.DEBUG,
            consentMediation = true // Automatically propagates to Google Consent Mode v2 & Firebase Analytics
        )

        Usercentrics.initialize(this, options)

        // Verify initialization readiness
        Usercentrics.isReady({ status ->
            if (status.shouldCollectConsent) {
                // Show First Layer Banner
                showFirstLayer()
            } else {
                // Apply consented states directly
                applyConsents(status.consents)
            }
        }, { error ->
            Log.e("Usercentrics", "Init error: \${error.message}")
        })
    }
}`
  },
  {
    platform: "ios",
    title: "iOS (Swift) with Google Consent Mode v2 Consent Mediation",
    language: "swift",
    code: `// In your iOS AppDelegate.swift or SceneDelegate.swift
import Usercentrics
import UsercentricsUI

@main
class AppDelegate: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        
        let options = UsercentricsOptions(
            settingsId: "BKb-iFKs0aCStQ",
            defaultLanguage: "en",
            consentMediation: true // Auto-syncs ad_storage, analytics_storage, ad_user_data, ad_personalization
        )

        UsercentricsCore.configure(options: options)

        UsercentricsCore.isReady { status in
            if status.shouldCollectConsent {
                let banner = UsercentricsBanner()
                banner.showFirstLayer(hostView: window?.rootViewController) { userResponse in
                    print("[Usercentrics] User decision recorded: \(userResponse.consents)")
                }
            }
        } failed: { error in
            print("[Usercentrics] Error: \(error.localizedDescription)")
        }

        return true
    }
}`
  },
  {
    platform: "flutter",
    title: "Flutter (Dart) Usercentrics In-App SDK",
    language: "dart",
    code: `// In main.dart
import 'package:usercentrics_sdk/usercentrics_sdk.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  Usercentrics.initialize(
    settingsId: 'BKb-iFKs0aCStQ',
    defaultLanguage: 'en',
    consentMediation: true, // Enables Google Consent Mode v2 mediation
    loggerLevel: UsercentricsLoggerLevel.debug,
  );

  final status = await Usercentrics.status;
  if (status.shouldCollectConsent) {
    final response = await Usercentrics.showFirstLayer();
    print('Consented categories: \${response?.consents}');
  }

  runApp(const SovereignApp());
}`
  },
  {
    platform: "react_web",
    title: "React / Web & PWA In-App SDK Script Tag & Window API",
    language: "typescript",
    code: `// Web & PWA Integration via Usercentrics Browser/In-App Bridge
import { useEffect } from 'react';

export function useUsercentricsCMP(settingsId: string = "BKb-iFKs0aCStQ") {
  useEffect(() => {
    // Inject Usercentrics CMP Script with Google Consent Mode v2
    const script = document.createElement('script');
    script.id = 'usercentrics-cmp';
    script.src = 'https://app.usercentrics.eu/browser-ui/latest/loader.js';
    script.setAttribute('data-settings-id', settingsId);
    script.async = true;
    document.head.appendChild(script);

    // Listen to consent update events
    const handleConsent = (event: CustomEvent) => {
      console.log("[Usercentrics Web CMP] Consent updated:", event.detail);
      // Automatically updates window.gtag('consent', 'update', ...)
    };

    window.addEventListener('UC_UI_INITIALIZED', handleConsent as EventListener);
    return () => {
      window.removeEventListener('UC_UI_INITIALIZED', handleConsent as EventListener);
    };
  }, [settingsId]);
}`
  }
];

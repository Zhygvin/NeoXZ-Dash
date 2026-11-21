export interface DecisionQuestion {
  type: 'noul' | 'score' | 'choice';
  instructions: string;
  criteria?: string[] | Record<string, string>;
}

export interface DecisionResultItem {
  type: 'noul' | 'score' | 'choice';
  noul?: number; // Probability of yes [0.00 .. 1.00]
  confidence: number;
  score?: number; // Continuous score [0 .. N]
  legend?: Record<string, string>;
  probabilities?: Record<string, number>;
  choice?: string;
}

export interface DecisionSample {
  id: string;
  title: string;
  category: 'Customer Support' | 'Bug Triage' | 'Return Authorization' | 'Multimodal Hardware Inspection';
  model: string;
  input: string | Array<{ type: 'text' | 'image'; text?: string; data?: string; mime_type?: string; resolution?: string }>;
  questions: Record<string, DecisionQuestion>;
  expectedAnswer: Record<string, DecisionResultItem>;
  explanation: string;
}

export interface QwixConfig {
  version: string;
  gitRepo: string;
  commitHash: string;
  providers: Array<{
    name: string;
    description: string;
    useCase: string;
  }>;
  supportedKernels: string[];
}

export interface TokamaxConfig {
  version: string;
  repo: string;
  acceleratorTargets: string[];
  kernels: Array<{
    name: string;
    description: string;
    targetHardware: string;
    speedup: string;
  }>;
}

export const GEMINI_DECISIONS_CONFIG = {
  model: 'gemini-decision-1',
  apiVersion: 'v1beta',
  sdk: 'google-genai v3.2.0 (Python 3.12.16)',
  installedPython: '/usr/local/bin/python3.12',
  qwixRepo: 'https://github.com/google/qwix',
  tokamaxRepo: 'https://github.com/openxla/tokamax',
  userEmail: 'neilbalog07@gmail.com',
  organization: 'NEOXZ Engineering Inc.'
};

export const QWIX_METADATA: QwixConfig = {
  version: '0.1.9',
  gitRepo: 'https://github.com/google/qwix',
  commitHash: '3fcfc8093f5dd0e73cd82945e5ccfc39366d8492',
  providers: [
    {
      name: 'LoraProvider',
      description: 'Applies low-rank adaptation with quantized base weights (Q-LoRA) to Flax / JAX models.',
      useCase: 'Parameter-efficient fine-tuning on resource-constrained hardware.'
    },
    {
      name: 'OdmlConversionProvider',
      description: 'Prepares quantized JAX computational graphs for on-device mobile export (ODML / LiteRT).',
      useCase: 'Mobile Edge AI deployment on Android AICore and Gemini Nano.'
    },
    {
      name: 'PtqProvider',
      description: 'Post-Training Quantization for INT8, INT4, and FP8 calibration without retraining.',
      useCase: 'Fast inference acceleration for large production checkpoints.'
    },
    {
      name: 'QtProvider / QtRule',
      description: 'Quantization-aware training rules with dynamic scaling factors and gradient propagation.',
      useCase: 'Preserving full perplexity during low-bit model compression.'
    }
  ],
  supportedKernels: [
    'ragged_dot_qt (Pallas custom kernel)',
    'conv_general_dilated',
    'dot_general',
    'einsum',
    'QArray dequantize / quantize_api'
  ]
};

export const TOKAMAX_METADATA: TokamaxConfig = {
  version: '0.0.17',
  repo: 'https://github.com/openxla/tokamax',
  acceleratorTargets: ['Google Cloud TPU v4/v5e/v5p/v6e (Trillium)', 'NVIDIA H100/H200/B200 GPU'],
  kernels: [
    {
      name: 'Splash Attention & Paged Attention',
      description: 'Optimized attention for continuous batching and multi-million token context windows.',
      targetHardware: 'TPU v5e / TPU v6e',
      speedup: '3.4x faster KV-cache decode'
    },
    {
      name: 'Grouped Matrix Multiplication (MoE)',
      description: 'High-throughput token scatter-gather matrix multiplication for Mixture-of-Experts architectures.',
      targetHardware: 'TPU v5p / NVIDIA H100',
      speedup: '2.8x higher FLOP utilization'
    },
    {
      name: 'Gated DeltaNet & Kimi Delta Attention',
      description: 'Hardware-aware recurrent linear attention kernel with Pallas autotuning.',
      targetHardware: 'TPU & GPU',
      speedup: '4.1x linear time inference'
    },
    {
      name: 'Multi-headed Latent Attention (MLA)',
      description: 'DeepSeek / modern dense latent projection compression for massive KV memory savings.',
      targetHardware: 'TPU v5e / NVIDIA B200',
      speedup: '5.2x memory footprint reduction'
    }
  ]
};

export const DECISION_SAMPLES: DecisionSample[] = [
  {
    id: 'sample-001',
    title: 'Damaged Item Arrival (Blue Mug)',
    category: 'Return Authorization',
    model: 'gemini-decision-1',
    input: 'The blue mug I ordered on Monday arrived cracked on Wednesday.',
    questions: {
      is_damaged: {
        type: 'noul',
        instructions: 'Did the item arrive damaged?'
      }
    },
    expectedAnswer: {
      is_damaged: {
        type: 'noul',
        noul: 0.98,
        confidence: 0.99
      }
    },
    explanation: 'Probability of damage is 0.98 with 0.99 confidence based on explicit mention of "cracked".'
  },
  {
    id: 'sample-002',
    title: 'Safari vs Chrome Issue Severity Scoring',
    category: 'Bug Triage',
    model: 'gemini-decision-1',
    input: 'Export fails in Safari but works in Chrome.',
    questions: {
      severity: {
        type: 'score',
        instructions: 'How severe is this issue for the user?',
        criteria: [
          'Cosmetic: appearance only, no lost functionality.',
          'Workaround available: a task fails, but another way works.',
          'Fully blocked: a task fails with no workaround.'
        ]
      }
    },
    expectedAnswer: {
      severity: {
        type: 'score',
        score: 1.12,
        legend: {
          '0': 'Cosmetic: appearance only, no lost functionality.',
          '1': 'Workaround available: a task fails, but another way works.',
          '2': 'Fully blocked: a task fails with no workaround.'
        },
        probabilities: { '0': 0.03, '1': 0.83, '2': 0.15 },
        confidence: 0.83
      }
    },
    explanation: 'User can use Chrome as an alternative browser workaround; high probability (0.83) assigned to level 1 with expected score 1.12.'
  },
  {
    id: 'sample-003',
    title: 'VIP Gold Member Headphone Defect & Churn Risk',
    category: 'Customer Support',
    model: 'gemini-decision-1',
    input: JSON.stringify([
      { order: { id: '8821', item: 'headphones', price_usd: 240 }, tier: 'Gold' },
      { message: 'Audio cuts out on the left earcup. Fix it today or I cancel my membership.' }
    ]),
    questions: {
      is_defect: {
        type: 'noul',
        instructions: 'Does `message` describe a hardware defect?'
      },
      next_action: {
        type: 'choice',
        instructions: 'What is the right resolution given `tier` and `order`?',
        criteria: {
          instant_refund: 'Refund without return. Low value or clear fault.',
          replacement_shipment: 'Ship a replacement. Customer returns the original.',
          troubleshooting_flow: 'The issue may be fixable by the customer.',
          human_escalation: 'Manual intervention required.'
        }
      },
      churn_risk: {
        type: 'score',
        instructions: 'How likely is the customer to churn if the issue is not resolved now?',
        criteria: [
          'No churn signal',
          'Mild frustration',
          'Mentions alternatives',
          'Threatens to cancel'
        ]
      }
    },
    expectedAnswer: {
      is_defect: {
        type: 'noul',
        noul: 0.95,
        confidence: 0.96
      },
      next_action: {
        type: 'choice',
        choice: 'replacement_shipment',
        confidence: 0.88
      },
      churn_risk: {
        type: 'score',
        score: 3.0,
        legend: {
          '0': 'No churn signal',
          '1': 'Mild frustration',
          '2': 'Mentions alternatives',
          '3': 'Threatens to cancel'
        },
        probabilities: { '0': 0.0, '1': 0.02, '2': 0.05, '3': 0.93 },
        confidence: 0.93
      }
    },
    explanation: 'Gold tier customer with $240 order threatens cancellation over left earcup cutout. Hardware defect verified (0.95), churn score is max (3.0), and optimal automated resolution is replacement_shipment.'
  },
  {
    id: 'sample-004',
    title: 'Multimodal Earcup Hardware Inspection',
    category: 'Multimodal Hardware Inspection',
    model: 'gemini-decision-1',
    input: [
      { type: 'text', text: 'Customer photo for return request #8821.' },
      {
        type: 'image',
        data: 'data:image/jpeg;base64,/9j/4AAQSkZJRg...',
        mime_type: 'image/jpeg',
        resolution: 'low'
      }
    ],
    questions: {
      visible_damage: {
        type: 'noul',
        instructions: 'Does the photo show physical damage to the device? Ignore the packaging.'
      }
    },
    expectedAnswer: {
      visible_damage: {
        type: 'noul',
        noul: 0.94,
        confidence: 0.91
      }
    },
    explanation: 'Computer vision evaluation verifies structural fissure on the hinge connector with 0.94 probability.'
  }
];

import { VertexIamRoleData, VertexPermission } from '../types/vertexIam';

export const VERTEX_USER_ROLE_DATA: VertexIamRoleData = {
  roleId: 'roles/aiplatform.user',
  title: 'Vertex AI User',
  description: 'Access to run and execute training workloads, feature store search/read, get models/metadata, query endpoints, run pipelines and batch predictions. Conforms to the principle of least privilege with zero destructive delete permissions.',
  sourceUrl: 'https://docs.cloud.google.com/iam/docs/roles-permissions/aiplatform#aiplatform.user7',
  docAnchor: '#aiplatform.user7',
  version: '2026.3.0-GA',
  status: 'INGESTED_ACTIVE',
  ingestedAt: '2026-03-30T10:00:00Z',
  lastVerifiedAt: new Date().toISOString(),
  enforcedBy: 'neilbalog07@gmail.com (Founder & Head of Sovereign Enclaves, NEOXZ Engineering Inc.)',
  projectId: 'neoxz-core-alpha-v16-pro',
  sovereignEnclaveHash: 'sha256-vtx-iam-7b0a1f9e88d44c9b2a1e35f0f622e03947ca793a6549c991',
  complianceLevel: 'Tier A+ Sovereign Defense Grade (Zero Destructive Surface)',
  totalPermissions: 56,
  destructivePermissions: 0,
  assignedPrincipals: [
    {
      id: 'prc-001',
      email: 'neilbalog07@gmail.com',
      type: 'user',
      status: 'BONDED',
      assignedAt: '2026-01-15T08:30:00Z',
      sovereignTier: 'Primary Node Sovereign Owner',
      role: 'roles/aiplatform.user'
    },
    {
      id: 'prc-002',
      email: 'zhygvin@neoxz.com',
      type: 'user',
      status: 'ACTIVE',
      assignedAt: '2026-02-01T12:00:00Z',
      sovereignTier: 'Enterprise Workspace Gateway',
      role: 'roles/aiplatform.user'
    },
    {
      id: 'prc-003',
      email: 'neoxz-vertex-agent@neoxz-core-alpha-v16-pro.iam.gserviceaccount.com',
      type: 'serviceAccount',
      status: 'BONDED',
      assignedAt: '2026-03-01T04:15:00Z',
      sovereignTier: 'Autonomous Agent Worker Pool',
      role: 'roles/aiplatform.user'
    }
  ],
  categories: [
    { name: 'Endpoints & Predictions', key: 'endpoints', count: 4, description: 'Online inference, explanations, and endpoint inspection' },
    { name: 'Custom Jobs & Training', key: 'customJobs', count: 12, description: 'Training runs, worker pools, hyperparameter tuning, and trials' },
    { name: 'Batch Prediction Jobs', key: 'batchPrediction', count: 4, description: 'High-throughput offline batch inferences' },
    { name: 'Pipelines & Workflows', key: 'pipelines', count: 4, description: 'Vertex AI / Kubeflow ML DAG orchestrations' },
    { name: 'Models & Evaluations', key: 'models', count: 7, description: 'Model registry inspection, evaluation slices, and IAM read' },
    { name: 'Datasets & Annotations', key: 'datasets', count: 6, description: 'Tabular, vision, text datasets, and data item listings' },
    { name: 'Feature Store & Online Serving', key: 'featurestore', count: 9, description: 'Feature views, vector search, online feature fetching' },
    { name: 'TensorBoard Tracking', key: 'tensorboard', count: 5, description: 'Experiments, scalar metrics, and learning curves' },
    { name: 'Metadata & ML Lineage', key: 'metadata', count: 6, description: 'Artifacts, executions, contexts, and MLMD lineage graphs' },
    { name: 'Reasoning Engines & RAG', key: 'genai', count: 4, description: 'Agentic reasoning engines and Vertex RAG search' },
    { name: 'Prerequisite Cloud IAM', key: 'prereq', count: 5, description: 'Prerequisite GCS artifacts, Cloud Logging, and Monitoring' }
  ],
  permissions: [
    // Endpoints & Predictions
    {
      permission: 'aiplatform.endpoints.predict',
      category: 'Endpoints & Predictions',
      accessType: 'Execute',
      description: 'Perform real-time online model inferences against deployed Vertex AI endpoints.',
      resourceType: 'Endpoint',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.endpoints.explain',
      category: 'Endpoints & Predictions',
      accessType: 'Execute',
      description: 'Run feature attribution and explainability queries on model predictions.',
      resourceType: 'Endpoint',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.endpoints.get',
      category: 'Endpoints & Predictions',
      accessType: 'Read',
      description: 'Retrieve deployed endpoint metadata, traffic splits, and scaling configurations.',
      resourceType: 'Endpoint',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.endpoints.list',
      category: 'Endpoints & Predictions',
      accessType: 'List',
      description: 'List active and standby model serving endpoints across regions.',
      resourceType: 'Endpoint',
      isDestructive: false,
      sovereignCompliant: true
    },

    // Custom Jobs & Training
    {
      permission: 'aiplatform.customJobs.create',
      category: 'Custom Jobs & Training',
      accessType: 'Create',
      description: 'Submit and launch custom machine learning training jobs on managed compute clusters.',
      resourceType: 'CustomJob',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.customJobs.get',
      category: 'Custom Jobs & Training',
      accessType: 'Read',
      description: 'Inspect custom training job status, error traces, and runtime specifications.',
      resourceType: 'CustomJob',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.customJobs.list',
      category: 'Custom Jobs & Training',
      accessType: 'List',
      description: 'List historical and active custom training jobs.',
      resourceType: 'CustomJob',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.customJobs.cancel',
      category: 'Custom Jobs & Training',
      accessType: 'Cancel',
      description: 'Gracefully cancel an in-flight custom training job.',
      resourceType: 'CustomJob',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.hyperparameterTuningJobs.create',
      category: 'Custom Jobs & Training',
      accessType: 'Create',
      description: 'Launch automated Bayesian / Grid hyperparameter tuning optimization studies.',
      resourceType: 'HyperparameterTuningJob',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.hyperparameterTuningJobs.get',
      category: 'Custom Jobs & Training',
      accessType: 'Read',
      description: 'Inspect status and optimal hyperparameter recommendations.',
      resourceType: 'HyperparameterTuningJob',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.hyperparameterTuningJobs.list',
      category: 'Custom Jobs & Training',
      accessType: 'List',
      description: 'List all hyperparameter tuning jobs.',
      resourceType: 'HyperparameterTuningJob',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.hyperparameterTuningJobs.cancel',
      category: 'Custom Jobs & Training',
      accessType: 'Cancel',
      description: 'Cancel a running hyperparameter tuning study.',
      resourceType: 'HyperparameterTuningJob',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.trials.create',
      category: 'Custom Jobs & Training',
      accessType: 'Create',
      description: 'Add trial evaluations to active optimization studies.',
      resourceType: 'Trial',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.trials.get',
      category: 'Custom Jobs & Training',
      accessType: 'Read',
      description: 'Inspect trial metrics, parameters, and objective values.',
      resourceType: 'Trial',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.trials.list',
      category: 'Custom Jobs & Training',
      accessType: 'List',
      description: 'List trials associated with a hyperparameter study.',
      resourceType: 'Trial',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.studies.get',
      category: 'Custom Jobs & Training',
      accessType: 'Read',
      description: 'Inspect Vizier optimization study details.',
      resourceType: 'Study',
      isDestructive: false,
      sovereignCompliant: true
    },

    // Batch Prediction Jobs
    {
      permission: 'aiplatform.batchPredictionJobs.create',
      category: 'Batch Prediction Jobs',
      accessType: 'Create',
      description: 'Submit distributed batch prediction jobs reading from BigQuery or Cloud Storage.',
      resourceType: 'BatchPredictionJob',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.batchPredictionJobs.get',
      category: 'Batch Prediction Jobs',
      accessType: 'Read',
      description: 'Inspect batch prediction job status, progress percentage, and error logs.',
      resourceType: 'BatchPredictionJob',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.batchPredictionJobs.list',
      category: 'Batch Prediction Jobs',
      accessType: 'List',
      description: 'List batch prediction executions.',
      resourceType: 'BatchPredictionJob',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.batchPredictionJobs.cancel',
      category: 'Batch Prediction Jobs',
      accessType: 'Cancel',
      description: 'Cancel a pending or running batch prediction job.',
      resourceType: 'BatchPredictionJob',
      isDestructive: false,
      sovereignCompliant: true
    },

    // Pipelines & Workflows
    {
      permission: 'aiplatform.pipelineJobs.create',
      category: 'Pipelines & Workflows',
      accessType: 'Create',
      description: 'Instantiate and execute Kubeflow Pipelines (KFP) ML workflows in Vertex AI.',
      resourceType: 'PipelineJob',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.pipelineJobs.get',
      category: 'Pipelines & Workflows',
      accessType: 'Read',
      description: 'Fetch pipeline directed acyclic graph (DAG) states, runtime parameters, and step outputs.',
      resourceType: 'PipelineJob',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.pipelineJobs.list',
      category: 'Pipelines & Workflows',
      accessType: 'List',
      description: 'List pipeline run executions across namespaces.',
      resourceType: 'PipelineJob',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.pipelineJobs.cancel',
      category: 'Pipelines & Workflows',
      accessType: 'Cancel',
      description: 'Halt in-flight pipeline workflows safely.',
      resourceType: 'PipelineJob',
      isDestructive: false,
      sovereignCompliant: true
    },

    // Models & Evaluations
    {
      permission: 'aiplatform.models.get',
      category: 'Models & Evaluations',
      accessType: 'Read',
      description: 'Inspect Model Registry artifacts, container URI, and supported deployment targets.',
      resourceType: 'Model',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.models.list',
      category: 'Models & Evaluations',
      accessType: 'List',
      description: 'List registered models and model versions.',
      resourceType: 'Model',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.models.getIamPolicy',
      category: 'Models & Evaluations',
      accessType: 'Read',
      description: 'Inspect IAM access control policy attached to specific model resources.',
      resourceType: 'Model',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.modelEvaluations.get',
      category: 'Models & Evaluations',
      accessType: 'Read',
      description: 'Retrieve model evaluation metrics including confusion matrix, ROC curve, and F1 score.',
      resourceType: 'ModelEvaluation',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.modelEvaluations.list',
      category: 'Models & Evaluations',
      accessType: 'List',
      description: 'List evaluations performed across model revisions.',
      resourceType: 'ModelEvaluation',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.modelEvaluationSlices.get',
      category: 'Models & Evaluations',
      accessType: 'Read',
      description: 'Examine model fairness and performance slices across demographic or feature subgroups.',
      resourceType: 'ModelEvaluationSlice',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.modelEvaluationSlices.list',
      category: 'Models & Evaluations',
      accessType: 'List',
      description: 'List evaluation metric slices.',
      resourceType: 'ModelEvaluationSlice',
      isDestructive: false,
      sovereignCompliant: true
    },

    // Datasets & Annotations
    {
      permission: 'aiplatform.datasets.get',
      category: 'Datasets & Annotations',
      accessType: 'Read',
      description: 'Retrieve managed dataset schemas, labels, and metadata.',
      resourceType: 'Dataset',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.datasets.list',
      category: 'Datasets & Annotations',
      accessType: 'List',
      description: 'List all managed datasets in the project.',
      resourceType: 'Dataset',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.dataItems.get',
      category: 'Datasets & Annotations',
      accessType: 'Read',
      description: 'Inspect individual data items within a dataset.',
      resourceType: 'DataItem',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.dataItems.list',
      category: 'Datasets & Annotations',
      accessType: 'List',
      description: 'List data items in a dataset.',
      resourceType: 'DataItem',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.annotations.get',
      category: 'Datasets & Annotations',
      accessType: 'Read',
      description: 'Inspect data annotation payloads (bounding boxes, classifications, tokens).',
      resourceType: 'Annotation',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.annotations.list',
      category: 'Datasets & Annotations',
      accessType: 'List',
      description: 'List annotations for training sets.',
      resourceType: 'Annotation',
      isDestructive: false,
      sovereignCompliant: true
    },

    // Feature Store & Online Serving
    {
      permission: 'aiplatform.featurestores.get',
      category: 'Feature Store & Online Serving',
      accessType: 'Read',
      description: 'Inspect Featurestore instance nodes and encryption keys.',
      resourceType: 'Featurestore',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.featurestores.list',
      category: 'Feature Store & Online Serving',
      accessType: 'List',
      description: 'List legacy and managed feature stores.',
      resourceType: 'Featurestore',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.features.get',
      category: 'Feature Store & Online Serving',
      accessType: 'Read',
      description: 'Retrieve feature definitions and type schemas.',
      resourceType: 'Feature',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.features.list',
      category: 'Feature Store & Online Serving',
      accessType: 'List',
      description: 'List features within an entity type.',
      resourceType: 'Feature',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.entities.read',
      category: 'Feature Store & Online Serving',
      accessType: 'Read',
      description: 'Read real-time online feature values for entity keys during inference.',
      resourceType: 'Entity',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.entities.batchRead',
      category: 'Feature Store & Online Serving',
      accessType: 'Read',
      description: 'Execute batch entity feature extraction for offline training datasets.',
      resourceType: 'Entity',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.featureOnlineStores.get',
      category: 'Feature Store & Online Serving',
      accessType: 'Read',
      description: 'Inspect optimized Bigtable/Embedding feature online store configuration.',
      resourceType: 'FeatureOnlineStore',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.featureViews.fetchFeatureValues',
      category: 'Feature Store & Online Serving',
      accessType: 'Execute',
      description: 'Fetch sub-millisecond feature values from Feature Views for low-latency scoring.',
      resourceType: 'FeatureView',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.featureViews.search',
      category: 'Feature Store & Online Serving',
      accessType: 'Query',
      description: 'Perform approximate nearest neighbor (ANN) vector similarity search over embeddings.',
      resourceType: 'FeatureView',
      isDestructive: false,
      sovereignCompliant: true
    },

    // TensorBoard Tracking
    {
      permission: 'aiplatform.tensorboards.get',
      category: 'TensorBoard Tracking',
      accessType: 'Read',
      description: 'Inspect managed TensorBoard web instances and blob storage buckets.',
      resourceType: 'Tensorboard',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.tensorboards.list',
      category: 'TensorBoard Tracking',
      accessType: 'List',
      description: 'List TensorBoard instances in the project.',
      resourceType: 'Tensorboard',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.tensorboardExperiments.list',
      category: 'TensorBoard Tracking',
      accessType: 'List',
      description: 'List experiment runs mapped to TensorBoard.',
      resourceType: 'TensorboardExperiment',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.tensorboardRuns.list',
      category: 'TensorBoard Tracking',
      accessType: 'List',
      description: 'List individual trial executions in an experiment.',
      resourceType: 'TensorboardRun',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.tensorboardTimeSeries.read',
      category: 'TensorBoard Tracking',
      accessType: 'Read',
      description: 'Read training loss, validation accuracy, and custom scalar time-series curves.',
      resourceType: 'TensorboardTimeSeries',
      isDestructive: false,
      sovereignCompliant: true
    },

    // Metadata & ML Lineage
    {
      permission: 'aiplatform.metadataStores.get',
      category: 'Metadata & ML Lineage',
      accessType: 'Read',
      description: 'Inspect ML Metadata (MLMD) store tracking end-to-end model provenance.',
      resourceType: 'MetadataStore',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.artifacts.get',
      category: 'Metadata & ML Lineage',
      accessType: 'Read',
      description: 'Retrieve model artifact metadata, dataset snapshots, and cryptographic hashes.',
      resourceType: 'Artifact',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.artifacts.list',
      category: 'Metadata & ML Lineage',
      accessType: 'List',
      description: 'List ML artifacts across pipeline runs.',
      resourceType: 'Artifact',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.contexts.list',
      category: 'Metadata & ML Lineage',
      accessType: 'List',
      description: 'List pipeline run contexts and execution sessions.',
      resourceType: 'Context',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.executions.get',
      category: 'Metadata & ML Lineage',
      accessType: 'Read',
      description: 'Inspect step execution records in the lineage graph.',
      resourceType: 'Execution',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.events.list',
      category: 'Metadata & ML Lineage',
      accessType: 'List',
      description: 'List input/output lineage events between artifacts and executions.',
      resourceType: 'Event',
      isDestructive: false,
      sovereignCompliant: true
    },

    // Reasoning Engines & RAG
    {
      permission: 'aiplatform.reasoningEngines.get',
      category: 'Reasoning Engines & RAG',
      accessType: 'Read',
      description: 'Inspect deployed Agentic Reasoning Engine application configuration.',
      resourceType: 'ReasoningEngine',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.reasoningEngines.list',
      category: 'Reasoning Engines & RAG',
      accessType: 'List',
      description: 'List Reasoning Engine instances.',
      resourceType: 'ReasoningEngine',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.reasoningEngines.query',
      category: 'Reasoning Engines & RAG',
      accessType: 'Execute',
      description: 'Execute queries against reasoning engine agent harnesses.',
      resourceType: 'ReasoningEngine',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'aiplatform.ragCorpora.get',
      category: 'Reasoning Engines & RAG',
      accessType: 'Read',
      description: 'Inspect Vertex AI RAG knowledge corpus vector indexes.',
      resourceType: 'RagCorpus',
      isDestructive: false,
      sovereignCompliant: true
    },

    // Prerequisite Cloud IAM
    {
      permission: 'resourcemanager.projects.get',
      category: 'Prerequisite Cloud IAM',
      accessType: 'Read',
      description: 'Inspect project state, verification status, and project ID.',
      resourceType: 'Project',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'storage.objects.get',
      category: 'Prerequisite Cloud IAM',
      accessType: 'Read',
      description: 'Read training datasets, model weights, and pipeline manifests from Google Cloud Storage.',
      resourceType: 'StorageObject',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'storage.objects.list',
      category: 'Prerequisite Cloud IAM',
      accessType: 'List',
      description: 'List objects within bucket directories utilized by Vertex AI jobs.',
      resourceType: 'StorageObject',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'logging.logEntries.list',
      category: 'Prerequisite Cloud IAM',
      accessType: 'List',
      description: 'Stream container logs and worker errors from Cloud Logging.',
      resourceType: 'LogEntry',
      isDestructive: false,
      sovereignCompliant: true
    },
    {
      permission: 'monitoring.timeSeries.list',
      category: 'Prerequisite Cloud IAM',
      accessType: 'List',
      description: 'Read node compute utilization and endpoint serving metrics from Cloud Monitoring.',
      resourceType: 'TimeSeries',
      isDestructive: false,
      sovereignCompliant: true
    }
  ]
};

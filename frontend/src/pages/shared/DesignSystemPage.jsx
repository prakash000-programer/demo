import { useState } from 'react';
import { Eye, Plus, Sparkles, Trash2, Users } from 'lucide-react';
import {
  Alert,
  Button,
  Card,
  DataTable,
  Input,
  LoadingIndicator,
  Modal,
  Select,
  StatusBadge,
  Toast,
} from '../../components/common';
import { Textarea } from '../../components/common/Textarea';
import {
  ActivityList,
  ChartContainer,
  ProgressBar,
  ReadinessStatusCard,
  SkillProficiencyIndicator,
  StatCard,
} from '../../components/dashboard';
import { PageHeader } from '../../components/layout';
import { ROUTES } from '../../utils/constants';

const PREVIEW_TABLE_COLUMNS = [
  { key: 'name', label: 'Associate (Preview)' },
  { key: 'account', label: 'Account' },
  { key: 'score', label: 'Score' },
  {
    key: 'status',
    label: 'Status',
    render: (row) => <StatusBadge status={row.status} />,
  },
];

const PREVIEW_TABLE_ROWS = [
  { id: '1', name: 'Sample Record A', account: 'Account Alpha', score: '84%', status: 'READY' },
  { id: '2', name: 'Sample Record B', account: 'Account Beta', score: '68%', status: 'NEEDS_IMPROVEMENT' },
  { id: '3', name: 'Sample Record C', account: 'Account Gamma', score: '—', status: 'INCOMPLETE' },
];

const PREVIEW_ACTIVITIES = [
  {
    id: 'a1',
    title: 'Design preview: Assessment submitted',
    description: 'Illustrative list item showing title, metadata, and timestamp alignment.',
    timestamp: 'Just now',
  },
  {
    id: 'a2',
    title: 'Design preview: Mock interview scheduled',
    description: 'No real backend events are connected in Phase 02.',
    timestamp: 'Sample',
  },
];

/**
 * Internal UI showcase for inspecting Phase 02 design tokens and reusable components.
 * All displayed values are explicitly labeled as static design previews, not real data.
 */
export function DesignSystemPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isToastOpen, setIsToastOpen] = useState(false);

  return (
    <div className="section-stack">
      <div>
        <div className="preview-banner" style={{ marginBottom: 'var(--space-4)' }}>
          <Sparkles size={15} aria-hidden="true" />
          <span>
            Design preview — All numbers, rows, and scores on this page are static UI samples,
            not live backend or user data.
          </span>
        </div>

        <PageHeader
          title="UI/UX Design System"
          description="Reusable tokens, layout patterns, form controls, feedback states, and dashboard widgets."
          breadcrumbs={[
            { label: 'Portal', to: ROUTES.LOGIN },
            { label: 'Design System' },
          ]}
          actions={
            <>
              <Button variant="outline" onClick={() => setIsToastOpen(true)}>
                Show Toast
              </Button>
              <Button leftIcon={<Plus size={16} />} onClick={() => setIsModalOpen(true)}>
                Open Modal
              </Button>
            </>
          }
        />
      </div>

      {/* Buttons */}
      <Card title="Buttons" subtitle="Primary, secondary, outline, danger, disabled, and loading states">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger" leftIcon={<Trash2 size={15} />}>
            Danger
          </Button>
          <Button variant="primary" disabled>
            Disabled
          </Button>
          <Button variant="primary" isLoading>
            Loading
          </Button>
        </div>
      </Card>

      {/* Status Badges */}
      <Card title="Status Badges" subtitle="Icon + label + semantic color for accessibility">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          <StatusBadge status="READY" />
          <StatusBadge status="NEEDS_IMPROVEMENT" />
          <StatusBadge status="INCOMPLETE" />
          <StatusBadge status="ACTIVE" />
          <StatusBadge status="PENDING" />
          <StatusBadge status="COMPLETED" />
        </div>
      </Card>

      {/* Inputs & Form Controls */}
      <Card title="Form Controls" subtitle="Accessible labels, hints, icons, and validation states">
        <div className="form-grid">
          <Input label="Text Input" placeholder="Enter associate name" required />
          <Input label="Email Input" type="email" placeholder="name@company.com" />
          <Input label="Password Input" type="password" placeholder="Enter password" />
          <Input label="Number Input" type="number" min={1} max={5} placeholder="1 - 5" />
          <Input label="Search Input" type="search" placeholder="Search skills or accounts..." />
          <Select
            label="Select Field"
            defaultValue="3"
            options={[
              { value: '1', label: '1 - Awareness' },
              { value: '2', label: '2 - Beginner' },
              { value: '3', label: '3 - Intermediate' },
              { value: '4', label: '4 - Advanced' },
              { value: '5', label: '5 - Expert' },
            ]}
          />
          <Input
            label="Error State Example"
            defaultValue="invalid@"
            error="Please enter a valid email address."
          />
          <Input
            label="Disabled Input"
            defaultValue="Read-only preview value"
            disabled
            hint="Disabled inputs remain readable."
          />
        </div>
        <div style={{ marginTop: 'var(--space-4)' }}>
          <Textarea
            label="Feedback Textarea"
            placeholder="Add qualitative evaluation notes..."
            hint="Used for trainer mock interview feedback in later phases."
          />
        </div>
      </Card>

      {/* Feedback Components */}
      <Card title="Alerts & Loading" subtitle="Inline feedback messages and progress indicator">
        <div className="section-stack" style={{ gap: 'var(--space-3)' }}>
          <Alert variant="info" title="Information">
            Backend API integration is pending team contract approval.
          </Alert>
          <Alert variant="success" title="Success">
            Sample success notification style.
          </Alert>
          <Alert variant="warning" title="Warning">
            Sample warning message highlighting a required action.
          </Alert>
          <Alert variant="error" title="Error">
            Sample error message for failed requests or validation.
          </Alert>
          <LoadingIndicator label="Loading component preview..." />
        </div>
      </Card>

      {/* Dashboard Visual Components */}
      <div>
        <h2 style={{ fontSize: 'var(--font-size-lg)', marginBottom: 'var(--space-3)' }}>
          Dashboard Visual Components (Design Preview)
        </h2>
        <div className="card-grid" style={{ marginBottom: 'var(--space-4)' }}>
          <StatCard
            label="Sample Metric A"
            value="24"
            subtitle="Design preview value"
            icon={<Users size={18} />}
          />
          <StatCard
            label="Sample Metric B"
            value="78%"
            subtitle="Design preview value"
            icon={<Eye size={18} />}
          />
          <StatCard
            label="Sample Metric C"
            value="12"
            subtitle="Design preview value"
            icon={<Plus size={18} />}
          />
        </div>

        <div className="card-grid--2" style={{ marginBottom: 'var(--space-4)' }}>
          <ReadinessStatusCard
            title="Readiness Status Card (Preview)"
            subtitle="Illustrative layout only — values come from backend later"
            status="NEEDS_IMPROVEMENT"
            readinessScore={72}
            assessmentScore={74}
            interviewScore={67}
            passMark={75}
          />
          <Card title="Progress & Skill Meters (Preview)" subtitle="Accessible bars & 1-5 scale">
            <div className="section-stack" style={{ gap: 'var(--space-4)' }}>
              <ProgressBar label="Learning Path Completion" value={64} variant="primary" />
              <ProgressBar label="Completed Topics" value={100} variant="success" />
              <SkillProficiencyIndicator skillName="Java / Spring Basics" level={3} requiredLevel={4} />
              <SkillProficiencyIndicator skillName="React & CSS3" level={4} requiredLevel={3} />
            </div>
          </Card>
        </div>

        <div className="card-grid--2">
          <ChartContainer
            title="Chart Container (Preview)"
            subtitle="Fluid responsive container reserved for real chart data"
          />
          <ActivityList
            title="Recent Activity (Preview)"
            subtitle="Sample activity feed items"
            items={PREVIEW_ACTIVITIES}
          />
        </div>
      </div>

      {/* Responsive Table */}
      <div>
        <h2 style={{ fontSize: 'var(--font-size-lg)', marginBottom: 'var(--space-3)' }}>
          Responsive Data Table (Design Preview)
        </h2>
        <DataTable
          caption="Sample records preview table"
          columns={PREVIEW_TABLE_COLUMNS}
          rows={PREVIEW_TABLE_ROWS}
          renderActions={() => (
            <Button variant="outline" size="sm" leftIcon={<Eye size={14} />}>
              View
            </Button>
          )}
        />
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Accessible Modal Preview"
        footer={
          <>
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => setIsModalOpen(false)}>
              Confirm
            </Button>
          </>
        }
      >
        <p style={{ margin: 0 }}>
          Press <strong>Escape</strong>, click outside the dialog, or use the close button to
          dismiss this modal. On smaller screens it automatically scales to stay within the
          viewport.
        </p>
      </Modal>

      <Toast
        isOpen={isToastOpen}
        variant="info"
        title="Design Preview Toast"
        message="Toast notification rendered in the bottom-right viewport region."
        onClose={() => setIsToastOpen(false)}
      />
    </div>
  );
}

import type { NoteType, WorkbookData } from '../types/notes'
import { serializeWorkbook } from '../utils/excelHelpers'

export interface NoteTemplateDef {
  id: string
  type: NoteType
  labelKey: string
  defaultTitle: string
  defaultTags: string[]
  buildContent: () => string
}

const BUDGET_WORKBOOK: WorkbookData = {
  activeSheetId: 'sheet-budget',
  sheets: [
    {
      id: 'sheet-budget',
      name: 'Budget',
      freezeHeader: true,
      colWidths: [180, 120, 120, 160],
      rows: [
        ['Category', 'Planned', 'Actual', 'Note'],
        ['Hosting', '50', '48', 'Cloud / VPS'],
        ['Domain', '15', '15', 'Annual renewal'],
        ['Tools / SaaS', '40', '35', ''],
        ['Total', '=SUM(B2:B4)', '=SUM(C2:C4)', ''],
      ],
    },
  ],
}

export const NOTE_TEMPLATES: NoteTemplateDef[] = [
  {
    id: 'meeting',
    type: 'markdown',
    labelKey: 'notesPhase3.tplMeeting',
    defaultTitle: 'Meeting Notes',
    defaultTags: ['meeting'],
    buildContent: () => [
      '# Meeting Notes',
      '',
      '- **Date:** ',
      '- **Attendees:** ',
      '',
      '## Agenda',
      '1. ',
      '',
      '## Key Decisions',
      '- ',
      '',
      '## Action Items',
      '- [ ] Owner: Task description',
    ].join('\n'),
  },
  {
    id: 'checklist',
    type: 'markdown',
    labelKey: 'notesPhase3.tplChecklist',
    defaultTitle: 'Task Checklist',
    defaultTags: ['tasks'],
    buildContent: () => [
      '# Task Checklist',
      '',
      '## Today',
      '- [ ] Priority task 1',
      '- [ ] Priority task 2',
      '',
      '## Backlog',
      '- [ ] Follow-up item',
    ].join('\n'),
  },
  {
    id: 'rfc',
    type: 'markdown',
    labelKey: 'notesPhase3.tplSpec',
    defaultTitle: 'Technical Spec',
    defaultTags: ['spec'],
    buildContent: () => [
      '# Technical Spec / RFC',
      '',
      '## Context & Problem',
      'Describe the problem and goals.',
      '',
      '## Proposed Solution',
      '- Architecture / data flow',
      '- Edge cases',
      '',
      '## Rollout & Verification',
      '- [ ] Unit tests',
      '- [ ] Production verification',
    ].join('\n'),
  },
  {
    id: 'report-doc',
    type: 'document',
    labelKey: 'notesPhase3.tplReport',
    defaultTitle: 'Project Report',
    defaultTags: ['report'],
    buildContent: () =>
      '<h1>Project Report</h1><p><strong>Author:</strong> </p><h2>Summary</h2><p>Key highlights and progress.</p><h2>Next Steps</h2><ul><li>Milestone 1</li><li>Milestone 2</li></ul>',
  },
  {
    id: 'budget-sheet',
    type: 'sheet',
    labelKey: 'notesPhase3.tplBudget',
    defaultTitle: 'Budget Tracker',
    defaultTags: ['budget'],
    buildContent: () => serializeWorkbook(BUDGET_WORKBOOK),
  },
]

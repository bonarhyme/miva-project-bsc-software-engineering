import { useEffect, useState, type ComponentProps } from 'react';
import { http, HttpResponse } from 'msw';
import { expect, fn } from 'storybook/test';

import preview from '../../.storybook/preview';
import type { PageSize } from '../types';
import DataTable from './DataTable';

type StudentRow = Record<string, unknown> & {
  id: number;
  name: string;
  email: string;
  student_id: string;
  reg_number: string;
};

const students: StudentRow[] = Array.from({ length: 20 }, (_, index) => {
  const number = index + 1;
  return {
    id: number,
    name: `Student ${String(number).padStart(2, '0')}`,
    email: `student${number}@example.com`,
    student_id: `MIVA${String(number).padStart(4, '0')}`,
    reg_number: `2024/SENG/A/${String(number).padStart(4, '0')}`,
  };
});

const columns = ['name', 'email', 'student_id', 'reg_number'];

const defaultArgs: ComponentProps<typeof DataTable> = {
  title: 'Registered Students',
  rows: students,
  columns,
  page: 0,
  pageSize: 10,
  total: students.length,
  onPageChange: () => {},
  onPageSizeChange: () => {},
};

/**
 * A paginated table for student and attendance records. Its parent owns pagination,
 * row data, and API error handling. No running backend or credentials are required.
 */
const meta = preview.meta({
  component: DataTable,
  title: 'Components/DataTable',
});

// A small simulated parent keeps the controlled pagination props in sync.
// DataTable itself deliberately does not fetch data or own pagination state.
function PaginatedExample({
  title,
  columns,
  initialPageSize,
}: {
  title: string;
  columns: string[];
  initialPageSize: PageSize;
}) {
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState<PageSize>(initialPageSize);
  const start = pageSize === 'all' ? 0 : page * pageSize;
  const rows = pageSize === 'all' ? students : students.slice(start, start + pageSize);

  return (
    <DataTable
      title={title}
      columns={columns}
      rows={rows}
      page={page}
      pageSize={pageSize}
      total={students.length}
      onPageChange={setPage}
      onPageSizeChange={(nextSize) => {
        setPageSize(nextSize);
        setPage(0);
      }}
    />
  );
}

/**
 * Demonstrates a populated dataset of exactly 20 students. All 20 are visible
 * initially; use the page-size selector to exercise working pagination.
 *
 * @summary 20 records with working client-side pagination
 */
export const TwentyItems = meta.story({
  args: { ...defaultArgs, pageSize: 'all' },
  render: (args) => (
    <PaginatedExample title={args.title} columns={args.columns} initialPageSize={args.pageSize} />
  ),
});

/**
 * Use when an API request succeeds but returns no matching records. This intentionally
 * shows the component's native “No records” row, not a transport failure.
 *
 * @summary Successful request returning zero records
 */
export const Empty = meta.story({
  args: { ...defaultArgs, rows: [], total: 0 },
});

// The request lives in a story-only parent, matching DataTable's controlled API.
// Only a rejected fetch (not an HTTP error response) activates this error state.
function NetworkErrorExample(args: ComponentProps<typeof DataTable>) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/users?limit=10&offset=0', { signal: controller.signal })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });

    return () => controller.abort();
  }, []);

  return (
    <div>
      {failed && (
        <div className="status-line error" role="alert" style={{ margin: '0 0 16px', maxWidth: 'none' }}>
          Unable to reach backend API.
        </div>
      )}
      <DataTable {...args} />
    </div>
  );
}

const rejectUsersRequest = fn(() => HttpResponse.error());

/**
 * A genuine mocked transport failure: MSW intercepts GET /users and aborts the
 * request, causing fetch to reject. The parent catches that failure and shows the
 * app's error message. No live backend is contacted.
 *
 * @summary Failed API request with an explicit error alert
 */
export const NetworkError = meta.story({
  args: { ...defaultArgs, rows: [], total: 0 },
  parameters: {
    msw: {
      handlers: [http.get('/users', rejectUsersRequest)],
    },
  },
  render: (args) => <NetworkErrorExample {...args} />,
  play: async ({ canvas }) => {
    const alert = await canvas.findByRole('alert');
    await expect(rejectUsersRequest).toHaveBeenCalled();
    await expect(alert).toHaveTextContent('Unable to reach backend API.');
    await expect(canvas.getByText('No records')).toBeVisible();
    await expect(canvas.getByText('0-0 of 0')).toBeVisible();
  },
});

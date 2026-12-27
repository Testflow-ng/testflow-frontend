import { useState } from 'react';
import { Link } from 'react-router-dom';
import { UserPlus, Users } from 'lucide-react';
import { Badge, Banner, Button, EmptyState, SearchField, SegmentedControl, useToast } from '../../../components/ui/index.js';
import DataTable from '../../../components/data/DataTable.jsx';
import AddStudentsDialog from '../../../components/everybody/AddStudentsDialog.jsx';
import Screen, { PageHeader } from '../../../components/layout/Screen.jsx';
import { wsApi } from '../api.js';
import { useStudents, useWsMutation } from '../useWorkspace.js';
import { fmtDate } from '../../admin/screens/format.js';

function StudentsScreen() {
  const [tab, setTab] = useState('students');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const toast = useToast();
  const addMut = useWsMutation((id, emails) => wsApi.addStudents(id, emails), { onError: (e) => toast.error('Could not add students', e.message) });
  const statusMut = useWsMutation((id, { studentId, status }) => wsApi.setStudentStatus(id, studentId, status), {
    onSuccess: (_d, v) => toast.success(v.status === 'suspended' ? 'Student suspended' : 'Student reinstated', v.status === 'suspended' ? 'They can no longer sign in to your site.' : 'They can sign in again.'),
    onError: (e) => toast.error('Could not update the student', e.message),
  });
  const { data, isLoading, error } = useStudents({ page, search: search || undefined, limit: 15 });

  const rows = (data?.items ?? []).map((s) => ({ ...s, id: s.id }));
  const columns = [
    { key: 'fullName', header: 'Student', render: (s) => <span><span className="font-semibold text-foreground-strong">{s.fullName}</span><span className="block text-xs text-muted">{s.email}</span></span> },
    { key: 'status', header: 'Status', render: (s) => <Badge variant={s.status === 'active' ? 'success' : s.status === 'suspended' ? 'danger' : 'warning'}>{s.status === 'active' ? 'Joined' : s.status === 'suspended' ? 'Suspended' : 'Invited'}</Badge> },
    { key: 'attempts', header: 'Exams taken', align: 'right' },
    { key: 'average', header: 'Average', align: 'right', render: (s) => (s.average != null ? <Badge variant={s.average >= 70 ? 'success' : s.average >= 50 ? 'warning' : 'danger'}>{s.average}%</Badge> : <span className="text-muted">-</span>) },
    { key: 'joinedAt', header: 'Joined', render: (s) => fmtDate(s.joinedAt) },
  ];

  return (
    <Screen width="full">
      <PageHeader title="Students" subtitle="Anyone can join your site. Suspend a student to block their sign-in." action={<Button size="sm" onClick={() => setAdding(true)} leadingIcon={<UserPlus size={15} />}>Add students</Button>} />
      <div className="mt-6"><SegmentedControl label="View" size="sm" value={tab} onValueChange={setTab} options={[{ value: 'students', label: 'Students' }, { value: 'groups', label: 'Groups' }]} /></div>
      <div className="mt-6 space-y-4">
        {tab === 'students' ? (
          <>
            {error ? <Banner variant="danger">Could not load your students. Check your connection and try again.</Banner> : null}
            <SearchField className="max-w-sm" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} onClear={() => { setSearch(''); setPage(1); }} placeholder="Search name or email" />
            <DataTable
              caption="Students"
              columns={columns}
              rows={rows}
              loading={isLoading}
              emptyMessage={search ? 'No students match that search.' : 'No students yet. Share your site link and they can create an account.'}
              rowActions={(s) => (
                <span className="flex items-center justify-end gap-1">
                  <Link to={`/workspace/students/${s.id}`}><Button size="sm" variant="ghost">See record</Button></Link>
                  {s.status === 'suspended'
                    ? <Button size="sm" variant="outline" loading={statusMut.isPending && statusMut.variables?.studentId === s.id} onClick={() => statusMut.mutate({ studentId: s.id, status: 'active' })}>Reinstate</Button>
                    : <Button size="sm" variant="ghost" loading={statusMut.isPending && statusMut.variables?.studentId === s.id} onClick={() => statusMut.mutate({ studentId: s.id, status: 'suspended' })}>Suspend</Button>}
                </span>
              )}
              server={{ page: data?.page ?? page, pageCount: Math.max(1, Math.ceil((data?.total ?? 0) / 15)), total: data?.total ?? 0, onPageChange: setPage, sort: null, onSortChange: () => {} }}
            />
          </>
        ) : (
          <EmptyState
            icon={Users}
            title="Groups are not available yet"
            description="The current API does not store student groups, so this screen does not pretend to save them. Use individual student accounts and exams for now; saved groups need a backend endpoint first."
          />
        )}
      </div>
      <AddStudentsDialog open={adding} onOpenChange={setAdding} onAdd={(emails) => addMut.mutateAsync(emails)} />
    </Screen>
  );
}

export default StudentsScreen;

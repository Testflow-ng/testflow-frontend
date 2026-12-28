import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Banner, Button, Card, Checkbox, Field, Input, Select, useToast } from '../../components/ui/index.js';
import Screen, { PageHeader } from '../../components/layout/Screen.jsx';
import { useAuth } from '../auth/useAuth.js';
import { authApi } from '../auth/api.js';
import { useSubjects } from '../subjects/useSubjects.js';
import { subjectsApi } from '../subjects/api.js';
import { LEVELS, coursesForLevel } from './setupCourses.js';


/**
 * First-run setup: level, department, courses.
 *
 * Backend support checked 2026-12-28: register/profile do not accept these,
 * but PATCH /api/auth/migrate sets level + department once (hasMigrated),
 * and POST /api/subjects/:id/pin pins courses. So this page writes through
 * those two real endpoints, never local-only storage. Skippable: a student
 * who skips can come back to /setup any time.
 */
function SetupPage() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const { data: subjects, isPending } = useSubjects();
  const [level, setLevel] = useState(user?.level ? String(user.level) : '');
  const [department, setDepartment] = useState(user?.department ?? '');
  const [picked, setPicked] = useState(() => new Set(user?.pinnedSubjects ?? []));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const courses = useMemo(() => coursesForLevel(subjects, level), [subjects, level]);
  const toggle = (id) => setPicked((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      let nextUser = user;
      // One-time endpoint: only call it when level/department are not set yet.
      if (level && department.trim() && !user?.hasMigrated) {
        nextUser = await authApi.migrate({ level, department: department.trim() });
      } else if (level && department.trim() && user?.hasMigrated && (String(user.level) !== level || user.department !== department.trim())) {
        toast.info('Level and department are already saved', 'They cannot be changed here yet. Your courses will still update.');
      }
      const pinned = new Set(user?.pinnedSubjects ?? []);
      for (const id of picked) {
        if (!pinned.has(id)) await subjectsApi.togglePin(id);
      }
      for (const id of pinned) {
        if (!picked.has(id) && courses.some((c) => c.id === id)) await subjectsApi.togglePin(id);
      }
      const fresh = await authApi.me().catch(() => null);
      setUser(fresh ?? { ...nextUser, level: level || nextUser?.level, department: department.trim() || nextUser?.department, pinnedSubjects: [...picked] });
      toast.success('You are set up', 'Your courses are pinned on your dashboard.');
      navigate('/dashboard', { replace: true });
    } catch (e) {
      setError(e.message ?? 'Could not save your setup. Try again.');
      setBusy(false);
    }
  };

  return (
    <Screen width="xl">
      <PageHeader title="Set up your courses" subtitle="Tell us your level and department, then pick your courses. This puts the right practice on your dashboard." />
      <Card padding="lg" className="mt-6 space-y-5">
        {error && <Banner variant="danger">{error}</Banner>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Level" required>
            <Select value={level} onValueChange={setLevel} placeholder="Choose your level" options={LEVELS.map((l) => ({ value: l, label: `${l} level` }))} />
          </Field>
          <Field label="Department" required hint="For example, Computer Science">
            <Input value={department} onChange={(e) => setDepartment(e.target.value)} autoComplete="organization-title" maxLength={120} />
          </Field>
        </div>

        <fieldset>
          <legend className="text-sm font-medium text-foreground-strong">Your courses</legend>
          {!level ? (
            <p className="mt-2 text-sm text-muted">Pick your level first and your courses will show here.</p>
          ) : isPending ? (
            <p className="mt-2 text-sm text-muted" role="status">Loading courses…</p>
          ) : courses.length === 0 ? (
            <p className="mt-2 text-sm text-muted">No {level} level courses yet. You can skip this and browse all courses instead.</p>
          ) : (
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {courses.map((c) => (
                <Checkbox
                  key={c.id}
                  label={`${c.code} · ${c.title}`}
                  hint={(c.questionCount ?? 0) > 0 ? `${c.questionCount} questions` : 'No questions yet'}
                  checked={picked.has(c.id)}
                  onChange={() => toggle(c.id)}
                />
              ))}
            </div>
          )}
        </fieldset>

        <div className="flex flex-wrap items-center gap-3">
          <Button size="lg" loading={busy} disabled={!level || !department.trim()} onClick={save}>Save and go to dashboard</Button>
          <Button size="lg" variant="ghost" disabled={busy} onClick={() => navigate('/dashboard', { replace: true })}>Skip for now</Button>
        </div>
      </Card>
    </Screen>
  );
}

export default SetupPage;

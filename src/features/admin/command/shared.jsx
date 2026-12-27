import { Link } from 'react-router-dom';
import { ArrowRight, Inbox } from 'lucide-react';
import { Card, EmptyState, KeyValueList, SearchField, Select, SkeletonCard, StatusBadge } from '../../../components/ui/index.js';
import DataTable from '../../../components/data/DataTable.jsx';
import StatCard from '../../../components/data/StatCard.jsx';
import { BrandBarChart, BrandDonutChart } from '../../../components/data/charts.jsx';
import { ICON } from '../../../components/ui/iconProps.js';
import { LoadError, TableSkeleton } from '../screens/shared.jsx';
import {
  breakdownFrom, flattenScalars, fmtDateTime, formatFieldValue, idOf, isPlainObject,
  labelize, listsFrom, nameOf, pick, sectionsFrom,
} from './normalize.js';

/** Search + select filters row. `selects`: [{ name, label, options: [{value,label}] }] */
export function FilterBar({ search, onSearch, searchPlaceholder = 'Search', selects = [], values = {}, onSelect, children }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {onSearch && (
        <SearchField
          className="min-w-[14rem] max-w-[28rem] flex-1"
          value={search ?? ''}
          onChange={(e) => onSearch(e.target.value)}
          onClear={() => onSearch('')}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
        />
      )}
      {selects.map((s) => (
        <label key={s.name} className="flex items-center gap-2 text-sm text-muted">
          <span className="sr-only">{s.label}</span>
          <Select
            size="sm"
            className="min-w-[10rem]"
            aria-label={s.label}
            value={values[s.name] ?? 'all'}
            onValueChange={(v) => onSelect(s.name, v)}
            options={[{ value: 'all', label: `${s.label}: all` }, ...s.options]}
          />
        </label>
      ))}
      {children}
    </div>
  );
}

/** Stat cards, optionally linking to a drilldown. metrics: [{label,value,icon,tone,trend,trendLabel,to}] */
export function MetricGrid({ metrics, columns = 'sm:grid-cols-2 xl:grid-cols-4' }) {
  const visible = (metrics ?? []).filter((m) => m && m.value !== undefined && m.value !== null && m.value !== '');
  if (!visible.length) return null;
  return (
    <div className={`grid gap-4 ${columns}`}>
      {visible.map((m) => {
        const card = <StatCard label={m.label} value={m.value} icon={m.icon} tone={m.tone} trend={m.trend} trendLabel={m.trendLabel} className="h-full" />;
        return m.to ? (
          <Link key={m.label} to={m.to} className="rounded-[20px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            {card}
          </Link>
        ) : (
          <div key={m.label}>{card}</div>
        );
      })}
    </div>
  );
}

export function ChartCard({ title, subtitle, children, empty, emptyText = 'Nothing to chart yet.' }) {
  return (
    <Card padding="lg">
      <h2 className="font-heading text-base font-bold text-foreground-strong">{title}</h2>
      {subtitle && <p className="mb-4 text-sm text-muted">{subtitle}</p>}
      {empty ? <p className="py-10 text-center text-sm text-muted">{emptyText}</p> : children}
    </Card>
  );
}

/** Donut or bar for a breakdown source (map or rows), with an empty state. */
export function BreakdownChart({ title, subtitle, source, kind = 'donut', valueKeys }) {
  const data = breakdownFrom(source, valueKeys ? { valueKeys } : {});
  const total = data.reduce((sum, d) => sum + d.value, 0);
  return (
    <ChartCard title={title} subtitle={subtitle} empty={!data.length}>
      {kind === 'bar' ? (
        <BrandBarChart label={title} height={220} highlightLast={false} data={data} />
      ) : (
        <>
          <BrandDonutChart label={title} height={200} centerLabel={total.toLocaleString('en-NG')} data={data} />
          <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted">
            {data.map((d) => (
              <li key={d.name}>{d.name}: <span className="font-semibold text-foreground-strong">{d.value.toLocaleString('en-NG')}</span></li>
            ))}
          </ul>
        </>
      )}
    </ChartCard>
  );
}

/** Loading / error / empty gate for a query. Renders children only with data. */
export function QueryGate({ query, what, empty, emptyTitle, emptyDescription, skeleton = 'table', children }) {
  if (query.isLoading) {
    return skeleton === 'cards' ? (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" role="status" aria-label="Loading">
        {Array.from({ length: 4 }, (_, i) => <SkeletonCard key={i} className="h-32" />)}
      </div>
    ) : (
      <TableSkeleton />
    );
  }
  if (query.error) return <LoadError error={query.error} what={what} />;
  if (empty) return <EmptyState icon={Inbox} title={emptyTitle ?? 'Nothing here yet'} description={emptyDescription} />;
  return children;
}

const STATUS_KEYS = /^(status|state|health|plan|type|role|stream)$/i;
const DATE_KEYS = /(at|date|time)$/i;

function renderCell(key, value) {
  if (value == null || value === '') return <span className="text-muted">-</span>;
  if (isPlainObject(value)) {
    const name = nameOf(value, null) ?? pick(value, ['email', 'slug', 'code', 'id', '_id']);
    return name ? <span>{String(name)}</span> : <span className="text-muted">-</span>;
  }
  if (Array.isArray(value)) return <span>{value.length ? value.map((v) => (isPlainObject(v) ? nameOf(v, '') : String(v))).filter(Boolean).join(', ') : '-'}</span>;
  if (STATUS_KEYS.test(key) && typeof value === 'string') {
    return <StatusBadge status={value.toLowerCase().replace(/[\s-]+/g, '_')} label={labelize(value)} />;
  }
  if (DATE_KEYS.test(key) && typeof value === 'string') return <span>{fmtDateTime(value)}</span>;
  return <span>{formatFieldValue(key, value)}</span>;
}

/**
 * Table for an array of rows whose exact columns are not worth hand-writing
 * (detail-page sub-lists, system checks). Infers scalar columns, caps at 6.
 */
export function GenericTable({ title, rows, caption, emptyMessage = 'Nothing here yet.', linkFor }) {
  const safeRows = (rows ?? []).filter(isPlainObject);
  const keys = [];
  for (const row of safeRows) {
    for (const [k, v] of Object.entries(row)) {
      if (keys.length >= 6) break;
      if (['id', '_id', '__v'].includes(k) || keys.includes(k)) continue;
      if (v == null || ['string', 'number', 'boolean'].includes(typeof v) || isPlainObject(v)) keys.push(k);
    }
  }
  const columns = keys.map((k, i) => ({
    key: k,
    header: labelize(k),
    primary: i === 0,
    render: (row) => {
      const cell = renderCell(k, row[k]);
      const to = i === 0 && linkFor ? linkFor(row) : null;
      return to ? (
        <Link to={to} className="font-semibold text-primary hover:underline">{cell}</Link>
      ) : i === 0 ? (
        <span className="font-semibold text-foreground-strong">{cell}</span>
      ) : cell;
    },
  }));
  const table = (
    <DataTable
      caption={caption ?? title ?? 'Details'}
      columns={columns.length ? columns : [{ key: 'name', header: 'Item', render: (r) => nameOf(r) }]}
      rows={safeRows.map((r, i) => ({ ...r, id: idOf(r) ?? `row-${i}` }))}
      pageSize={10}
      emptyMessage={emptyMessage}
    />
  );
  if (!title) return table;
  return (
    <section aria-label={title}>
      <h2 className="mb-3 font-heading text-base font-bold text-foreground-strong">{title}</h2>
      {table}
    </section>
  );
}

/**
 * Everything else a summary/detail payload carries: scalar key-values,
 * nested-object cards and array tables. This is what keeps a page honest
 * when the backend adds fields the screen does not name yet.
 */
export function DetailSections({ data, exclude = [], linkForList }) {
  if (!isPlainObject(data)) return null;
  const scalars = flattenScalars(
    Object.fromEntries(Object.entries(data).filter(([, v]) => !isPlainObject(v) && !Array.isArray(v))),
    { exclude },
  );
  const sections = sectionsFrom(data, exclude);
  const lists = listsFrom(data, exclude);
  if (!scalars.length && !sections.length && !lists.length) return null;
  return (
    <div className="space-y-6">
      {scalars.length > 0 && (
        <KeyValueList items={scalars.map((s) => ({ label: s.label, value: s.value }))} />
      )}
      {sections.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-2">
          {sections.map((s) => (
            <Card key={s.key} padding="lg">
              <h2 className="mb-3 font-heading text-base font-bold text-foreground-strong">{s.title}</h2>
              <KeyValueList
                className="border-0"
                items={s.scalars.map((item) => ({ label: item.label, value: item.value }))}
              />
            </Card>
          ))}
        </div>
      )}
      {lists.map((list) => (
        <GenericTable key={list.key} title={list.title} rows={list.rows} linkFor={linkForList?.(list.key)} />
      ))}
    </div>
  );
}

/** Drilldown link cell: name plus arrow, used as the primary table column. */
export function DrillLink({ to, children, sub }) {
  if (!to) {
    return (
      <span>
        <span className="font-semibold text-foreground-strong">{children}</span>
        {sub && <span className="block text-xs text-muted">{sub}</span>}
      </span>
    );
  }
  return (
    <Link to={to} className="group inline-flex items-start gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded">
      <span>
        <span className="font-semibold text-foreground-strong group-hover:text-primary group-hover:underline">{children}</span>
        {sub && <span className="block text-xs text-muted">{sub}</span>}
      </span>
      <ArrowRight {...ICON} size={14} className="mt-1 shrink-0 text-muted" />
    </Link>
  );
}

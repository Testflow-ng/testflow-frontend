import { Badge, Switch } from '../../../components/ui/index.js';

/** Per-book publish control: drafts stay hidden from public course pages until switched on. */
function BookPublishToggle({ book, pending = false, onToggle }) {
  const published = book.published === true;
  return (
    <div className="mt-2 flex items-center justify-between gap-2">
      <Badge variant={published ? 'success' : 'outline'}>{published ? 'Published' : 'Draft'}</Badge>
      <Switch
        checked={published}
        disabled={pending}
        onCheckedChange={(next) => onToggle?.(book, next)}
        aria-label={`${published ? 'Unpublish' : 'Publish'} ${book.title}`}
      />
    </div>
  );
}

export default BookPublishToggle;

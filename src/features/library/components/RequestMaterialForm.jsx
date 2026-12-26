import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { CheckCircle2, Send } from 'lucide-react';
import { Alert, Button, Card, Field, Input, Select, Textarea } from '../../../components/ui/index.js';
import { ICON } from '../../../components/ui/iconProps.js';
import { libraryApi } from '../api.js';

const MATERIAL_TYPES = [
  { value: 'slides', label: 'Lecture slides' },
  { value: 'textbook', label: 'Textbook' },
  { value: 'notes', label: 'Class notes' },
  { value: 'questions', label: 'Practice questions' },
  { value: 'other', label: 'Something else' },
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Missing-material demand capture for a public course page.
 *
 * Every field is optional except what is missing: a student in a WhatsApp
 * group should be able to send this in seconds. Name and email are only for
 * a reply when the material lands, and the copy says so.
 */
function RequestMaterialForm({ slug, displayCode, defaultType = 'slides' }) {
  const [materialType, setMaterialType] = useState(defaultType);
  const [message, setMessage] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState(null);

  const request = useMutation({
    mutationFn: (body) => libraryApi.requestMaterial(slug, body),
  });

  const submit = (event) => {
    event.preventDefault();
    const trimmedEmail = email.trim();
    if (trimmedEmail && !EMAIL_PATTERN.test(trimmedEmail)) {
      setEmailError('That email does not look complete.');
      return;
    }
    setEmailError(null);
    request.mutate({
      materialType,
      ...(message.trim() ? { message: message.trim() } : {}),
      ...(name.trim() ? { name: name.trim() } : {}),
      ...(trimmedEmail ? { email: trimmedEmail } : {}),
    });
  };

  if (request.isSuccess) {
    return (
      <Card padding="md" className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-success/10 text-success">
          <CheckCircle2 {...ICON} />
        </span>
        <div>
          <h3 className="font-heading text-base font-bold text-foreground-strong">Request sent</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            We have noted that {displayCode} needs{' '}
            {MATERIAL_TYPES.find((t) => t.value === materialType)?.label.toLowerCase() ?? 'material'}.
            {email.trim() ? ' We will email you when it is added.' : ''}
          </p>
          <Button variant="ghost" size="sm" className="mt-2 -ml-3.5" onClick={() => request.reset()}>
            Request something else
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card as="form" padding="md" onSubmit={submit} aria-labelledby="request-material-heading">
      <h3 id="request-material-heading" className="font-heading text-base font-bold text-foreground-strong">
        Missing something for {displayCode}?
      </h3>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        Tell us what to add next. Requests decide what gets uploaded first.
      </p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="What is missing?">
          <Select
            value={materialType}
            onValueChange={setMaterialType}
            options={MATERIAL_TYPES}
            aria-label="Material type"
          />
        </Field>
        <Field label="Your name (optional)">
          <Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Ada" />
        </Field>
      </div>

      <Field label="Details (optional)" className="mt-4" hint="Topic, lecturer or week helps us find the right file.">
        <Textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={3}
          maxLength={1000}
          placeholder={`e.g. Week 5 ${displayCode} slides on limits`}
        />
      </Field>

      <Field
        label="Email (optional)"
        className="mt-4"
        error={emailError}
        hint="Only used to tell you when the material is added."
      >
        <Input
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />
      </Field>

      {request.isError ? (
        <Alert variant="danger" className="mt-4">
          {request.error?.message ?? 'That request did not go through. Check your connection and try again.'}
        </Alert>
      ) : null}

      <Button type="submit" className="mt-5" loading={request.isPending} leadingIcon={<Send {...ICON} />}>
        Request material
      </Button>
    </Card>
  );
}

export default RequestMaterialForm;

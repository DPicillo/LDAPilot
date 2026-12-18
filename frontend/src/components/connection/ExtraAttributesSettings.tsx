import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import type { ConnectionProfile, SchemaInfo } from '../../types/ldap';
import { loadSchema } from '../schema/schemaCache';
import { addExtraAttributes, parseAttributeNames, suggestAttributes, type AttributeSuggestion } from '../../lib/extraAttributes';
import { Combobox } from '../ui/Listbox';
import { Input } from '../ui/Input';
import { Field } from './FormField';

/**
 * "Additional attributes" of the connection dialog: attributes requested by
 * name whenever an entry is opened, next to `*` and `+`. Some servers return
 * constructed or operational attributes only when they are named.
 *
 * Vendor neutral: while the profile is connected and its schema is readable,
 * typing suggests the schema's attribute types (operational ones first, marked
 * "operational") and a name the schema does not list can still be added as
 * `Add "name"`. Without a readable schema (not connected) the field is a plain
 * tag input. Either way a name becomes a chip with Enter, a comma, a space or
 * a paste; Backspace in the empty field removes the last chip.
 */
export function ExtraAttributesSettings({ form, update, connected }: {
  form: ConnectionProfile;
  update: <K extends keyof ConnectionProfile>(key: K, value: ConnectionProfile[K]) => void;
  /** The profile has an open connection: its schema can be read. */
  connected: boolean;
}) {
  const selected = useMemo(() => form.extraAttributes ?? [], [form.extraAttributes]);
  const [schema, setSchema] = useState<SchemaInfo | null>(null);
  const [text, setText] = useState('');
  const [rejected, setRejected] = useState<string[]>([]);

  useEffect(() => {
    setSchema(null);
    if (!connected || !form.id) return;
    let cancelled = false;
    loadSchema(form.id).then(
      (s) => { if (!cancelled && s?.attributes?.length) setSchema(s); },
      () => { /* no schema: the tag input is used */ },
    );
    return () => { cancelled = true; };
  }, [connected, form.id]);

  const set = (list: string[]) => update('extraAttributes', list.length ? list : undefined);

  /** Takes the valid names of `raw` as chips; the rest stays in the field (and is reported). */
  const commit = (raw: string) => {
    const { names, invalid } = parseAttributeNames(raw);
    if (names.length) set(addExtraAttributes(selected, names));
    setRejected(invalid);
    setText(invalid.join(' '));
  };

  /** Typing a separator or pasting a list commits what is complete. */
  const onTextChange = (v: string) => {
    if (/[,\s]/.test(v.trim()) || /[,\s]$/.test(v)) {
      const complete = /[,\s]$/.test(v) ? v : v.slice(0, v.search(/[,\s][^,\s]*$/) + 1);
      const rest = v.slice(complete.length);
      const { names, invalid } = parseAttributeNames(complete);
      if (names.length) set(addExtraAttributes(selected, names));
      setRejected(invalid);
      setText([...invalid, rest].filter(Boolean).join(' '));
      return;
    }
    setText(v);
    if (rejected.length) setRejected([]);
  };

  const onBackspace = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Backspace' && !text && selected.length) {
      e.preventDefault();
      set(selected.slice(0, -1));
    }
  };

  const suggestions = useMemo(
    () => (schema ? suggestAttributes(schema.attributes, text, selected) : []),
    [schema, text, selected],
  );

  const help = schema
    ? 'Type to search the schema; operational attributes are listed first. Enter adds the highlighted one.'
    : 'Type a name and press Enter, comma or space, e.g. pwdChangedTime.';

  return (
    <Field
      label="Additional attributes"
      error={rejected.length ? `Not an attribute name: ${rejected.join(', ')}` : undefined}
      help={`${help} They are requested next to * and + when an entry is opened.`}
    >
      <div className="space-y-1.5 min-w-0">
        {selected.length > 0 && (
          <ul className="flex flex-wrap gap-1" aria-label="Requested attributes">
            {selected.map((a) => (
              <li key={a} className="inline-flex items-center gap-1 rounded border border-border bg-muted/50 pl-1.5 pr-0.5 py-0.5 text-xs font-mono">
                <span className="truncate max-w-[16rem]">{a}</span>
                <button type="button"
                  aria-label={`Remove ${a}`}
                  className="rounded p-0.5 text-muted-foreground hover:text-foreground hover:bg-muted"
                  onClick={() => set(selected.filter((x) => x !== a))}
                >
                  <X size={12} />
                </button>
              </li>
            ))}
          </ul>
        )}
        {schema ? (
          <div onKeyDown={onBackspace}>
            <Combobox<AttributeSuggestion>
              items={suggestions}
              filter={() => true}
              getKey={(c) => (c.custom ? `custom:${c.name}` : c.name)}
              getLabel={(c) => c.name}
              renderItem={(c) => (
                <span className="flex min-w-0 flex-1 items-baseline justify-between gap-3">
                  <span className="font-mono truncate">{c.custom ? `Add "${c.name}"` : c.name}</span>
                  {c.operational && <span className="text-xs text-muted-foreground shrink-0">operational</span>}
                </span>
              )}
              inputValue={text}
              onInputChange={onTextChange}
              onSelect={(c) => { set(addExtraAttributes(selected, [c.name])); setText(''); setRejected([]); }}
              clearOnSelect
              placeholder="Search the schema, e.g. pwdChangedTime"
              emptyText="No matching attribute"
              mono
            />
          </div>
        ) : (
          <Input
            value={text}
            onChange={(e) => onTextChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { e.preventDefault(); if (text.trim()) commit(text); }
              else onBackspace(e);
            }}
            onBlur={() => { if (text.trim()) commit(text); }}
            placeholder="pwdChangedTime"
            mono
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
          />
        )}
      </div>
    </Field>
  );
}

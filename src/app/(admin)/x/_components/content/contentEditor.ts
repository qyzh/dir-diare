import type { ContentApi } from '@/lib/client/admin-api'
import { fromDateTimeLocal } from '../editor/dateTimeLocal'

/**
 * Everything the admin editor needs to know about one Content kind: where
 * its screens live, how a stored item becomes form values, and how form
 * values become the create and update requests. Pages and forms only render;
 * the load, save and delete flows read this description.
 */
export interface AdminKind<Doc, Values extends object> {
    /** Lowercase noun for messages, e.g. "song" or "project". */
    noun: string
    /** Plural label for the rail and back links, e.g. "Songs". */
    label: string
    paths: { list: string; create: string }
    editPath: (key: string) => string
    api: ContentApi<Doc>
    /** The slug or id an item is addressed by. */
    keyOf: (doc: Doc) => string
    empty: Values
    toValues: (doc: Doc) => Values
    toCreateBody: (values: Values) => object
    /** `baseline` holds the values as last loaded or saved. */
    toUpdateBody: (values: Values, baseline: Values) => object
    /** The key after a save, when the form can change it (a project slug). */
    keyAfterSave?: (values: Values, key: string) => string
    /** A message when the values cannot be sent at all. */
    validate?: (values: Values) => string | undefined
    createdMessage: (values: Values) => string
    savedMessage: (values: Values) => string
}

/** Which item an editor is writing to, and what it last held. */
export interface EditSession<Values> {
    key: string
    baseline: Values
}

/** Capitalized noun, e.g. "Project". */
export function kindTitle(kind: { noun: string }): string {
    return `${kind.noun.charAt(0).toUpperCase()}${kind.noun.slice(1)}`
}

export function editHref<Doc>(kind: AdminKind<Doc, object>, doc: Doc): string {
    return kind.editPath(kind.keyOf(doc))
}

/**
 * A date field is sent only when it differs from the baseline, so saving
 * never rewrites a stored timestamp with the minute-precision form value.
 */
export function changedDate(
    value: string,
    baseline: string
): string | undefined {
    return value === baseline ? undefined : fromDateTimeLocal(value)
}

function assertValid<Values extends object>(
    kind: AdminKind<unknown, Values>,
    values: Values
) {
    const problem = kind.validate?.(values)
    if (problem) throw new Error(problem)
}

/** Loads one item and starts an editing session on it. */
export async function openEdit<Doc, Values extends object>(
    kind: AdminKind<Doc, Values>,
    key: string
): Promise<{ doc: Doc; session: EditSession<Values> }> {
    const doc = await kind.api.get(key)
    return {
        doc,
        session: { key: kind.keyOf(doc), baseline: kind.toValues(doc) },
    }
}

/**
 * Saves the values and returns the next session: the saved values become
 * the baseline, and the key follows a changed slug.
 */
export async function saveEdit<Doc, Values extends object>(
    kind: AdminKind<Doc, Values>,
    session: EditSession<Values>,
    values: Values
): Promise<EditSession<Values>> {
    assertValid(kind, values)
    await kind.api.update(
        session.key,
        kind.toUpdateBody(values, session.baseline)
    )
    return {
        key: kind.keyAfterSave?.(values, session.key) ?? session.key,
        baseline: values,
    }
}

export async function createItem<Doc, Values extends object>(
    kind: AdminKind<Doc, Values>,
    values: Values
): Promise<void> {
    assertValid(kind, values)
    await kind.api.create(kind.toCreateBody(values))
}

/**
 * Any string, keeping the autocompletion of the known values: LooseString<DocumentType> accepts 'CC' and 'OTHER'.
 */
export type LooseString<T extends string> = T | (string & Record<never, never>);

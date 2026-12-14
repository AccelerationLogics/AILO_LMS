import type { RowOf, TableName } from '@ca/contracts';

type TableDefinition<T> = { Row: T; Insert: Partial<T>; Update: Partial<T>; Relationships: [] };
export type Database = {
  public: {
    Tables: { [K in TableName]: TableDefinition<RowOf<K>> };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

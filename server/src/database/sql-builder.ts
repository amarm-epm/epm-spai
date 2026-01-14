/**
 * SQL Builder for handling dialect differences between PostgreSQL and SQLite
 */
export class SQLBuilder {
  private dbType: 'postgresql' | 'sqlite';

  constructor(dbType: 'postgresql' | 'sqlite') {
    this.dbType = dbType;
  }

  /**
   * Convert ILIKE (case-insensitive LIKE) to appropriate dialect
   * PostgreSQL: ILIKE
   * SQLite: LIKE ... COLLATE NOCASE
   */
  ilike(column: string, param: string): string {
    if (this.dbType === 'sqlite') {
      return `${column} LIKE ${param} COLLATE NOCASE`;
    }
    return `${column} ILIKE ${param}`;
  }

  /**
   * Convert ANY(array) to appropriate dialect
   * PostgreSQL: column = ANY($param::text[])
   * SQLite: column IN (?, ?, ...)
   */
  any(column: string, param: string, values: any[]): { sql: string; params: any[] } {
    if (this.dbType === 'sqlite') {
      // Generate placeholders for each value
      const placeholders = values.map((_, i) => `?`).join(', ');
      return {
        sql: `${column} IN (${placeholders})`,
        params: values
      };
    }
    // PostgreSQL: use array parameter
    return {
      sql: `${column} = ANY(${param}::text[])`,
      params: [values]
    };
  }

  /**
   * Convert array_agg to appropriate dialect
   * PostgreSQL: array_agg(column)
   * SQLite: GROUP_CONCAT(column)
   */
  arrayAgg(column: string, alias: string, separator: string = ','): string {
    if (this.dbType === 'sqlite') {
      return `GROUP_CONCAT(${column}, '${separator}') as ${alias}`;
    }
    return `array_agg(${column}) as ${alias}`;
  }

  /**
   * Get current timestamp function
   * PostgreSQL: CURRENT_TIMESTAMP
   * SQLite: datetime('now')
   */
  currentTimestamp(): string {
    if (this.dbType === 'sqlite') {
      return "datetime('now')";
    }
    return 'CURRENT_TIMESTAMP';
  }

  /**
   * Get boolean value for dialect
   * PostgreSQL: TRUE/FALSE
   * SQLite: 1/0
   */
  boolean(value: boolean): string | number {
    if (this.dbType === 'sqlite') {
      return value ? 1 : 0;
    }
    return value ? 'TRUE' : 'FALSE';
  }

  /**
   * Get UUID generation function
   * PostgreSQL: gen_random_uuid()
   * SQLite: (generated in application code)
   */
  generateUuid(): string {
    if (this.dbType === 'sqlite') {
      // UUIDs are generated in application code for SQLite
      return '?'; // Placeholder, actual UUID passed as parameter
    }
    return 'gen_random_uuid()';
  }

  /**
   * Get JSON extraction syntax
   * PostgreSQL: column->>'key' or column->'key'
   * SQLite: json_extract(column, '$.key')
   */
  jsonExtract(column: string, key: string, asText: boolean = true): string {
    if (this.dbType === 'sqlite') {
      return `json_extract(${column}, '$.${key}')`;
    }
    return asText ? `${column}->>'${key}'` : `${column}->'${key}'`;
  }

  /**
   * Get JSON array length
   * PostgreSQL: jsonb_array_length(column)
   * SQLite: json_array_length(column)
   */
  jsonArrayLength(column: string): string {
    if (this.dbType === 'sqlite') {
      return `json_array_length(${column})`;
    }
    return `jsonb_array_length(${column})`;
  }

  /**
   * Get string concatenation operator
   * PostgreSQL: ||
   * SQLite: ||
   * (Same for both, but included for completeness)
   */
  concat(...columns: string[]): string {
    return columns.join(' || ');
  }

  /**
   * Get pattern matching for case-insensitive search
   * PostgreSQL: column ILIKE pattern
   * SQLite: column LIKE pattern COLLATE NOCASE
   */
  caseInsensitiveLike(column: string, pattern: string): string {
    return this.ilike(column, pattern);
  }

  /**
   * Get database type
   */
  getDbType(): 'postgresql' | 'sqlite' {
    return this.dbType;
  }

  /**
   * Get parameter placeholder for the current position
   * PostgreSQL: $1, $2, etc.
   * SQLite: ?, ?, etc.
   */
  param(index: number): string {
    if (this.dbType === 'sqlite') {
      return '?';
    }
    return `$${index}`;
  }

  /**
   * Build parameterized query with proper placeholders
   * Returns SQL with placeholders and array of values
   * For SQLite, expands repeated parameters (each $N becomes a separate ?)
   */
  buildParamQuery(baseQuery: string, values: any[]): { sql: string; params: any[] } {
    if (this.dbType === 'sqlite') {
      // Replace all $N with ? and expand parameters for repeated use
      let sql = baseQuery;
      const params: any[] = [];
      
      // Find all parameter references in order
      const paramMatches = Array.from(baseQuery.matchAll(/\$(\d+)/g));
      
      // Replace each $N with ? and add corresponding value to params array
      let offset = 0;
      for (const match of paramMatches) {
        const paramIndex = parseInt(match[1], 10) - 1; // Convert to 0-based index
        if (paramIndex >= 0 && paramIndex < values.length) {
          const value = values[paramIndex];
          const matchIndex = match.index! + offset;
          sql = sql.substring(0, matchIndex) + '?' + sql.substring(matchIndex + match[0].length);
          params.push(value);
          offset += 1 - match[0].length; // Adjust offset for replacement
        }
      }
      
      return { sql, params };
    }
    // PostgreSQL: keep $1, $2, etc.
    return { sql: baseQuery, params: values };
  }

  /**
   * Clean PostgreSQL-specific type casts from SQL
   * Removes ::int, ::boolean, ::text, ::uuid, etc.
   */
  cleanTypeCasts(sql: string): string {
    if (this.dbType === 'sqlite') {
      // Remove PostgreSQL type casts: ::int, ::boolean, ::text, ::uuid, etc.
      return sql.replace(/::\w+/g, '');
    }
    return sql;
  }
}

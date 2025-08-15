// Function to transform an object's keys from snake_case to camelCase
// Used to convert API responses that are in snake_case to camelCase (mainly for auth tokens)
export function transformSnakeToCamel<T extends object>(obj: T): SnakeToCamel<T> {
    const entries = Object.entries(obj).map(([key, value]) => {
      const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
      const camelValue = value && typeof value === 'object' ? transformSnakeToCamel(value) : value;
      return [camelKey, camelValue];
    });
    return Object.fromEntries(entries) as SnakeToCamel<T>;
  }
  
  // Type utility to convert snake_case strings to camelCase
  type SnakeToCamelCase<S extends string> = S extends `${infer T}_${infer U}`
    ? `${T}${Capitalize<SnakeToCamelCase<U>>}`
    : S;
  
  // Type utility to convert all keys of an object from snake_case to camelCase
  type SnakeToCamel<T> = {
    [K in keyof T as SnakeToCamelCase<string & K>]: T[K] extends object
    ? SnakeToCamel<T[K]>
    : T[K];
  };
  
  
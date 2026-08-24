/**
 * Validation helpers for the property DSL. Trimmed copy of
 * rm_workflow_client's property-validation.ts -- kept app-local per
 * architecture doc Section 24a, matching this app's smaller field-type set
 * (see property-dsl.ts).
 */
import {
  type PropertiesSchema,
  type PropertyField,
  type PropertyValues,
  type PropertyVisibilityRule,
} from "./property-dsl";

export function isVisible(rule: PropertyVisibilityRule | undefined, values: PropertyValues): boolean {
  if (!rule || !rule.field) return true;
  const raw = values[rule.field];
  const asString = raw === undefined || raw === null ? "" : String(raw);
  const target = rule.value ?? "";
  switch (rule.op) {
    case "equals":
      return asString === target;
    case "notEquals":
      return asString !== target;
    case "contains":
      return asString.toLowerCase().includes(target.toLowerCase());
    case "isEmpty":
      return asString.trim() === "";
    case "isNotEmpty":
      return asString.trim() !== "";
    default:
      return true;
  }
}

export function visibleFields(schema: PropertiesSchema, values: PropertyValues): PropertyField[] {
  return schema.filter((f) => isVisible(f.visibleWhen, values));
}

function isEmptyValue(value: unknown) {
  if (value === undefined || value === null) return true;
  if (typeof value === "string") return value.trim() === "";
  if (typeof value === "boolean") return value === false;
  return false;
}

const urlRe = /^https?:\/\/[^\s]+$/i;

export function validatePropertyField(field: PropertyField, value: unknown): string | null {
  const v = field.validation ?? {};
  const msg = v.messages ?? {};

  if (v.required && isEmptyValue(value)) return msg["required"] ?? `${field.label} is required`;
  if (isEmptyValue(value)) return null;

  const str = String(value);

  if (field.type === "url" && !urlRe.test(str)) return msg["format"] ?? "Enter a valid URL (starting with http)";

  if (field.type === "text" || field.type === "url") {
    if (v.minLength !== undefined && str.length < v.minLength)
      return msg["minLength"] ?? `Must be at least ${v.minLength} characters`;
    if (v.maxLength !== undefined && str.length > v.maxLength)
      return msg["maxLength"] ?? `Must be at most ${v.maxLength} characters`;
  }

  if (field.type === "number") {
    const num = Number(str);
    if (Number.isNaN(num)) return msg["format"] ?? "Enter a valid number";
    if (v.min !== undefined && num < v.min) return msg["min"] ?? `Must be at least ${v.min}`;
    if (v.max !== undefined && num > v.max) return msg["max"] ?? `Must be at most ${v.max}`;
  }

  if (v.pattern) {
    try {
      if (!new RegExp(v.pattern).test(str)) return msg["pattern"] ?? `${field.label} is not in the expected format`;
    } catch {
      /* invalid regex in the schema itself -- ignore rather than block the user */
    }
  }

  return null;
}

export function validateProperties(schema: PropertiesSchema, values: PropertyValues): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of visibleFields(schema, values)) {
    const error = validatePropertyField(field, values[field.key]);
    if (error) errors[field.key] = error;
  }
  return errors;
}

export function initialPropertyValues(schema: PropertiesSchema): PropertyValues {
  const values: PropertyValues = {};
  for (const field of schema) {
    if (field.defaultValue !== undefined) values[field.key] = field.defaultValue;
    else if (field.type === "checkbox") values[field.key] = false;
    else values[field.key] = "";
  }
  return values;
}

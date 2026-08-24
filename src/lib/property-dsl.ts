/**
 * Property DSL for this app's schema-driven credential forms.
 *
 * Kept app-local per architecture doc Section 24a (superseded -- no
 * `@ripen/schema-form` package): this is its own copy, not imported from
 * rm_workflow_client. Trimmed to the field types Connection schemas
 * actually use (see connection-schema.ts's CONNECTION_TO_PROPERTY_TYPE
 * map) -- no `keyValue`/`select`/`textarea` here since no
 * ConnectionFieldType maps to them today. Add types here (and keep
 * rm_workflow_client's copy in sync by hand -- see Section 24a's
 * tripwires) only if a future connection schema needs them.
 */
import { z } from "zod";

export const propertyFieldTypes = ["text", "number", "url", "checkbox"] as const;

export type PropertyFieldType = (typeof propertyFieldTypes)[number];

const optionSchema = z.object({
  label: z.string(),
  value: z.string(),
});

const validationSchema = z
  .object({
    required: z.boolean().optional(),
    minLength: z.number().optional(),
    maxLength: z.number().optional(),
    min: z.number().optional(),
    max: z.number().optional(),
    pattern: z.string().optional(),
    messages: z.record(z.string()).optional(),
  })
  .default({});

export const visibilityOps = ["equals", "notEquals", "contains", "isEmpty", "isNotEmpty"] as const;

const visibleWhenSchema = z.object({
  field: z.string(),
  op: z.enum(visibilityOps),
  value: z.string().optional(),
});

export const propertyFieldSchema = z.object({
  id: z.string(),
  key: z.string(),
  type: z.enum(propertyFieldTypes),
  label: z.string(),
  placeholder: z.string().optional(),
  helpText: z.string().optional(),
  defaultValue: z.union([z.string(), z.number(), z.boolean()]).optional(),
  options: z.array(optionSchema).optional(),
  validation: validationSchema,
  visibleWhen: visibleWhenSchema.optional(),
  secret: z.boolean().optional(), // credential fields -- render masked
});

export type PropertyFieldOption = z.infer<typeof optionSchema>;
export type PropertyFieldValidation = z.infer<typeof validationSchema>;
export type PropertyVisibilityRule = z.infer<typeof visibleWhenSchema>;
export type PropertyField = z.infer<typeof propertyFieldSchema>;
export type PropertiesSchema = PropertyField[];
export type PropertyValues = Record<string, unknown>;

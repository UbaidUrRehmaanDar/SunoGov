import { z } from 'zod';

export const classifyRequestSchema = z.object({
  text: z.string().max(2000).nullable().optional(),
  image_base64: z.string().max(5000000).nullable().optional(),
  city_hint: z.string().max(100).nullable().optional(),
});

export const generateApplicationSchema = z.object({
  issue_id: z.string().min(1),
  city: z.string().min(1),
  user_name: z.string().min(1).max(200),
  user_address: z.string().min(1).max(500),
  user_phone: z.string().min(1).max(50),
  user_description: z.string().min(1).max(5000),
  language: z.enum(['english', 'urdu']).default('english'),
  cnic: z.string().max(20).nullable().optional(),
  landmark: z.string().max(200).nullable().optional(),
  previous_complaint_id: z.string().max(100).nullable().optional(),
  supporting_info: z.string().max(1000).nullable().optional(),
});

export type ClassifyRequestInput = z.infer<typeof classifyRequestSchema>;
export type GenerateApplicationInput = z.infer<typeof generateApplicationSchema>;

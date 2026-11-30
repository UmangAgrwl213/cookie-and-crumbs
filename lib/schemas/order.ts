import { z } from "zod";
import { INDIAN_PHONE_REGEX, INDIAN_PIN_REGEX } from "@/lib/india";

export const addressSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, "Recipient name is required").max(100),
  phone: z
    .string()
    .regex(INDIAN_PHONE_REGEX, "Enter a valid 10-digit Indian mobile number"),
  addressType: z.enum(["Home", "Work", "Other"]).default("Home"),
  line1: z.string().min(1, "Flat / House No. / Building is required").max(200),
  line2: z.string().max(200).optional(),
  landmark: z.string().max(150).optional(),
  city: z.string().min(1, "City is required").max(100),
  state: z.string().min(2, "State is required").max(60),
  postalCode: z
    .string()
    .regex(INDIAN_PIN_REGEX, "Enter a valid 6-digit Indian PIN code"),
  country: z.string().length(2).default("IN"),
  deliveryInstructions: z.string().max(300).optional(),
});

export const createOrderSchema = z.object({
  cartId: z.string().min(1),
  shippingAddressId: z.string().min(1),
  billingAddressId: z.string().min(1),
  paymentMethodId: z.string().min(1),
  deliveryMethod: z.enum(["courier", "pickup"]).default("courier"),
  deliveryDate: z.string().optional(),
  deliverySlot: z.string().optional(),
  recipientPhone: z
    .string()
    .regex(INDIAN_PHONE_REGEX, "Enter a valid 10-digit Indian mobile number")
    .optional(),
  deliveryInstructions: z.string().max(300).optional(),
  idempotencyKey: z.string().min(8).max(64),
});

export const createReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  body: z.string().min(10).max(2000),
  images: z.array(z.string()).max(4).optional(),
});

export const updateProfileSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  phone: z
    .string()
    .regex(INDIAN_PHONE_REGEX, "Enter a valid 10-digit Indian mobile number")
    .or(z.literal(""))
    .optional(),
  dietaryPreferences: z.array(z.string()).max(10).optional(),
  marketingOptIn: z.boolean().optional(),
});

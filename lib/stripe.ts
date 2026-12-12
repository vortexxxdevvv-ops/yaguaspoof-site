import Stripe from "stripe";

export const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;

export const publicUrl = (process.env.PUBLIC_URL ?? "https://yagua.store").replace(/\/$/, "");
export const stripeCurrency = (process.env.STRIPE_PRICE_CURRENCY ?? "usd").toLowerCase();

-- ========================================================================
-- PAK ADENIUM NURSERY — OPTIONAL PRODUCT HEIGHT & SHIPPING RESTRICTIONS
-- Migration: 20261207_add_product_height_shipping_restrictions.sql
-- Description: Adds nullable plant_height and shipping_restrictions columns
-- to public.products for optional specimen sizing and delivery notes.
-- ========================================================================

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS plant_height TEXT,
  ADD COLUMN IF NOT EXISTS shipping_restrictions TEXT;

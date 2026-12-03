# Shopify checkout branding: Kaushal's

In production the bag's **Checkout** button sends shoppers to Shopify's hosted checkout
(`cart.checkoutUrl`). The `/checkout` and `/checkout/thank-you` pages in this repo are a
**preview** of that experience (only while `USE_MOCK_DATA=true`). This file lists what to set in
Shopify so the real checkout and order status page match the preview.

Where: **Shopify admin → Settings → Checkout → Customize** (the checkout and accounts
editor). Fields marked **API** are only reachable through the Checkout Branding API
(`checkoutBrandingUpsert`), which needs **Shopify Plus**. Shopify renames fields from time to
time: check the names in the editor before you start.

## Brand values

| Token      | Value                                     | Use                             |
| ---------- | ----------------------------------------- | ------------------------------- |
| Ivory      | `#F8F4E6`                                 | Page background                 |
| Sand       | `#F1E8D0`                                 | Order summary background        |
| White      | `#FFFFFF`                                 | Form fields, cards              |
| Brown      | `#5B3A1E`                                 | Text, primary buttons           |
| Ink        | `#3E2713`                                 | Primary button hover            |
| Gold       | `#D4AF37`                                 | Accents, focus, selected states |
| Line       | `#C9B27A`                                 | Field borders                   |
| Sale/error | `#9E3B2F`                                 | Errors                          |
| Success    | `#4F6B3A`                                 | Success messages                |
| Headings   | Playfair Display, regular (400)           |                                 |
| Body       | Jost, regular (400) / medium (500) for UI |                                 |
| Corners    | None (0)                                  | Buttons and fields are square   |

## Checkout editor (all plans)

| Setting                         | Value                                                                 |
| ------------------------------- | --------------------------------------------------------------------- |
| Logo                            | Kaushal's wordmark (SVG/PNG, transparent), size: medium               |
| Logo position                   | Left on desktop (the preview centres it on mobile; Shopify decides)   |
| Favicon                         | The "K" monogram                                                      |
| Main area background            | Ivory `#F8F4E6`                                                       |
| Order summary background        | Sand `#F1E8D0`                                                        |
| Primary buttons (Pay now)       | Background Brown `#5B3A1E`, text Ivory `#F8F4E6`                      |
| Accent (links, focus, selected) | Gold `#D4AF37`. Links read better in Brown; use Gold for accents only |
| Errors                          | `#9E3B2F`                                                             |
| Form fields                     | Background White, border Line `#C9B27A`                               |
| Heading font                    | Playfair Display (Shopify font library)                               |
| Body font                       | Jost (Shopify font library; if missing, use Custom fonts: Plus)       |
| Corner radius                   | None / 0 (buttons and fields)                                         |
| Order status page               | Inherits the same branding: check the thank-you step after saving     |

Also set, outside the branding editor:

- **Settings → Checkout → Customer contact:** "Email or phone" (matches "Email or mobile number").
- **Marketing consent:** show the "Email me with news and offers" checkbox, checked by default.
- **Address form:** India only to start; full name or first/last is Shopify's choice per
  country; make "Company" hidden and "Address line 2" optional.
- **Shipping:** one rate, "Standard · [X–Y] business days", free.
- **Payments:** the Indian payment provider (UPI, cards, netbanking, wallets) and Cash on
  delivery as a manual method.
- **Policies:** Refund, Shipping, Privacy and Terms pages, so the footer links appear.

## Needs Shopify Plus (Checkout Extensibility / Branding API)

| Preview detail                                                 | How on Plus                                                        |
| -------------------------------------------------------------- | ------------------------------------------------------------------ |
| Custom font files (Jost/Playfair not in the library)           | Branding API: `designSystem.typography` with uploaded font files   |
| Uppercase, letter-spaced labels and button text                | Branding API: typography `kerning` / `letterCase` on buttons       |
| Section dividers and field border weights                      | Branding API: `customizations` for `main`, `control`, `divider`    |
| Header layout (wordmark left, bag link right)                  | Branding API: `header` alignment; the bag link is Shopify's own    |
| PIN code → City/State autofill                                 | Checkout UI extension (address autocomplete beyond Shopify's own)  |
| Gift message / order note on the checkout page                 | Checkout UI extension writing the cart note (the bag already does) |
| Trust lines ("Secure checkout by Shopify", returns) in summary | Checkout UI extension in the order summary target                  |
| Express checkout placement and labels                          | Not customisable: Shopify renders the wallets                      |

Without Plus the checkout keeps Shopify's layout and these details: everything in the
"Checkout editor" table still applies, which covers colours, fonts from the library, logo
and corners.

## Thank-you / order status page

Production uses Shopify's order status page (the preview's `/checkout/thank-you` stands in for
it). It takes the checkout branding above. On Plus, add a Thank-you UI extension for the
"Continue shopping" link and delivery estimate wording; "View order" maps to the new
customer accounts order page.

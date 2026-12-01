# SEB Brand Theming & Legal Research (`theme.md`)

Research notes for aligning the Databricks App (`seb-kort-customer-signals`) more closely with **SEB's official visual identity** ([seb.se](https://seb.se/)), plus the legal considerations around using exact brand colors in a hackathon prototype.

---

## 1. SEB Official Color Palette (SEB Green Design System)

SEB maintains a public, open-source design system called the **Green Design System (GDS)** (`seb-oss/green`), documented at [seb.io](https://seb.io/) and [designlibrary.sebgroup.com](https://designlibrary.sebgroup.com/).

### Core Brand & Accent Colors
| Role | Name | Hex | Notes |
| :--- | :--- | :--- | :--- |
| **Brand Green** | Green | `#60CD18` | Signature SEB accent (use sparingly; avoid small white text directly on `#60CD18` for WCAG contrast) |
| **Green Hover / Accent** | Dark Green 1 | `#45B400` | Secondary green accent |
| **Accessible Green** | Dark Green 2 | `#308800` | Better contrast for buttons/badges with white text |
| **Primary Links / Actions** | Link Blue | `#0062BC` | Primary interactive links on light backgrounds |
| **Supporting Blue** | Blue / Dark Blue 1 & 2 | `#41B0EE` / `#0092E1` / `#007AC7` | Charts, highlights, secondary actions |

### Surfaces & Neutral Greyscale (Base 900 → 100)
SEB's UI relies heavily on **crisp white and light neutral grey surfaces** with high-contrast dark charcoal ink, letting `#60CD18` pop as a focused brand accent:

| Token | Hex | Typical Use |
| :--- | :--- | :--- |
| **White** | `#FFFFFF` | Cards, panels, primary canvas |
| **Base 100** | `#F8F8F8` | Page background / subtle surface |
| **Light Grey** | `#EEEEEE` | Secondary page background |
| **Base 200 / 300 / 400** | `#E9E9E9` / `#DEDEDE` / `#CECECE` | Dividers, borders, input strokes |
| **Base 500 / 600 / 700** | `#ADADAD` / `#868686` / `#494949` | Muted labels, metadata, icons |
| **Base 800** | `#333333` | Default body text |
| **Base 900** | `#1A1A1A` | Headings, dark header bars, primary ink |
| **Dark Mode Surface** | `#121212` | Optional dark mode background |

### Semantic / Feedback Colors
| Role | Hex | Variants |
| :--- | :--- | :--- |
| **Warning / Notice** | `#FFC500` | `#FFB400`, `#F8A000` |
| **Error / Alert** | `#F03529` | `#D81A1A`, `#BB000C`, error text `#9F000A` |

---

## 2. How This Compares to Our Current Databricks App
Right now `seb-kort-customer-signals` (`index.html` & `dashboard.html`) uses a **dark forest-teal palette** (`#112d2b` / `#123d2e` header, `#126348` buttons, `#f2f5f4` background).

To feel immediately like **seb.se / SEB Green Design System** (without touching code yet):
1. **Header bar:** Switch from teal `#112d2b` to crisp SEB charcoal **`#1A1A1A`** (or clean **`#FFFFFF`** with a `#DEDEDE` bottom border) paired with a **`#60CD18`** SEB Green accent bar/badge.
2. **Page & card surfaces:** Use **`#F8F8F8`** page background with **`#FFFFFF`** cards and **`#DEDEDE`** borders (neutral grey instead of green-tinted `#d3e0dd`).
3. **Typography:** Use **`#1A1A1A`** for headings, **`#333333`** for body text, and **`#494949`** for secondary metadata.
4. **Interactive actions & links:** Use **`#308800`** (or `#1A1A1A`) for primary buttons and **`#0062BC`** for inline links, reserving **`#60CD18`** for brand accents/badges/active highlights (paired with `#1A1A1A` dark text so contrast stays WCAG AA compliant).
5. **Status / trend alerts:** Use SEB's `#FFC500` (warning) and `#F03529` / `#9F000A` (negative/alert).

---

## 3. Legality of Using SEB's Exact Brand Colors

> **Disclaimer:** This is general legal research for hackathon planning, not formal legal advice.

### A. Trademark Law on Brand Colors (EU & Sweden)
- **Can a color be trademarked?** Yes — both the **EUIPO** (EU) and **PRV** (Sweden) allow registration of **colour marks** (*färgmärken*), either a single shade or a specific color combination.
- **High legal threshold:** Under EU case law (*Libertel* and *Heidelberger Bauchemie*), standalone colors are not inherently distinctive; a company must prove **acquired distinctiveness** through extensive market use and define the shade precisely (e.g., Pantone).
- **What trademark infringement actually requires:** Trademark protection targets **unauthorized commercial use in the course of trade** that causes a **likelihood of confusion** (or unfair advantage/dilution of a famous mark) among consumers.

### B. Open-Source License of SEB's Green Design System
- SEB's official Green Design System repository (`seb-oss/green`) is published under the **Apache License 2.0**.
- That allows using the design system's code and CSS color tokens, **but Apache-2.0 Section 6 explicitly excludes trademark rights**: it does *not* grant permission to use SEB's trade names, trademarks, or official logos.

### C. Practical Rules for Our Hackathon Demo vs. Public/Commercial Use
- **For today's hackathon demo (very low risk / standard practice):**
  - We are building a **non-commercial internal PoC specifically for SEB's official hackathon challenge**, presented to SEB's Acting CPO and hackathon jury.
  - Using SEB's exact **color palette** (`#60CD18`, `#308800`, `#1A1A1A`, `#F8F8F8`, `#0062BC`) from their public Green Design System is completely appropriate.
- **Guardrails to keep it clean & compliant:**
  1. **Keep the prototype label visible:** Always display `"Hackathon prototype · Synthetic data"` so no one could confuse it with an official public SEB banking site (this also matches [Hackathon_Platform_Usage_Guidelines.pdf](file:///Users/tony/Desktop/databricks-hackathon/Hackathon_Platform_Usage_Guidelines.pdf)).
  2. **Avoid copying the official SEB trademarked logo** if the repo or demo video is made public — stick to the color palette and plain text labels (`SEB Kort Hackathon Prototype`) unless SEB explicitly approves logo use.
  3. **If you ever commercialize this as an independent startup** (outside SEB), swap out SEB's signature `#60CD18` + visual identity for your own neutral brand palette before going to market.

---

## 4. Reference Links (Verify Yourself)
- **SEB Sweden:** https://seb.se/
- **SEB Green Design System Portal:** https://seb.io/
- **SEB DesignLibrary:** https://designlibrary.sebgroup.com/
- **SEB Open-Source Green Design System (GitHub, Apache-2.0):** https://github.com/seb-oss/green
- **Apache License 2.0 (see Section 6 — Trademarks):** https://www.apache.org/licenses/LICENSE-2.0
- **EUIPO Trade Mark Guidelines (Colour Marks):** https://guidelines.euipo.europa.eu/
- **PRV (Swedish Intellectual Property Office — Trademarks):** https://www.prv.se/en/trademarks/

# Product Context — JAS Funnel & JAS Tools

## 1. Purpose

Establish the strategic, commercial, and ecosystem context for **JAS Funnel** (`JAS-TOOL-001`), the inaugural public utility in the **JAS Tools** portfolio by **JAS Connect**.

Related: [PRD.md](PRD.md) | [JAS_INTEGRATION.md](../04-data/JAS_INTEGRATION.md) | [COMMUNITY_NETWORK.md](../04-data/COMMUNITY_NETWORK.md)

## 2. Company Context: JAS Connect

- **Platform:** [JAS Connect](https://www.jasconnect.co.in)
- **Core Mission:** B2B opportunity intelligence, prioritization, and managed Go-To-Market (GTM) platform.
- **How JAS Helps Businesses:** Identifies relevant commercial opportunities, surfaces supporting evidence, prioritizes prospects, qualifies requirements, and executes appropriate commercial next steps.
- **Community:** JAS operates a community for founders, business leaders, and industry professionals at `https://www.jasconnect.co.in/community`.

## 3. Strategic Purpose of JAS Tools

JAS Tools is a planned portfolio of 20–50 free public business utilities (calculators, assessments, procurement utilities, requirement generators, and industry-specific tools) designed to serve five strategic objectives:

1. **Operational Value:** Deliver immediate, practical value without registration friction.
2. **Organic Discovery:** Attract relevant B2B founders, sales leaders, and operators via search and sharing.
3. **First-Party Commercial Requirements:** Provide a trusted, voluntary mechanism for businesses to submit real commercial needs (`JF-REQ-001`).
4. **Authorized Market Intelligence:** Collect optional, categorized, non-identifying research contributions (`JF-DATA-003`).
5. **Ecosystem Growth:** Expand JAS Community, register interest in a contributor network, and build a future network of businesses and service providers (`JF-NET-001`).

```mermaid
flowchart LR
    V["B2B Visitor"] --> T["Free JAS Tool (JAS Funnel)"]
    T --> Val["Immediate Operational Value"]
    T --> Req["Voluntary Business Requirement"]
    T --> Res["Optional Research Band"]
    T --> Net["Community / Contributor / Provider Interest"]
    Req --> JAS["JAS Verification & Managed GTM / Authorized Matching"]
```

## 4. Product Identity (`JAS-TOOL-001`)

| Attribute                | Value                                                    | Status                              |
| :----------------------- | :------------------------------------------------------- | :---------------------------------- |
| **Product Name**         | JAS Funnel                                               | `CONFIRMED`                         |
| **Full Title**           | JAS Funnel — Sales Funnel & Revenue Gap Calculator       | `CONFIRMED`                         |
| **Tool ID**              | `JAS-TOOL-001`                                           | `CONFIRMED`                         |
| **Tagline**              | Know your gap. Plan your growth.                         | `CONFIRMED`                         |
| **Proposed Repository**  | `jas-funnel`                                             | `PROPOSED — PENDING OWNER APPROVAL` |
| **Proposed Domain**      | `tools.jasconnect.co.in`                                 | `PROPOSED — PENDING OWNER APPROVAL` |
| **Canonical Tool Route** | `/funnel` (previous slug: `/sales-funnel-calculator`)    | `PROPOSED — PENDING OWNER APPROVAL` |
| **Business Model**       | Completely free public utility, no registration required | `CONFIRMED`                         |

## 5. Target Audience

- **Primary Commercial Target:** International B2B businesses potentially requiring managed GTM and qualified meeting-generation services.
- **Broader Utility Audience:** Founders, sales managers, business owners, agencies, consultants, SaaS companies, IT service providers, and manufacturers across industries and geographies.

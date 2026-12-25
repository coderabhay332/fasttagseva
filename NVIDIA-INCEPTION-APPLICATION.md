# NVIDIA Inception Application — Draft

> Fill every [BRACKET]. Keep claims true: reviewers may ask for a demo.

## Company Name
TagSeva — https://tagseva.com

## One-line Pitch
AI-powered FASTag issuance platform that verifies vehicle documents and checks vehicle history (challans, ownership, compliance) automatically, cutting onboarding from days to minutes.

## Problem
Getting a FASTag in India means manual KYC: agents check RC, ID and vehicle photos by eye. That is slow, costly and prone to fraud (forged or mismatched documents, vehicles with pending challans or blacklisted records). Issuers and fleet operators have no fast, reliable way to judge a vehicle's risk before issuing.

## Solution
TagSeva offers end-to-end digital FASTag issuance with an AI verification layer:

1. **AI document verification** — customers upload their RC, ID proof and vehicle photos. Our AI pipeline:
   - extracts fields with OCR (registration number, owner name, chassis/engine number, validity dates)
   - cross-checks the extracted data against what the customer entered and between documents
   - spots tampering, blurry or invalid uploads, and mismatches
   - gives a confidence score, auto-approves clean cases and sends risky ones to human review
2. **AI vehicle history intelligence** — using the registration number, we gather and analyse:
   - pending and past traffic challans
   - registration, insurance and PUC status
   - ownership history and blacklist/hypothecation flags
   - an overall vehicle risk score shown to the admin and the customer
3. **Operations platform** — online payments (UPI), delivery tracking and an admin dashboard.

## How We Use AI
- **Computer vision / OCR:** [model/service you use, e.g. PaddleOCR / custom model / cloud OCR] for document field extraction
- **Document forgery and quality detection:** [model/approach]
- **LLM / reasoning layer:** [model] turns extracted fields and history records into a verification decision and summary
- **Risk scoring:** [rules + ML model] built on challan and compliance data

## Planned Use of NVIDIA Technology
- **NVIDIA NIM** to serve OCR, vision and LLM models with lower latency and cost
- **TAO Toolkit LPRNet / LPDNet** to read number plates from vehicle photos and match them to the RC
- **TensorRT / Triton Inference Server** for GPU inference at scale as volume grows
- **NVIDIA cloud credits / DGX Cloud** to fine-tune document models on Indian RC/ID formats
- Later: **DeepStream** for toll-plaza / fleet camera analytics

## Tech Stack
- Frontend: React + TypeScript
- Backend: Node.js + TypeScript (Express), REST API
- Infra: AWS Elastic Beanstalk, CloudFront (HTTPS), Cloudflare Worker
- Payments: UPI integration with webhooks
- AI: [list exact models/services]

## Stage & Traction
- Stage: [MVP live / beta / revenue]
- Users / applications processed: [number]
- Revenue: [if any]
- Partners: [issuing bank / aggregator, if any]

## Team
- [Name] — [role, background]
- [Name] — [role, background]
- Team size: [N] (at least 1 developer needed)

## Funding
[Bootstrapped / pre-seed amount / investors]

## Market
India has more than [X] crore registered vehicles, and FASTag is mandatory at toll plazas. Every new vehicle, replacement tag and fleet onboarding needs KYC. The same AI verification engine can also serve insurance, used-car marketplaces, fleet financing and RTO services.

## What We Want From Inception
GPU cloud credits for model training, help optimising inference with NIM/TensorRT, a path to NVIDIA's VC network, and co-marketing.

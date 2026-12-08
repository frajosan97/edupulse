<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <title>Software Subscription Agreement — {{ $documentNumber }}</title>

    <style>
        /* ============================================================
         * Page setup — footer is handled by the @page bottom-center
         * margin box so it can NEVER overlap body content.
         * ============================================================ */
        @page {
            size: A4;
            margin: 22mm 18mm 28mm 18mm;

            @bottom-left {
                content: "{{ $landlord['company_name'] }}";
                font-family: 'DejaVu Sans', sans-serif;
                font-size: 7pt;
                color: #94a3b8;
                border-top: 0.5pt solid #d9e0e8;
                padding-top: 4pt;
                width: 33%;
            }

            @bottom-center {
                content: "{{ $documentNumber }}  •  Confidential";
                font-family: 'DejaVu Sans', sans-serif;
                font-size: 7pt;
                color: #94a3b8;
                border-top: 0.5pt solid #d9e0e8;
                padding-top: 4pt;
                width: 34%;
            }

            @bottom-right {
                content: "Page " counter(page) " of " counter(pages);
                font-family: 'DejaVu Sans', sans-serif;
                font-size: 7pt;
                color: #94a3b8;
                border-top: 0.5pt solid #d9e0e8;
                padding-top: 4pt;
                width: 33%;
                text-align: right;
            }
        }

        @page :first {
            @bottom-left {
                content: "";
                border: none;
            }

            @bottom-center {
                content: "";
                border: none;
            }

            @bottom-right {
                content: "Page " counter(page) " of " counter(pages);
                border: none;
            }
        }

        /* ============================================================
         * Base
         * ============================================================ */
        * {
            box-sizing: border-box;
        }

        html,
        body {
            margin: 0;
            padding: 0;
        }

        body {
            font-family: 'DejaVu Serif', Georgia, serif;
            font-size: 9.5pt;
            line-height: 1.65;
            color: #1e293b;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
        }

        h1,
        h2,
        h3,
        h4 {
            font-family: 'DejaVu Sans', sans-serif;
            color: #0f172a;
            page-break-after: avoid;
            break-after: avoid;
        }

        p {
            margin: 0 0 7pt;
            text-align: justify;
            text-justify: inter-word;
            orphans: 3;
            widows: 3;
        }

        ul,
        ol {
            margin: 4pt 0 8pt 20pt;
            padding: 0;
        }

        li {
            margin: 2pt 0;
        }

        strong {
            color: #0f172a;
        }

        .small {
            font-size: 8pt;
            color: #64748b;
        }

        .muted {
            color: #64748b;
        }

        .nowrap {
            white-space: nowrap;
        }

        /* ============================================================
         * Cover page — sits on its own page, no header/footer clutter
         * ============================================================ */
        .cover {
            page-break-after: always;
            break-after: page;
            padding-top: 25mm;
            text-align: center;
        }

        .cover .brand {
            font-family: 'DejaVu Sans', sans-serif;
            font-size: 9pt;
            letter-spacing: 4pt;
            text-transform: uppercase;
            color: #64748b;
            margin-bottom: 55mm;
        }

        .cover h1 {
            font-size: 26pt;
            font-weight: 300;
            letter-spacing: 1pt;
            color: #0f172a;
            margin: 0 0 6pt;
            line-height: 1.2;
        }

        .cover .subtitle {
            font-family: 'DejaVu Sans', sans-serif;
            font-size: 10pt;
            color: #64748b;
            letter-spacing: 1pt;
            margin-bottom: 55mm;
        }

        .cover .rule {
            width: 40mm;
            height: 0.5pt;
            background: #cbd5e1;
            margin: 0 auto 12pt;
        }

        .cover-meta {
            font-family: 'DejaVu Sans', sans-serif;
            font-size: 8pt;
            color: #64748b;
            margin-top: 6pt;
        }

        .cover-meta strong {
            color: #0f172a;
            font-weight: 600;
        }

        .confidential-banner {
            font-family: 'DejaVu Sans', sans-serif;
            font-size: 7pt;
            letter-spacing: 2pt;
            text-transform: uppercase;
            color: #b91c1c;
            border: 0.5pt solid #fecaca;
            background: #fef2f2;
            padding: 4pt 10pt;
            display: inline-block;
            margin-top: 40mm;
        }

        /* ============================================================
         * Document control table
         * ============================================================ */
        .doc-control {
            width: 100%;
            border-collapse: collapse;
            font-family: 'DejaVu Sans', sans-serif;
            font-size: 8pt;
            margin: 0 0 18pt;
            border: 0.5pt solid #e2e8f0;
        }

        .doc-control th {
            background: #f1f5f9;
            color: #475569;
            text-align: left;
            padding: 5pt 8pt;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.5pt;
            font-size: 7pt;
            border-bottom: 0.5pt solid #e2e8f0;
        }

        .doc-control td {
            padding: 5pt 8pt;
            border-bottom: 0.5pt solid #e2e8f0;
            color: #1e293b;
        }

        .doc-control td:first-child {
            width: 30%;
            color: #64748b;
        }

        .doc-control tr:last-child td {
            border-bottom: none;
        }

        /* ============================================================
         * Section headings
         * ============================================================ */
        h2 {
            font-size: 11pt;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.8pt;
            margin: 22pt 0 8pt;
            padding-bottom: 5pt;
            border-bottom: 1pt solid #0f172a;
            page-break-after: avoid;
        }

        h2:first-of-type {
            margin-top: 0;
        }

        h3 {
            font-size: 10pt;
            font-weight: 600;
            margin: 14pt 0 4pt;
            color: #0f172a;
        }

        .clause {
            margin-bottom: 14pt;
        }

        .clause-number {
            font-family: 'DejaVu Sans', sans-serif;
            font-weight: 600;
            color: #0f172a;
        }

        /* ============================================================
         * Parties
         * ============================================================ */
        .parties {
            width: 100%;
            border-collapse: collapse;
            margin: 12pt 0;
            page-break-inside: avoid;
        }

        .parties td {
            width: 50%;
            border: 0.5pt solid #e2e8f0;
            padding: 10pt 12pt;
            vertical-align: top;
            font-size: 9pt;
        }

        .parties td:first-child {
            border-right: none;
        }

        .label {
            font-family: 'DejaVu Sans', sans-serif;
            font-weight: 600;
            color: #64748b;
            font-size: 7pt;
            text-transform: uppercase;
            letter-spacing: 0.8pt;
            margin-bottom: 6pt;
        }

        .party-name {
            font-family: 'DejaVu Sans', sans-serif;
            font-size: 11pt;
            font-weight: 600;
            color: #0f172a;
            margin-bottom: 8pt;
            line-height: 1.3;
        }

        .parties p {
            margin: 3pt 0;
            text-align: left;
            font-size: 8.5pt;
        }

        /* ============================================================
         * Data tables
         * ============================================================ */
        table.data {
            width: 100%;
            border-collapse: collapse;
            margin: 10pt 0 14pt;
            font-family: 'DejaVu Sans', sans-serif;
            font-size: 8pt;
            page-break-inside: avoid;
        }

        table.data thead {
            display: table-header-group;
        }

        table.data th {
            background: #0f172a;
            color: #ffffff;
            text-align: left;
            padding: 6pt 8pt;
            font-weight: 600;
            font-size: 7.5pt;
            text-transform: uppercase;
            letter-spacing: 0.5pt;
        }

        table.data td {
            border-bottom: 0.5pt solid #e2e8f0;
            padding: 6pt 8pt;
            vertical-align: top;
        }

        table.data tbody tr:nth-child(even) td {
            background: #f8fafc;
        }

        table.data td.right,
        table.data th.right {
            text-align: right;
        }

        .total-row td {
            font-weight: 700;
            background: #f1f5f9 !important;
            border-top: 1.5pt solid #0f172a;
            border-bottom: none;
            font-size: 9pt;
        }

        /* ============================================================
         * Callouts
         * ============================================================ */
        .callout {
            background: #f8fafc;
            border-left: 2pt solid #0f172a;
            padding: 9pt 12pt;
            margin: 10pt 0;
            font-size: 8.5pt;
            page-break-inside: avoid;
        }

        .callout-warn {
            background: #fffbeb;
            border-left-color: #d97706;
        }

        /* ============================================================
         * Signature block — never split across pages
         * ============================================================ */
        .signature-block {
            page-break-inside: avoid;
            margin-top: 22pt;
        }

        .signature-table {
            width: 100%;
            border-collapse: collapse;
        }

        .signature-table td {
            width: 50%;
            padding: 0 16pt 0 0;
            vertical-align: top;
            font-family: 'DejaVu Sans', sans-serif;
            font-size: 8.5pt;
        }

        .signature-table td:last-child {
            padding: 0 0 0 16pt;
        }

        .signature-title {
            font-size: 7.5pt;
            font-weight: 600;
            color: #0f172a;
            text-transform: uppercase;
            letter-spacing: 0.8pt;
            margin-bottom: 4pt;
        }

        .signature-party {
            font-size: 9pt;
            color: #0f172a;
            margin-bottom: 18pt;
            font-weight: 600;
        }

        .signature-line {
            border-bottom: 0.75pt solid #64748b;
            height: 36pt;
            margin-bottom: 3pt;
        }

        .signature-label {
            font-size: 7pt;
            color: #64748b;
            text-transform: uppercase;
            letter-spacing: 0.5pt;
            margin-bottom: 10pt;
        }

        .signature-field {
            font-size: 8.5pt;
            margin: 7pt 0;
            color: #1e293b;
        }

        .signature-field span {
            color: #64748b;
            display: inline-block;
            min-width: 55pt;
        }

        .stamp-box {
            border: 0.5pt dashed #94a3b8;
            height: 50pt;
            margin-top: 8pt;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #94a3b8;
            font-size: 7pt;
            text-transform: uppercase;
            letter-spacing: 1pt;
            font-family: 'DejaVu Sans', sans-serif;
        }

        /* ============================================================
         * Watermark — diagonal, low opacity, doesn't block text
         * ============================================================ */
        .watermark {
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%) rotate(-45deg);
            font-family: 'DejaVu Sans', sans-serif;
            font-size: 60pt;
            font-weight: 700;
            color: rgba(15, 23, 42, 0.04);
            letter-spacing: 8pt;
            text-transform: uppercase;
            z-index: -1;
            pointer-events: none;
            white-space: nowrap;
        }

        .page-break {
            page-break-before: always;
        }
    </style>
</head>

<body>

    {{-- ============ WATERMARK ============ --}}
    <div class="watermark">{{ $tenant->status === 'active' ? 'EXECUTED' : 'DRAFT' }}</div>

    {{-- ============================================================
    COVER PAGE
    ============================================================ --}}
    <div class="cover">
        <div class="brand">{{ $landlord['company_name'] }}</div>

        <h1>Software Subscription<br>Agreement</h1>

        <div class="subtitle">
            School Management System — Subscription, Hosting &amp; Support
        </div>

        <div class="rule"></div>

        <div class="cover-meta">
            Document No. <strong>{{ $documentNumber }}</strong><br>
            Version <strong>{{ $documentVersion }}</strong>
            &nbsp;•&nbsp;
            Effective <strong>{{ $effectiveDate->format('d F Y') }}</strong>
        </div>

        <div class="cover-meta" style="margin-top: 18pt;">
            Prepared for <strong>{{ $tenant->name }}</strong>
        </div>

        <div class="confidential-banner">
            Confidential — For the parties named herein only
        </div>
    </div>

    {{-- ============================================================
    DOCUMENT CONTROL
    ============================================================ --}}
    <table class="doc-control">
        <tr>
            <th colspan="2">Document Control</th>
        </tr>
        <tr>
            <td>Document Number</td>
            <td><strong>{{ $documentNumber }}</strong></td>
        </tr>
        <tr>
            <td>Document Type</td>
            <td>Software Subscription Agreement</td>
        </tr>
        <tr>
            <td>Version</td>
            <td>{{ $documentVersion }}</td>
        </tr>
        <tr>
            <td>Effective Date</td>
            <td>{{ $effectiveDate->format('d F Y') }}</td>
        </tr>
        <tr>
            <td>Generated</td>
            <td>{{ $generatedAt->format('d F Y, H:i') }} {{ config('app.timezone') }}</td>
        </tr>
        <tr>
            <td>Document Checksum</td>
            <td><code style="font-size: 7.5pt; color: #475569;">{{ $documentHash }}</code></td>
        </tr>
    </table>

    {{-- ============================================================
    PARTIES
    ============================================================ --}}
    <p>
        This Software Subscription Agreement (the <strong>"Agreement"</strong>) is made and entered into
        on <strong>{{ $effectiveDate->format('d F Y') }}</strong> between the parties identified below,
        and governs the provision and use of the school management software platform described herein.
    </p>

    <table class="parties">
        <tr>
            <td>
                <div class="label">Service Provider</div>
                <div class="party-name">{{ $landlord['company_name'] }}</div>

                @if (!empty($landlord['company_registration_number']))
                    <p><span class="muted">Registration No:</span> {{ $landlord['company_registration_number'] }}</p>
                @endif
                @if (!empty($landlord['company_address']))
                    <p>{{ $landlord['company_address'] }}</p>
                @endif
                @if (!empty($landlord['company_email']))
                    <p><span class="muted">Email:</span> {{ $landlord['company_email'] }}</p>
                @endif
                @if (!empty($landlord['company_phone']))
                    <p><span class="muted">Phone:</span> {{ $landlord['company_phone'] }}</p>
                @endif
            </td>

            <td>
                <div class="label">Institution (Client)</div>
                <div class="party-name">{{ $tenant->name }}</div>

                @if ($tenant->institution_type)
                    <p><span class="muted">Type:</span> {{ ucfirst(str_replace('_', ' ', $tenant->institution_type)) }}</p>
                @endif
                @if ($tenant->email)
                    <p><span class="muted">Email:</span> {{ $tenant->email }}</p>
                @endif
                @if ($tenant->phone)
                    <p><span class="muted">Phone:</span> {{ $tenant->phone }}</p>
                @endif
                @if ($tenant->address)
                    <p><span class="muted">Address:</span> {{ $tenant->address }}</p>
                @endif
                @if ($tenant->contact_name)
                    <p><span class="muted">Contact:</span> {{ $tenant->contact_name }}</p>
                @endif
            </td>
        </tr>
    </table>

    {{-- ============================================================
    1. DEFINITIONS
    ============================================================ --}}
    <h2>1. Definitions</h2>
    <p><span class="clause-number">1.1</span> <strong>"Platform"</strong> means the hosted school management software,
        including the modules selected in Schedule A, provided by the Service Provider.</p>
    <p><span class="clause-number">1.2</span> <strong>"Subscription Period"</strong> means the billing period specified
        in Schedule B, commencing on the activation date confirmed in the System.</p>
    <p><span class="clause-number">1.3</span> <strong>"Client Data"</strong> means all data, records and content
        uploaded to or created within the Platform by the Institution or its authorized users.</p>
    <p><span class="clause-number">1.4</span> <strong>"Module"</strong> means an individual functional component of the
        Platform that the Institution is licensed to use.</p>

    {{-- ============================================================
    2. SUBSCRIPTION
    ============================================================ --}}
    <h2>2. Subscription and Access Rights</h2>
    <p><span class="clause-number">2.1</span> Subject to payment of the applicable fees and compliance with this
        Agreement, the Service Provider grants the Institution a limited, non-exclusive, non-transferable and revocable
        right to access and use the Platform for its internal administrative and educational purposes during the
        Subscription Period.</p>
    <p><span class="clause-number">2.2</span> Access is limited to the modules listed in <strong>Schedule A</strong>.
        The Institution shall not:</p>
    <ul>
        <li>Resell, sublicense, or provide access to the Platform to third parties;</li>
        <li>Reverse engineer, decompile, or attempt to extract source code from the Platform;</li>
        <li>Use the Platform in any manner that violates applicable laws or third-party rights.</li>
    </ul>

    {{-- ============================================================
    3. FEES
    ============================================================ --}}
    <h2>3. Fees, Billing and Payment</h2>
    <p><span class="clause-number">3.1</span> The Institution shall pay the subscription fees set out in
        <strong>Schedule B</strong>. Unless otherwise agreed in writing:
    </p>
    <ul>
        <li>Invoices are due within <strong>thirty (30) days</strong> of the invoice date;</li>
        <li>Fees are exclusive of any applicable taxes, which shall be added where required by law;</li>
        <li>Fees are non-refundable except where required by applicable law.</li>
    </ul>
    <p><span class="clause-number">3.2</span> The Service Provider may suspend access to the Platform where undisputed
        fees remain overdue by more than thirty (30) days, following written notice to the Institution.</p>

    {{-- ============================================================
    4. OBLIGATIONS
    ============================================================ --}}
    <h2>4. Responsibilities of the Service Provider</h2>
    <p><span class="clause-number">4.1</span> The Service Provider shall:</p>
    <ul>
        <li>Provide access to the Platform and the subscribed modules during the Subscription Period;</li>
        <li>Maintain industry-standard security and availability measures for the Platform;</li>
        <li>Provide technical support through the agreed support channels during business hours;</li>
        <li>Notify the Institution of material changes to the Platform or this Agreement with reasonable advance notice;
        </li>
        <li>Maintain appropriate safeguards for Client Data in accordance with Clause 6.</li>
    </ul>

    <h2>5. Responsibilities of the Institution</h2>
    <p><span class="clause-number">5.1</span> The Institution shall:</p>
    <ul>
        <li>Provide accurate and current information required for account setup and billing;</li>
        <li>Be responsible for the confidentiality of user credentials issued under its account;</li>
        <li>Ensure that its use of the Platform complies with applicable laws, including data protection law;</li>
        <li>Obtain all necessary consents and lawful bases for providing personal data to the Platform;</li>
        <li>Pay all applicable fees when due under Clause 3;</li>
        <li>Promptly notify the Service Provider of any suspected unauthorized access or security incident.</li>
    </ul>

    {{-- ============================================================
    6. DATA PROTECTION
    ============================================================ --}}
    <h2>6. Data Protection and Confidentiality</h2>
    <p><span class="clause-number">6.1</span> The Institution acts as the <strong>data controller</strong> for personal
        data relating to its students, parents, guardians and staff. The Service Provider acts as a <strong>data
            processor</strong> and shall process Client Data only on the Institution's documented instructions, except
        where required by law.</p>
    <p><span class="clause-number">6.2</span> Both parties shall comply with the <strong>Kenya Data Protection Act,
            2019</strong> and its regulations. Where required, the parties shall execute a separate Data Processing
        Agreement which shall form part of this Agreement.</p>
    <p><span class="clause-number">6.3</span> Each party shall keep confidential all non-public information received
        from the other and shall not disclose it except as permitted by this Agreement or required by law.</p>

    {{-- ============================================================
    7. IP
    ============================================================ --}}
    <h2>7. Intellectual Property</h2>
    <p><span class="clause-number">7.1</span> All rights, title and interest in and to the Platform, including source
        code, design, documentation and trademarks, remain the exclusive property of the Service Provider or its
        licensors. This Agreement does not grant any ownership interest in the Platform to the Institution.</p>
    <p><span class="clause-number">7.2</span> The Institution retains all rights in the Client Data it uploads to the
        Platform.</p>

    {{-- ============================================================
    8. AVAILABILITY
    ============================================================ --}}
    <h2>8. Availability and Support</h2>
    <p><span class="clause-number">8.1</span> The Service Provider shall use commercially reasonable efforts to maintain
        the availability of the Platform. Scheduled maintenance, third-party service interruptions, internet
        connectivity issues and events outside the Service Provider's reasonable control may affect availability. Any
        specific uptime commitments shall be set out in a separate Service Level Agreement where applicable.</p>

    {{-- ============================================================
    9. TERM & TERMINATION
    ============================================================ --}}
    <h2>9. Term, Suspension and Termination</h2>
    <p><span class="clause-number">9.1</span> This Agreement commences on the activation date and continues for the
        Subscription Period set out in Schedule B, renewing automatically for successive periods unless either party
        provides written notice of non-renewal at least thirty (30) days before the end of the then-current period.</p>
    <p><span class="clause-number">9.2</span> Either party may terminate this Agreement immediately on written notice if
        the other party commits a material breach that remains uncured for thirty (30) days after written notice, or
        becomes insolvent or ceases operations.</p>
    <p><span class="clause-number">9.3</span> On termination, the Service Provider shall make Client Data available for
        export for a period of thirty (30) days, after which it may be securely deleted, subject to any legal retention
        obligations.</p>

    {{-- ============================================================
    10. LIABILITY
    ============================================================ --}}
    <h2>10. Limitation of Liability</h2>
    <p><span class="clause-number">10.1</span> To the maximum extent permitted by applicable law, neither party shall be
        liable for indirect, incidental, special or consequential damages arising out of or in connection with this
        Agreement. Each party's aggregate liability under this Agreement shall not exceed the total fees paid or payable
        by the Institution in the twelve (12) months preceding the event giving rise to the claim. Nothing in this
        Clause limits liability for fraud, wilful misconduct, or any liability that cannot be excluded under applicable
        law.</p>

    {{-- ============================================================
    11. GOVERNING LAW
    ============================================================ --}}
    <h2>11. Governing Law and Dispute Resolution</h2>
    <p><span class="clause-number">11.1</span> This Agreement shall be governed by and construed in accordance with the
        laws of Kenya. The parties shall first attempt in good faith to resolve any dispute through senior-level
        discussions. Where a dispute cannot be resolved amicably within thirty (30) days, either party may pursue
        remedies available under Kenyan law.</p>

    {{-- ============================================================
    12. GENERAL
    ============================================================ --}}
    <h2>12. General Provisions</h2>
    <p><span class="clause-number">12.1</span> This Agreement, together with its Schedules, any Data Processing
        Agreement and any Service Level Agreement, constitutes the entire agreement between the parties and supersedes
        all prior understandings relating to its subject matter. Any amendment must be in writing and signed by
        authorized representatives of both parties. Neither party may assign this Agreement without the other's prior
        written consent, except in connection with a merger or sale of substantially all assets.</p>

    {{-- ============================================================
    SCHEDULE A
    ============================================================ --}}
    <div class="page-break"></div>

    <h2>Schedule A — Subscribed Modules</h2>

    @if ($modules->isEmpty())
        <div class="callout">
            No modules have been assigned to this Institution as of the date of this Agreement.
            Module assignments made in the System after this date shall be deemed incorporated by reference.
        </div>
    @else
        <table class="data">
            <thead>
                <tr>
                    <th style="width: 5%;">#</th>
                    <th style="width: 40%;">Module</th>
                    <th style="width: 15%;">Status</th>
                    <th style="width: 15%;" class="right">Billing</th>
                    <th style="width: 12%;" class="right">Students</th>
                    <th style="width: 13%;" class="right">Amount</th>
                </tr>
            </thead>
            <tbody>
                @foreach ($modules as $i => $assignment)
                    <tr>
                        <td>{{ $i + 1 }}</td>
                        <td>
                            <strong>{{ $assignment->module?->name ?? 'Module #' . $assignment->module_id }}</strong>
                            @if ($assignment->module?->description)
                                <div class="small">{{ \Illuminate\Support\Str::limit($assignment->module->description, 90) }}</div>
                            @endif
                        </td>
                        <td>{{ ucfirst($assignment->status) }}</td>
                        <td class="right">{{ ucfirst($assignment->billing_cycle ?? '—') }}</td>
                        <td class="right">{{ number_format((int) $assignment->student_count) }}</td>
                        <td class="right">
                            {{ $assignment->custom_amount !== null
                    ? $currency . number_format((float) $assignment->custom_amount, 2)
                    : '—' }}
                        </td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    @endif

    {{-- ============================================================
    SCHEDULE B
    ============================================================ --}}
    <h2>Schedule B — Fees and Billing Summary</h2>

    <table class="data">
        <tbody>
            <tr>
                <td style="width: 55%;">Subscription status</td>
                <td class="right"><strong>{{ ucfirst($tenant->status) }}</strong></td>
            </tr>
            <tr>
                <td>Activation date</td>
                <td class="right">{{ $tenant->activated_at?->format('d M Y') ?? '—' }}</td>
            </tr>
            <tr>
                <td>Trial period ends</td>
                <td class="right">{{ $tenant->trial_ends_at?->format('d M Y') ?? '—' }}</td>
            </tr>
            <tr>
                <td>Currency</td>
                <td class="right">{{ $tenant->currency ?? 'KES' }}</td>
            </tr>
            @if ($tenant->student_count)
                <tr>
                    <td>Total enrolled students</td>
                    <td class="right">{{ number_format((int) $tenant->student_count) }}</td>
                </tr>
            @endif
            <tr class="total-row">
                <td>Total recurring module amount</td>
                <td class="right">{{ $currency . number_format($totalAmount, 2) }}</td>
            </tr>
        </tbody>
    </table>

    <p class="small">
        Final amounts, applicable taxes and payment terms are those stated on the Institution's most recent
        invoice. In case of conflict between this Schedule and an invoice, the invoice prevails.
    </p>

    {{-- ============================================================
    ACCEPTANCE
    ============================================================ --}}
    <div class="page-break"></div>

    <h2>13. Acceptance and Signatures</h2>
    <p><span class="clause-number">13.1</span> By signing below, the authorized representatives of each party confirm
        that they have read, understood and agree to be bound by the terms of this Agreement, including its Schedules.
    </p>

    <div class="signature-block">
        <table class="signature-table">
            <tr>
                <td>
                    <div class="signature-title">For the Service Provider</div>
                    <div class="signature-party">{{ $landlord['company_name'] }}</div>

                    <div class="signature-line"></div>
                    <div class="signature-label">Authorised Signature</div>

                    <div class="signature-field"><span>Name:</span> __________________________</div>
                    <div class="signature-field"><span>Title:</span> ___________________________</div>
                    <div class="signature-field"><span>Date:</span> ____________________________</div>
                </td>

                <td>
                    <div class="signature-title">For the Institution</div>
                    <div class="signature-party">{{ $tenant->name }}</div>

                    <div class="signature-line"></div>
                    <div class="signature-label">Authorised Signature</div>

                    <div class="signature-field"><span>Name:</span> __________________________</div>
                    <div class="signature-field"><span>Title:</span> ___________________________</div>
                    <div class="signature-field"><span>Date:</span> ____________________________</div>

                    <div class="stamp-box">Official Stamp</div>
                </td>
            </tr>
        </table>
    </div>

    {{-- ============================================================
    ATTESTATION / TAMPER-EVIDENCE
    ============================================================ --}}
    <div class="callout callout-warn" style="margin-top: 20pt;">
        <strong>Document Integrity Notice</strong><br>
        This document is version-controlled and was generated from the System on
        {{ $generatedAt->format('d F Y \a\t H:i T') }}.
        The SHA-256 checksum recorded in the Document Control table above may be used to verify that this
        copy has not been altered. Any amendment requires the written agreement of both parties.
    </div>

</body>

</html>
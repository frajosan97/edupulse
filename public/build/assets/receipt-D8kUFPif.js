import{r as e}from"./rolldown-runtime-XKyaHtl9.js";import{s as t}from"./dist-Dureh8Ia.js";import{n,r,t as i}from"./jsx-runtime-JNKNqq_b.js";import{t as a}from"./button-BhlrxOC-.js";import{t as o}from"./utils-CS0EIZXx.js";import{t as s}from"./printer-CttOafUG.js";import{z as c}from"./app-b3DZELwN.js";import{a as l,i as u,o as d,r as f,s as p,t as m}from"./dialog-CO6dBlOs.js";var h=n(),g=e(r(),1),_=i(),v=`finance_receipt_format_v1`;function y(e){if(e==null)return 0;let t=typeof e==`string`?Number(e):e;return Number.isFinite(t)?t:0}function b(e){return y(e).toLocaleString(void 0,{minimumFractionDigits:2,maximumFractionDigits:2})}function x(e){if(!e)return`—`;let t=new Date(e);return Number.isNaN(t.getTime())?`—`:t.toLocaleDateString(void 0,{day:`2-digit`,month:`short`,year:`numeric`})}function S(e){return e.payment_method?.name??`—`}function C(e){return String(e??``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`).replace(/'/g,`&#39;`)}function w(e=`a4`){try{let e=window.localStorage.getItem(v);if(e===`a4`||e===`thermal`)return e}catch{}return e}function T(e){try{window.localStorage.setItem(v,e)}catch{}}function E(e){let t=e.student;return t?t.full_name?.trim()?t.full_name.trim():[t.user?.first_name,t.user?.last_name].filter(e=>!!(e&&e.trim())).join(` `).trim()||(t.user?.name?.trim()?t.user.name.trim():t.admission_number?.trim()||`—`):`—`}function D(e){let t=e.receiver;return t?t.name?.trim()?t.name.trim():[t.first_name,t.last_name].filter(e=>!!(e&&e.trim())).join(` `).trim()||null:null}function O(e){return e.allocated_amount!==void 0&&e.allocated_amount!==null?y(e.allocated_amount):(e.allocations??[]).reduce((e,t)=>e+y(t.amount),0)}function k(e){return e.unallocated_amount!==void 0&&e.unallocated_amount!==null?Math.max(0,y(e.unallocated_amount)):Math.max(0,y(e.amount)-O(e))}function A(e,t={}){let n=(t.format??`a4`)===`thermal`,r=t.institution??{},i=r.name?.trim()||`Official Payment Receipt`,a=[r.address,r.phone,r.email].filter(e=>!!(e&&e.trim())).map(C).join(` &middot; `),o=e.allocations??[],s=y(e.amount),c=O(e),l=k(e),u=C(e.currency||``),d=String(e.status??``).toLowerCase(),f=d?d.replace(/[_-]+/g,` `).replace(/\b\w/g,e=>e.toUpperCase()):`Recorded`,p=E(e),m=e.student?.admission_number??``,h=new Date().toLocaleString(void 0,{day:`2-digit`,month:`short`,year:`numeric`,hour:`2-digit`,minute:`2-digit`}),g=r.logo_url?`<img src="${C(r.logo_url)}" alt="" class="logo" />`:``,_=d===`reversed`||d===`failed`?`<div class="watermark">${C(f.toUpperCase())}</div>`:``,v=o.length>0?o.map((e,t)=>{let n=e.invoice?.invoice_number??`#${e.fee_invoice_id}`;return`
                        <tr>
                            <td class="idx">${t+1}</td>
                            <td class="mono">${C(n)}</td>
                            <td class="right mono">${u} ${C(b(e.amount))}</td>
                        </tr>`}).join(``):`<tr><td colspan="3" class="empty">No invoice allocations recorded for this receipt.</td></tr>`,w=e.reference_number?`<div class="kv"><span>Reference</span><span class="mono">${C(e.reference_number)}</span></div>`:``,T=e.financial_account?.name?`<div class="kv"><span>Account</span><span>${C(e.financial_account.name)}</span></div>`:``,A=t.printedBy?.trim()||D(e),j=A?`<div>Issued by: <strong>${C(A)}</strong></div>`:``,M=n?`
            @page { size: 80mm auto; margin: 4mm; }
            body { width: 72mm; margin: 0 auto; font-size: 11px; }
            .card { border: none; padding: 0; }
            .head { text-align: center; border-bottom: 1px dashed #94a3b8; padding-bottom: 8px; margin-bottom: 8px; }
            .logo { height: 34px; width: auto; margin: 0 auto 6px; display: block; object-fit: contain; }
            .title { font-size: 13px; font-weight: 700; margin: 0; }
            .subtitle { font-size: 9px; color: #475569; margin-top: 2px; }
            .receipt-tag { font-size: 10px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #0F5C4D; margin-top: 6px; }
            .grid { display: block; }
            .kv { display: flex; justify-content: space-between; gap: 6px; padding: 2px 0; }
            .section { border-top: 1px dashed #cbd5e1; padding-top: 6px; margin-top: 6px; }
            table { width: 100%; border-collapse: collapse; margin-top: 4px; }
            th, td { padding: 3px 0; text-align: left; font-size: 10px; border-bottom: 1px dotted #e2e8f0; }
            th { font-size: 9px; text-transform: uppercase; color: #64748b; }
            .totals { margin-top: 6px; border-top: 1px dashed #94a3b8; padding-top: 6px; }
            .grand { font-size: 12px; font-weight: 700; border-top: 1px solid #0f172a; margin-top: 4px; padding-top: 4px; }
            .footer { margin-top: 10px; text-align: center; font-size: 9px; color: #64748b; border-top: 1px dashed #cbd5e1; padding-top: 6px; }
            .sig { display: none; }
        `:`
            @page { size: A4 portrait; margin: 18mm 18mm 16mm; }
            body { max-width: 174mm; margin: 0 auto; font-size: 12px; }
            .card { position: relative; border: none; border-radius: 0; padding: 0; }
            .head { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; border-bottom: 1.5px solid #0f172a; padding-bottom: 14px; margin-bottom: 22px; }
            .brand { display: flex; align-items: center; gap: 12px; }
            .logo { height: 46px; width: auto; object-fit: contain; }
            .title { font-size: 18px; font-weight: 700; margin: 0; color: #0f172a; letter-spacing: -0.01em; }
            .subtitle { font-size: 11px; color: #475569; margin-top: 2px; }
            .receipt-meta { text-align: right; }
            .receipt-tag { font-size: 10px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: #0F5C4D; }
            .receipt-no { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 15px; font-weight: 700; color: #0f172a; margin-top: 3px; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 36px; margin-bottom: 24px; }
            .box { border: none; border-radius: 0; padding: 0; }
            .box-title { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #475569; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 8px; }
            .kv { display: flex; justify-content: space-between; gap: 12px; padding: 3px 0; font-size: 11.5px; }
            .kv > span:first-child { color: #64748b; }
            table { width: 100%; border-collapse: collapse; margin-top: 4px; border: none; }
            th, td { padding: 8px 4px; text-align: left; }
            th { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #475569; border-bottom: 1px solid #0f172a; }
            td { border-bottom: 1px solid #e2e8f0; }
            th.idx, td.idx { padding-left: 0; }
            th.right, td.right { padding-right: 0; }
            .totals { margin-left: auto; width: 260px; margin-top: 16px; }
            .grand { font-size: 14px; font-weight: 700; border-top: 1.5px solid #0f172a; border-bottom: 1px solid #0f172a; margin-top: 6px; padding: 7px 0; color: #0f172a; }
            .grand > span:first-child { color: #0f172a; }
            .sig { display: flex; justify-content: space-between; margin-top: 44px; padding-top: 8px; }
            .sig-line { width: 185px; border-top: 1px solid #64748b; padding-top: 5px; font-size: 10px; color: #475569; text-align: center; }
            .footer { margin-top: 24px; display: flex; justify-content: space-between; font-size: 10px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 10px; }
        `;return`<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Receipt ${C(e.receipt_number)}</title>
<style>
    * { box-sizing: border-box; }
    body {
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        color: #0f172a;
        background: #ffffff;
        line-height: 1.4;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
    }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums; }
    .right { text-align: right; }
    .idx { width: 28px; color: #64748b; font-family: ui-monospace, monospace; }
    .empty { text-align: center; color: #64748b; padding: 12px 6px; font-style: italic; }
    .watermark {
        position: absolute; top: 45%; left: 50%; transform: translate(-50%, -50%) rotate(-24deg);
        font-size: 48px; font-weight: 800; letter-spacing: 0.14em; color: rgba(220, 38, 38, 0.12);
        pointer-events: none; white-space: nowrap;
    }
    ${M}
</style>
</head>
<body>
    <div class="card">
        ${_}
        <div class="head">
            <div class="brand">
                ${g}
                <div>
                    <h1 class="title">${C(i)}</h1>
                    ${a?`<div class="subtitle">${a}</div>`:``}
                </div>
            </div>
            <div class="receipt-meta">
                <div class="receipt-tag">Payment Receipt</div>
                <div class="receipt-no">${C(e.receipt_number)}</div>
                <div class="subtitle">Status: <strong>${C(f)}</strong></div>
            </div>
        </div>

        <div class="grid">
            <div class="box section">
                <div class="box-title">Received From</div>
                <div class="kv"><span>Student</span><strong>${C(p)}</strong></div>
                ${m?`<div class="kv"><span>Admission No.</span><span class="mono">${C(m)}</span></div>`:``}
            </div>

            <div class="box section">
                <div class="box-title">Payment Info</div>
                <div class="kv"><span>Date Paid</span><span>${C(x(e.paid_at))}</span></div>
                <div class="kv"><span>Method</span><span>${C(S(e))}</span></div>
                ${T}
                ${w}
            </div>
        </div>

        <div class="section">
            <div class="box-title">Invoice Allocations</div>
            <table>
                <thead>
                    <tr>
                        <th class="idx">#</th>
                        <th>Invoice No.</th>
                        <th class="right">Amount</th>
                    </tr>
                </thead>
                <tbody>${v}</tbody>
            </table>
        </div>

        <div class="totals section">
            <div class="kv"><span>Allocated</span><span class="mono">${u} ${C(b(c))}</span></div>
            ${l>0?`<div class="kv"><span>Unallocated / Credit</span><span class="mono">${u} ${C(b(l))}</span></div>`:``}
            <div class="kv grand"><span>Total Paid</span><span class="mono">${u} ${C(b(s))}</span></div>
        </div>

        ${e.notes?`<div class="section" style="margin-top:12px;font-size:11px;color:#475569;"><strong>Notes:</strong> ${C(e.notes)}</div>`:``}

        <div class="sig">
            <div class="sig-line">Payer Signature</div>
            <div class="sig-line">Authorized Receiver</div>
        </div>

        <div class="footer">
            ${j||`<div>Thank you for your payment.</div>`}
            <div>Printed: ${C(h)}</div>
        </div>
    </div>
</body>
</html>`}function j(e,t={}){if(typeof window>`u`||typeof document>`u`)return;let n=A(e,t),r=document.createElement(`iframe`);r.setAttribute(`aria-hidden`,`true`),r.style.position=`fixed`,r.style.right=`0`,r.style.bottom=`0`,r.style.width=`0`,r.style.height=`0`,r.style.border=`0`,r.style.visibility=`hidden`,document.body.appendChild(r);let i=()=>{window.setTimeout(()=>{r.parentNode&&r.parentNode.removeChild(r)},600)},a=r.contentDocument??r.contentWindow?.document;if(!a||!r.contentWindow){i();return}a.open(),a.write(n),a.close();let o=()=>{let e=r.contentWindow;if(!e)i();else try{e.onafterprint=i,e.focus(),e.print()}finally{window.setTimeout(i,3e3)}},s=Array.from(a.images);if(s.length===0){window.setTimeout(o,80);return}let c=s.length,l=!1,u=()=>{--c,c<=0&&!l&&(l=!0,o())};s.forEach(e=>{e.complete?u():(e.addEventListener(`load`,u,{once:!0}),e.addEventListener(`error`,u,{once:!0}))}),window.setTimeout(()=>{l||(l=!0,o())},1200)}function M(e,n){let r=(0,h.c)(3),i=t(),a=e??i.props.institution??null,o=n??i.props.user?.name??i.props.auth?.user?.name??null,s;return r[0]!==a||r[1]!==o?(s={institution:a,printedBy:o},r[0]=a,r[1]=o,r[2]=s):s=r[2],s}function N({payment:e,format:t=`a4`,institution:n,printedBy:r}){let i=t===`thermal`,a=e.allocations??[],s=y(e.amount),c=O(e),l=k(e),u=r?.trim()||D(e),d=String(e.status??``).toLowerCase(),f=d?d.replace(/[_-]+/g,` `).replace(/\b\w/g,e=>e.toUpperCase()):`Recorded`,p=S(e);return(0,_.jsxs)(`div`,{className:o(`mx-auto bg-white text-slate-900`,i?`w-[300px] border border-slate-200 p-4 text-[11px]`:`w-full border border-slate-200 p-7 text-xs`),children:[(0,_.jsxs)(`div`,{className:o(`pb-3.5 mb-5`,i?`border-b border-dashed border-slate-300 text-center`:`flex items-start justify-between gap-4 border-b border-slate-900`),children:[(0,_.jsxs)(`div`,{className:o(!i&&`flex items-center gap-3`),children:[n?.logo_url&&(0,_.jsx)(`img`,{src:n.logo_url,alt:``,className:o(`object-contain`,i?`mx-auto mb-2 h-9`:`h-11`)}),(0,_.jsxs)(`div`,{children:[(0,_.jsx)(`p`,{className:o(`font-bold text-slate-900`,i?`text-sm`:`text-base`),children:n?.name?.trim()||`Official Payment Receipt`}),(n?.address||n?.phone||n?.email)&&(0,_.jsx)(`p`,{className:`mt-0.5 text-[10px] text-slate-500`,children:[n.address,n.phone,n.email].filter(Boolean).join(` · `)})]})]}),(0,_.jsxs)(`div`,{className:o(i?`mt-2`:`text-right`),children:[(0,_.jsx)(`p`,{className:`text-[10px] font-bold uppercase tracking-widest text-[#0F5C4D]`,children:`Payment Receipt`}),(0,_.jsx)(`p`,{className:`font-mono text-sm font-bold text-slate-900`,children:e.receipt_number}),(0,_.jsxs)(`p`,{className:`text-[10px] text-slate-500`,children:[`Status:`,` `,(0,_.jsx)(`span`,{className:`font-medium text-slate-700`,children:f})]})]})]}),(0,_.jsxs)(`div`,{className:o(`mb-5`,i?`space-y-3`:`grid grid-cols-2 gap-8`),children:[(0,_.jsxs)(`div`,{children:[(0,_.jsx)(`p`,{className:o(`mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-600`,!i&&`border-b border-slate-200 pb-1`),children:`Received From`}),(0,_.jsxs)(`div`,{className:`flex justify-between gap-2 py-0.5`,children:[(0,_.jsx)(`span`,{className:`text-slate-500`,children:`Student`}),(0,_.jsx)(`span`,{className:`font-medium text-slate-900`,children:E(e)})]}),e.student?.admission_number&&(0,_.jsxs)(`div`,{className:`flex justify-between gap-2 py-0.5`,children:[(0,_.jsx)(`span`,{className:`text-slate-500`,children:`Admission No.`}),(0,_.jsx)(`span`,{className:`font-mono text-slate-800`,children:e.student.admission_number})]})]}),(0,_.jsxs)(`div`,{className:o(i&&`border-t border-dashed border-slate-200 pt-2`),children:[(0,_.jsx)(`p`,{className:o(`mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-600`,!i&&`border-b border-slate-200 pb-1`),children:`Payment Info`}),(0,_.jsxs)(`div`,{className:`flex justify-between gap-2 py-0.5`,children:[(0,_.jsx)(`span`,{className:`text-slate-500`,children:`Date Paid`}),(0,_.jsx)(`span`,{className:`tabular-nums text-slate-800`,children:x(e.paid_at)})]}),(0,_.jsxs)(`div`,{className:`flex justify-between gap-2 py-0.5`,children:[(0,_.jsx)(`span`,{className:`text-slate-500`,children:`Method`}),(0,_.jsx)(`span`,{className:`text-slate-800`,children:p})]}),e.financial_account?.name&&(0,_.jsxs)(`div`,{className:`flex justify-between gap-2 py-0.5`,children:[(0,_.jsx)(`span`,{className:`text-slate-500`,children:`Account`}),(0,_.jsx)(`span`,{className:`text-slate-800`,children:e.financial_account.name})]}),e.reference_number&&(0,_.jsxs)(`div`,{className:`flex justify-between gap-2 py-0.5`,children:[(0,_.jsx)(`span`,{className:`text-slate-500`,children:`Reference`}),(0,_.jsx)(`span`,{className:`font-mono text-slate-800`,children:e.reference_number})]})]})]}),(0,_.jsxs)(`div`,{className:`mb-4`,children:[(0,_.jsx)(`p`,{className:`mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-600`,children:`Invoice Allocations`}),(0,_.jsxs)(`table`,{className:`w-full border-collapse`,children:[(0,_.jsx)(`thead`,{children:(0,_.jsxs)(`tr`,{className:`text-left text-[10px] uppercase tracking-wider text-slate-600`,children:[(0,_.jsx)(`th`,{className:`w-8 border-b border-slate-900 py-1.5 pr-2`,children:`#`}),(0,_.jsx)(`th`,{className:`border-b border-slate-900 px-2 py-1.5`,children:`Invoice`}),(0,_.jsx)(`th`,{className:`border-b border-slate-900 py-1.5 pl-2 text-right`,children:`Amount`})]})}),(0,_.jsx)(`tbody`,{className:`divide-y divide-slate-200`,children:a.length===0?(0,_.jsx)(`tr`,{children:(0,_.jsx)(`td`,{colSpan:3,className:`py-3 text-center italic text-slate-400`,children:`No invoice allocations recorded.`})}):a.map((t,n)=>(0,_.jsxs)(`tr`,{children:[(0,_.jsx)(`td`,{className:`py-1.5 pr-2 font-mono text-slate-400`,children:n+1}),(0,_.jsx)(`td`,{className:`px-2 py-1.5 font-mono text-slate-800`,children:t.invoice?.invoice_number??`#${t.fee_invoice_id}`}),(0,_.jsxs)(`td`,{className:`py-1.5 pl-2 text-right font-mono tabular-nums text-slate-900`,children:[e.currency,` `,b(t.amount)]})]},t.id))})]})]}),(0,_.jsxs)(`div`,{className:o(`space-y-1 pt-2`,!i&&`ml-auto w-60`),children:[(0,_.jsxs)(`div`,{className:`flex justify-between gap-2 text-slate-600`,children:[(0,_.jsx)(`span`,{children:`Allocated`}),(0,_.jsxs)(`span`,{className:`font-mono tabular-nums`,children:[e.currency,` `,b(c)]})]}),l>0&&(0,_.jsxs)(`div`,{className:`flex justify-between gap-2 text-slate-600`,children:[(0,_.jsx)(`span`,{children:`Unallocated / Credit`}),(0,_.jsxs)(`span`,{className:`font-mono tabular-nums`,children:[e.currency,` `,b(l)]})]}),(0,_.jsxs)(`div`,{className:`flex justify-between gap-2 border-y border-slate-900 py-1.5 text-sm font-bold text-slate-900`,children:[(0,_.jsx)(`span`,{children:`Total Paid`}),(0,_.jsxs)(`span`,{className:`font-mono tabular-nums`,children:[e.currency,` `,b(s)]})]})]}),(0,_.jsxs)(`div`,{className:`mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2.5 text-[10px] text-slate-500`,children:[(0,_.jsx)(`span`,{children:u?`Issued by: ${u}`:`Thank you for your payment.`}),(0,_.jsx)(`span`,{children:`Official receipt`})]})]})}function P({open:e,onOpenChange:t,payment:n,defaultFormat:r,autoPrint:i=!1,institution:h,printedBy:v}){let{institution:y,printedBy:b}=M(h,v),[x,S]=(0,g.useState)(()=>r??w(`a4`)),C=(0,g.useRef)(!1),E=e=>{S(e),T(e)},D=(0,g.useCallback)(()=>{j(n,{format:x,institution:y,printedBy:b})},[n,x,y,b]);return(0,g.useEffect)(()=>{if(!e){C.current=!1;return}if(!i||C.current)return;let t=window.setTimeout(()=>{C.current=!0,j(n,{format:x,institution:y,printedBy:b})},200);return()=>window.clearTimeout(t)},[e,i,n,x,y,b]),(0,_.jsx)(m,{open:e,onOpenChange:t,children:(0,_.jsxs)(f,{className:`max-w-2xl`,children:[(0,_.jsx)(d,{children:(0,_.jsxs)(`div`,{className:`flex flex-wrap items-center justify-between gap-3 pr-6`,children:[(0,_.jsxs)(`div`,{children:[(0,_.jsxs)(p,{className:`flex items-center gap-2 text-base`,children:[(0,_.jsx)(c,{className:`h-4 w-4 text-primary`}),`Receipt `,n.receipt_number]}),(0,_.jsx)(u,{className:`text-xs`,children:`Preview the formatted receipt or switch between A4 and 80mm thermal paper.`})]}),(0,_.jsx)(`div`,{className:`inline-flex rounded-lg bg-muted p-0.5`,role:`group`,"aria-label":`Receipt paper size`,children:[`a4`,`thermal`].map(e=>(0,_.jsx)(`button`,{type:`button`,onClick:()=>E(e),className:o(`rounded-md px-2.5 py-1 text-xs font-medium transition-colors`,x===e?`bg-card text-foreground shadow-xs`:`text-muted-foreground hover:text-foreground`),children:e===`a4`?`A4 Sheet`:`80mm Thermal`},e))})]})}),(0,_.jsx)(`div`,{className:`max-h-[65vh] overflow-y-auto rounded-lg bg-muted/40 p-4`,children:(0,_.jsx)(N,{payment:n,format:x,institution:y,printedBy:b})}),(0,_.jsxs)(l,{children:[(0,_.jsx)(a,{type:`button`,variant:`outline`,size:`sm`,onClick:()=>t(!1),children:`Close`}),(0,_.jsxs)(a,{type:`button`,size:`sm`,onClick:D,children:[(0,_.jsx)(s,{className:`mr-1.5 h-3.5 w-3.5`}),`Print Receipt`]})]})]})})}function F({payment:e,mode:t=`preview`,format:n,autoPrint:r=!1,onAutoPrintDone:i,label:c=`Print Receipt`,iconOnly:l=!1,variant:u=`outline`,size:d=`sm`,className:f,institution:p,printedBy:m}){let{institution:h,printedBy:v}=M(p,m),[y,b]=(0,g.useState)(!1),[x,S]=(0,g.useState)(!1),C=(0,g.useRef)(!1);return(0,g.useEffect)(()=>{if(!r||C.current)return;let a=n??w(`a4`);if(t===`direct`){let t=window.setTimeout(()=>{C.current=!0,j(e,{format:a,institution:h,printedBy:v}),i?.()},150);return()=>window.clearTimeout(t)}C.current=!0,S(!0),b(!0),i?.()},[r,t,n,e,h,v,i]),(0,_.jsxs)(_.Fragment,{children:[(0,_.jsxs)(a,{type:`button`,variant:u,size:l?`icon`:d,className:f,onClick:r=>{r.stopPropagation(),t===`direct`?j(e,{format:n??w(`a4`),institution:h,printedBy:v}):(S(!1),b(!0))},"aria-label":l?`Print receipt ${e.receipt_number}`:void 0,title:l?c:void 0,children:[(0,_.jsx)(s,{className:o(`h-3.5 w-3.5`,!l&&`mr-1.5`)}),!l&&c]}),t===`preview`&&(0,_.jsx)(P,{open:y,onOpenChange:e=>{b(e),e||S(!1)},payment:e,defaultFormat:n,autoPrint:x,institution:h,printedBy:v})]})}export{N as PaymentReceipt,F as PaymentReceiptButton,P as PaymentReceiptDialog,j as printPaymentReceipt};
#!/usr/bin/env node
// Rewrites the header nav, footer "Pages" links, header/drawer/footer CTA,
// the stylesheet/script cache-buster, the shared enquiry dialog (on pages
// with a data-enquiry trigger), and (on index.html only) the hardcoded
// mobile drawer nav across every page, from one canonical source in this
// file. Re-run after any nav or funnel change instead of hand-editing pages.
//
// Usage: node scripts/sync-nav.mjs [--dry-run]

import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const DRY_RUN = process.argv.includes("--dry-run");

// Files intentionally excluded: 2026_brand_report.html is a meta-refresh
// stub with no header/footer at all; index-draft.html is a frozen draft
// that must not be rewritten.
const EXCLUDE = new Set(["2026_brand_report.html", "index-draft.html"]);

function findHtmlFiles(dir, base = "") {
  const out = [];
  for (const entry of readdirSync(join(dir, base), { withFileTypes: true })) {
    const relPath = base ? `${base}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      out.push(...findHtmlFiles(dir, relPath));
    } else if (entry.name.endsWith(".html")) {
      out.push(relPath);
    }
  }
  return out;
}

const files = findHtmlFiles(ROOT)
  .filter((f) => !EXCLUDE.has(f))
  .sort();

function prefixFor(relPath) {
  const depth = relPath.split("/").length - 1; // segments before filename
  return "../".repeat(depth);
}

// ---- Canonical nav content (uses {{P}} as the root-relative prefix) ----

// Office tech section (hub + four service pages), listed under IT Support.
const OFFICE_TECH = [
  ["office-tech", "office-tech-solutions.html", "Office Tech Solutions"],
  ["meeting-rooms", "meeting-room-equipment-installation.html", "Meeting Room Equipment"],
  ["kiosks", "kiosk-installation.html", "Kiosk Installation"],
  ["sign-in-tablets", "sign-in-tablets.html", "Sign-in Tablets"],
  ["it-outsourcing", "office-it-outsourcing.html", "Office IT Outsourcing"]
];

function officeTechLinks(p, indent) {
  return OFFICE_TECH.map(([id, href, label]) => `${indent}<a data-page-link="${id}" href="${p}${href}">${label}</a>`).join("\n");
}

function desktopNavInner(p) {
  return `
      <a data-page-link="home" href="${p}index.html">Home</a>
      <div class="nav-dropdown">
        <a class="nav-dropdown-toggle" data-page-link="services" href="${p}services.html">Solutions</a>
        <div class="nav-dropdown-panel nav-dropdown-panel-grouped" aria-label="Solutions">
          <div class="nav-dropdown-group">
            <p class="nav-dropdown-group-title">Business Systems</p>
            <a data-page-link="business-systems" href="${p}business-systems.html">Business Systems</a>
            <a data-page-link="crm" href="${p}crm-integrations.html">CRM &amp; Integrations</a>
          </div>
          <div class="nav-dropdown-group">
            <p class="nav-dropdown-group-title">Websites &amp; Ecommerce</p>
            <a data-page-link="web" href="${p}web-design.html">Web Design</a>
            <a data-page-link="ecommerce" href="${p}ecommerce-systems.html">Ecommerce Systems</a>
            <a data-page-link="conversion" href="${p}conversion.html">Conversion &amp; Landing Pages</a>
          </div>
          <div class="nav-dropdown-group">
            <p class="nav-dropdown-group-title">Marketing &amp; Growth</p>
            <a data-page-link="seo" href="${p}seo.html">SEO</a>
            <a data-page-link="meta-ads" href="${p}meta-ads.html">Meta Ads</a>
            <a data-page-link="content" href="${p}content.html">Content Marketing</a>
          </div>
        </div>
      </div>
      <div class="nav-dropdown">
        <a class="nav-dropdown-toggle" data-page-link="it-support" href="${p}business-it-support.html">IT Support</a>
        <div class="nav-dropdown-panel" aria-label="IT Support">
          <a data-page-link="it-support" href="${p}business-it-support.html">Business IT Support</a>
          <p class="nav-dropdown-group-title">Office Tech</p>
${officeTechLinks(p, "          ")}
        </div>
      </div>
      <a data-page-link="results" href="${p}results.html">Our Work</a>
      <a data-page-link="about" href="${p}about.html">About</a>
      <div class="nav-dropdown">
        <a class="nav-dropdown-toggle" data-page-link="blog" href="${p}blog/">Insights</a>
        <div class="nav-dropdown-panel" aria-label="Insights">
          <a data-page-link="blog" href="${p}blog/">Blog</a>
          <a data-page-link="tools" href="${p}tools/">Tools</a>
          <a href="${p}tools/ad-profit-command-centre/">Ad Profit Command Centre</a>
          <a href="${p}tools/discount-margin/">Discount Margin Calculator</a>
          <a href="${p}tools/break-even-roas/">Break-even ROAS Calculator</a>
          <a href="${p}tools/cac-ceiling/">CAC Ceiling Calculator</a>
          <a href="${p}tools/lead-value/">Lead Value Calculator</a>
          <a href="${p}tools/cvr-impact/">CVR Impact Calculator</a>
          <a href="${p}tools/meta-ads-report/">Meta Ads Report</a>
          <a href="${p}tools/downtime-cost/">Downtime Cost Calculator</a>
          <a href="${p}tools/admin-cost/">Manual Admin Cost Calculator</a>
          <a href="${p}tools/lead-leakage/">Lead Leakage Calculator</a>
          <a href="${p}tools/customer-ltv/">Customer LTV Calculator</a>
          <a href="${p}tools/support-ticket-cost/">Support Ticket Cost Calculator</a>
          <a data-page-link="audit" href="${p}website-seo-audit.html">Free Website Audit</a>
        </div>
      </div>
    `;
}

function footerPagesInner(p) {
  return `<h3>Pages</h3><a data-page-link="home" href="${p}index.html">Home</a><a data-page-link="services" href="${p}services.html">Solutions</a><a data-page-link="it-support" href="${p}business-it-support.html">IT Support</a><a data-page-link="office-tech" href="${p}office-tech-solutions.html">Office Tech</a><a data-page-link="business-systems" href="${p}business-systems.html">Business Systems</a><a data-page-link="web" href="${p}web-design.html">Web Design</a><a data-page-link="ecommerce" href="${p}ecommerce-systems.html">Ecommerce Systems</a><a data-page-link="crm" href="${p}crm-integrations.html">CRM &amp; Integrations</a><a data-page-link="conversion" href="${p}conversion.html">Conversion</a><a data-page-link="seo" href="${p}seo.html">SEO</a><a data-page-link="meta-ads" href="${p}meta-ads.html">Meta Ads</a><a data-page-link="content" href="${p}content.html">Content Marketing</a><a data-page-link="results" href="${p}results.html">Our Work</a><a data-page-link="about" href="${p}about.html">About</a><a data-page-link="blog" href="${p}blog/">Blog</a><a data-page-link="tools" href="${p}tools/">Tools</a><a data-page-link="contact" href="${p}contact.html">Contact</a><a data-page-link="privacy" href="${p}privacy-policy.html">Privacy Policy</a>`;
}

// Flat list for index.html's hardcoded mobile drawer (mirrors what
// setupMobileNavigation() would produce on every other page: every <a
// href> inside the header nav, in order, drawer JS clones them flat).
function drawerNavInner(p) {
  return `
        <a data-page-link="home" href="${p}index.html">Home</a>
        <a data-page-link="services" href="${p}services.html">Solutions</a>
        <p class="mobile-drawer-label">Business Systems</p>
        <a data-page-link="business-systems" href="${p}business-systems.html">Business Systems</a>
        <a data-page-link="crm" href="${p}crm-integrations.html">CRM &amp; Integrations</a>
        <p class="mobile-drawer-label">Websites &amp; Ecommerce</p>
        <a data-page-link="web" href="${p}web-design.html">Web Design</a>
        <a data-page-link="ecommerce" href="${p}ecommerce-systems.html">Ecommerce Systems</a>
        <a data-page-link="conversion" href="${p}conversion.html">Conversion &amp; Landing Pages</a>
        <p class="mobile-drawer-label">Marketing &amp; Growth</p>
        <a data-page-link="seo" href="${p}seo.html">SEO</a>
        <a data-page-link="meta-ads" href="${p}meta-ads.html">Meta Ads</a>
        <a data-page-link="content" href="${p}content.html">Content Marketing</a>
        <p class="mobile-drawer-label">IT Support</p>
        <a data-page-link="it-support" href="${p}business-it-support.html">Business IT Support</a>
        <p class="mobile-drawer-label">Office Tech</p>
${officeTechLinks(p, "        ")}
        <a data-page-link="results" href="${p}results.html">Our Work</a>
        <a data-page-link="about" href="${p}about.html">About</a>
        <p class="mobile-drawer-label">Insights</p>
        <a data-page-link="blog" href="${p}blog/">Blog</a>
        <a data-page-link="tools" href="${p}tools/">Tools</a>
        <a href="${p}tools/ad-profit-command-centre/">Ad Profit Command Centre</a>
        <a href="${p}tools/discount-margin/">Discount Margin Calculator</a>
        <a href="${p}tools/break-even-roas/">Break-even ROAS Calculator</a>
        <a href="${p}tools/cac-ceiling/">CAC Ceiling Calculator</a>
        <a href="${p}tools/lead-value/">Lead Value Calculator</a>
        <a href="${p}tools/cvr-impact/">CVR Impact Calculator</a>
        <a href="${p}tools/meta-ads-report/">Meta Ads Report</a>
        <a href="${p}tools/downtime-cost/">Downtime Cost Calculator</a>
        <a href="${p}tools/admin-cost/">Manual Admin Cost Calculator</a>
        <a href="${p}tools/lead-leakage/">Lead Leakage Calculator</a>
        <a href="${p}tools/customer-ltv/">Customer LTV Calculator</a>
        <a href="${p}tools/support-ticket-cost/">Support Ticket Cost Calculator</a>
        <a data-page-link="audit" href="${p}website-seo-audit.html">Free Website Audit</a>
      `;
}

const NAV_CTA_LABEL = "Request a free tech review";
// Bump this whenever styles.css / script.js / index3.* change.
const ASSET_VERSION = "quiz-20261207a";

const CONTEXT_FIELDS = ["source_page", "service_interest", "cta_id", "proof_id",
  "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "referrer"];

const CLOSE_ICON = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;

const NEXT_STEPS = [
  "We read your message, and look at your website if you shared one.",
  "We reply with the most useful next step.",
  "If there is a project worth doing, we agree scope and price before any paid work starts."
];

function nextStepsList(indent) {
  const items = NEXT_STEPS.map((text, i) => `${indent}  <li><span class="next-step-num" aria-hidden="true">${i + 1}</span><span>${text}</span></li>`).join("\n");
  return `${indent}<ol class="next-steps" aria-label="What happens next">\n${items}\n${indent}</ol>`;
}

// One canonical service-aware enquiry dialog. script.js fills the title,
// hidden service and full-form link from the trigger's data-enquiry value.
// It is static HTML so Netlify registers the "enquiry" form at deploy time.
function enquiryDialog(p, relPath) {
  const i = "          ";
  const hidden = CONTEXT_FIELDS.map((name) => `${i}<input type="hidden" name="${name}" value="${name === "source_page" ? "/" + relPath.replace(/\.html$/, "").replace(/(^|\/)index$/, "$1") : ""}">`).join("\n");
  return `<!-- enquiry-dialog:start (generated by scripts/sync-nav.mjs) -->
  <dialog class="jora-dialog enquiry-dialog" id="enquiryDialog" aria-labelledby="enquiryDialogTitle">
    <div class="jora-dialog-panel">
      <button type="button" class="jora-dialog-close" data-dialog-close aria-label="Close">${CLOSE_ICON}</button>
      <h2 class="jora-dialog-title" id="enquiryDialogTitle" data-enquiry-title>Send us a quick message</h2>
      <div class="reply-from">
        <span class="reply-from-faces" aria-hidden="true"><img src="${p}josh-256.webp" alt="" width="36" height="36" loading="lazy" decoding="async"><img src="${p}rahul-256.webp" alt="" width="36" height="36" loading="lazy" decoding="async"></span>
        <p class="jora-dialog-lead">Three fields, then it is with Josh and Rahul. One of us replies by email with the most useful next step.</p>
      </div>
      <form name="enquiry" method="POST" action="${p}thank-you.html" data-netlify="true" netlify-honeypot="bot-field" class="lead-form lead-form--compact" data-jora-form="enquiry" novalidate>
          <input type="hidden" name="form-name" value="enquiry">
          <p class="form-honeypot" aria-hidden="true"><label>Leave this field empty <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>
          <input type="hidden" name="service" value="not-sure">
${hidden}
        <div class="lead-form-body" data-form-body>
          <div class="form-summary" data-form-summary role="alert" tabindex="-1" hidden></div>
          <p class="visually-hidden" data-form-status role="status" aria-live="polite"></p>
          <div class="field">
            <label for="enquiry-name">Your name</label>
            <input id="enquiry-name" name="name" type="text" autocomplete="name" required data-error-required="Please tell us your name.">
          </div>
          <div class="field">
            <label for="enquiry-email">Email address</label>
            <input id="enquiry-email" name="email" type="email" inputmode="email" autocomplete="email" spellcheck="false" required data-error-required="Please enter your email address so we can reply." data-error-format="That email address does not look right. Check it follows the pattern name@company.co.uk.">
          </div>
          <div class="field">
            <label for="enquiry-message">Your message</label>
            <p class="field-hint" id="enquiry-message-hint" data-service-hint>A few lines is plenty: what you want to improve and what is in the way.</p>
            <textarea id="enquiry-message" name="message" rows="4" required aria-describedby="enquiry-message-hint" data-error-required="Please add a short message so we know where to start."></textarea>
          </div>
          <div class="lead-form-submit">
            <button class="primary-cta lead-submit" type="submit" data-busy-label="Sending..."><span data-btn-label>Send message</span><span aria-hidden="true">&rarr;</span></button>
            <p class="privacy-form-note">We only use these details to reply. Read the <a href="${p}privacy-policy.html">Privacy Policy</a>.</p>
          </div>
          <p class="enquiry-full-form">Need to give more detail? <a class="inline-link" href="${p}contact.html" data-enquiry-full-form>Use the full contact form</a></p>
          <div class="form-failure" data-form-failure role="alert" hidden>
            <p class="form-failure-title">Your message did not send.</p>
            <p>Nothing you typed has been lost. It is usually a brief connection problem, so please try again. If it keeps failing, use the standard form instead: it sends the same details and reloads the page.</p>
            <div class="form-failure-actions">
              <button type="button" class="secondary-cta" data-retry>Try again</button>
              <button type="button" class="text-button" data-native-submit>Send with the standard form</button>
            </div>
          </div>
        </div>
        <div class="form-success" data-form-success tabindex="-1" hidden>
          <p class="form-success-kicker">Message sent</p>
          <h3 class="form-success-title">Thanks. We have your message.</h3>
          <p>We will reply to <strong data-success-email>your email address</strong> about <span data-success-service>your enquiry</span>.</p>
${nextStepsList("          ")}
          <p class="form-success-links"><a class="secondary-cta" href="${p}results.html">See our work</a><button type="button" class="text-button" data-dialog-close>Close</button></p>
        </div>
      </form>
    </div>
  </dialog>
  <!-- enquiry-dialog:end -->`;
}

// Growth quiz dialog opened by every header/drawer/footer CTA. The five
// questions and six stages mirror jora_business_lead_funnel.html; script.js
// holds the stage copy and routes a "No" straight to the result step.
const QUIZ_QUESTIONS = [
  ["selling", "Are you actively selling a product or service to customers?", "If the offer is still being built or tested, the right plan starts with launch basics."],
  ["customers", "Do you have consistent customers and revenue?", "A few wins are useful. Consistency is what separates early traction from a repeatable system."],
  ["repeatable", "Is your growth predictable and repeatable?", "Can you forecast enquiries, sales and lead quality with reasonable confidence?"],
  ["systems", "Are your systems, team and operations ready for more volume?", "If extra leads would create follow-up gaps or delivery strain, scaling is not the first move."],
  ["profit", "Is the business growing profitably, with strong unit economics?", "This is where the plan moves from scaling volume to compounding efficiency and lifetime value."]
];

function reviewDialog(p, relPath) {
  const i = "          ";
  const hidden = CONTEXT_FIELDS.map((name) => `${i}<input type="hidden" name="${name}" value="${name === "source_page" ? "/" + relPath.replace(/\.html$/, "").replace(/(^|\/)index$/, "$1") : ""}">`).join("\n");
  const steps = QUIZ_QUESTIONS.map(([id, q, hint], n) => `          <fieldset class="form-step quiz-step" data-form-step data-quiz-q="${id}" data-step-title="Question ${n + 1}">
            <legend class="quiz-question">${q}</legend>
            <p class="quiz-hint">${hint}</p>
            <div class="quiz-answers">
              <button type="button" class="quiz-answer" data-quiz-answer="yes" aria-pressed="false"><strong>Yes</strong><span>This is true right now.</span></button>
              <button type="button" class="quiz-answer" data-quiz-answer="no" aria-pressed="false"><strong>No</strong><span>This is the constraint.</span></button>
            </div>${n > 0 ? `
            <div class="quiz-nav"><button type="button" class="text-button" data-quiz-back>Back</button></div>` : ""}
          </fieldset>`).join("\n");
  return `<!-- review-dialog:start (generated by scripts/sync-nav.mjs) -->
  <dialog class="jora-dialog review-dialog" id="reviewDialog" aria-labelledby="reviewDialogTitle">
    <div class="jora-dialog-panel">
      <button type="button" class="jora-dialog-close" data-dialog-close aria-label="Close">${CLOSE_ICON}</button>
      <h2 class="jora-dialog-title" id="reviewDialogTitle">Find your next move</h2>
      <p class="jora-dialog-lead">Five quick questions place your business on our growth roadmap. Then send it to us for a free tech review.</p>
      <form name="tech-review-quiz" method="POST" action="${p}thank-you.html" data-netlify="true" netlify-honeypot="bot-field" class="lead-form lead-form--compact" data-jora-form="tech-review" data-service="not-sure" novalidate>
          <input type="hidden" name="form-name" value="tech-review-quiz">
          <p class="form-honeypot" aria-hidden="true"><label>Leave this field empty <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>
          <input type="hidden" name="service" value="not-sure">
          <input type="hidden" name="stage" value="">
          <input type="hidden" name="stage_name" value="">
          <input type="hidden" name="quiz_answers" value="">
${hidden}
        <div class="lead-form-body" data-form-body>
          <div class="form-progress" data-form-progress hidden>
            <p class="form-progress-label" data-progress-label aria-live="polite">Question 1 of 5</p>
            <div class="form-progress-track" aria-hidden="true"><span data-progress-bar></span></div>
          </div>
          <div class="form-summary" data-form-summary role="alert" tabindex="-1" hidden></div>
          <p class="visually-hidden" data-form-status role="status" aria-live="polite"></p>
${steps}
          <fieldset class="form-step quiz-step" data-form-step data-step-title="Your result">
            <legend class="quiz-question">Your result</legend>
            <div class="quiz-result" data-quiz-result aria-live="polite">
              <p class="quiz-stage-badge" data-quiz-stage></p>
              <p class="quiz-stage-label" data-quiz-label></p>
              <p class="quiz-stage-text" data-quiz-text></p>
              <ul class="quiz-focus" data-quiz-focus></ul>
              <a class="inline-link" href="${p}jora_business_lead_funnel.html#growth-plan-roadmap" target="_blank" rel="noopener">See the full roadmap</a>
            </div>
            <p class="quiz-send">Where should we send this?</p>
            <div class="field">
              <label for="review-quiz-name">Your name</label>
              <input id="review-quiz-name" name="name" type="text" autocomplete="name" required data-error-required="Please tell us your name.">
            </div>
            <div class="field">
              <label for="review-quiz-email">Email address</label>
              <input id="review-quiz-email" name="email" type="email" inputmode="email" autocomplete="email" spellcheck="false" required data-error-required="Please enter your email address so we can reply." data-error-format="That email address does not look right. Check it follows the pattern name@company.co.uk.">
            </div>
            <div class="field">
              <label for="review-quiz-message">Anything we should know? <span class="field-optional">(optional)</span></label>
              <textarea id="review-quiz-message" name="message" rows="3" placeholder="The one problem you most want help with"></textarea>
            </div>
            <div class="lead-form-submit">
              <div class="form-step-actions">
                <button type="button" class="secondary-cta" data-quiz-back>Back</button>
                <button class="primary-cta lead-submit" type="submit" data-busy-label="Sending..."><span data-btn-label>Send result and request review</span><span aria-hidden="true">&rarr;</span></button>
              </div>
              <p class="privacy-form-note">We only use these details to reply. Read the <a href="${p}privacy-policy.html">Privacy Policy</a>.</p>
            </div>
          </fieldset>
          <div class="form-failure" data-form-failure role="alert" hidden>
            <p class="form-failure-title">Your request did not send.</p>
            <p>Nothing you typed has been lost. It is usually a brief connection problem, so please try again. If it keeps failing, use the standard form instead: it sends the same details and reloads the page.</p>
            <div class="form-failure-actions">
              <button type="button" class="secondary-cta" data-retry>Try again</button>
              <button type="button" class="text-button" data-native-submit>Send with the standard form</button>
            </div>
          </div>
        </div>
        <div class="form-success" data-form-success tabindex="-1" hidden>
          <p class="form-success-kicker">Request sent</p>
          <h3 class="form-success-title">Thanks. Your result is with us.</h3>
          <p>We will email <strong data-success-email>you</strong> to confirm a time for the free 20-minute review. It is a request, not a fixed booking, so nothing is in the diary until we confirm.</p>
${nextStepsList("          ")}
          <p class="form-success-links"><a class="secondary-cta" href="${p}results.html">See our work</a><button type="button" class="text-button" data-dialog-close>Close</button></p>
        </div>
      </form>
    </div>
  </dialog>
  <!-- review-dialog:end -->`;
}
// Small trust line under the footer CTA on every page. Only facts the site
// already states (about.html, business-it-support.html).
const FOOTER_ICON = `<svg class="ic" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="9" cy="8" r="3"/><path d="M3.5 19c.6-3 2.8-4.6 5.5-4.6s4.9 1.6 5.5 4.6"/><path d="M15.5 5.2a3 3 0 0 1 0 5.6"/><path d="M17 14.6c2 .5 3.2 2 3.6 4.4"/></svg>`;
const FOOTER_TRUST = `<p class="footer-trust">${FOOTER_ICON}<span>Every job is run by Josh and Rahul directly. On-site IT support in Wolverhampton and Wombourne.</span></p>`;
const BANNER_LABEL = "Local SEO for UK service businesses";

let changedCount = 0;

for (const relPath of files) {
  const abs = join(ROOT, relPath);
  const original = readFileSync(abs, "utf8");
  let out = original;
  const p = prefixFor(relPath);

  // 1. Header nav: keep whatever the opening <nav ...> tag already is
  // (index.html carries an extra class), replace only the inner content.
  out = out.replace(
    /(<nav[^>]*aria-label="Primary"[^>]*>)[\s\S]*?(<\/nav>)/,
    (_m, open, close) => `${open}${desktopNavInner(p)}${close}`
  );

  // 2. Footer "Pages" column (tolerate both the compact single-line form
  // and index.html's multi-line form).
  out = out.replace(
    /<div>\s*<h3>Pages<\/h3>[\s\S]*?<\/div>/,
    `<div>${footerPagesInner(p)}</div>`
  );

  // 3. Header / drawer CTA button(s) — every `.nav-cta` anchor on the page.
  // Points at business-tech-review.html now that page exists (Phase 2).
  out = out.replace(
    /<a class="nav-cta"[^>]*>[^<]*<\/a>/g,
    `<a class="nav-cta" href="${p}business-tech-review.html" data-cta="nav-cta" data-review-open>${NAV_CTA_LABEL}</a>`
  );

  // 3a. Footer CTA under the brand blurb, matching the header CTA.
  out = out.replace(
    /(<a class="brand footer-brand"(?:(?!<\/a>)[\s\S])*<\/a>\s*<p>(?:(?!<\/p>)[\s\S])*<\/p>)(\s*<a class="footer-cta"[^>]*>(?:(?!<\/a>)[\s\S])*<\/a>)?(\s*<p class="footer-trust">(?:(?!<\/p>)[\s\S])*<\/p>)?/,
    (_m, lead) => `${lead}<a class="footer-cta" href="${p}business-tech-review.html" data-cta="footer-cta" data-review-open>${NAV_CTA_LABEL} <span aria-hidden="true">&rarr;</span></a>${FOOTER_TRUST}`
  );

  // 3c. Cache-buster on the shared stylesheet/scripts.
  out = out.replace(
    /((?:styles|script|index3)\.(?:css|js))\?v=[^"']*/g,
    `$1?v=${ASSET_VERSION}`
  );

  // 3d. Shared dialogs. The enquiry dialog is present on every page that has
  // a data-enquiry trigger; the growth quiz dialog is on every page (the
  // header CTA opens it). Both are static HTML so Netlify registers the forms.
  const withoutDialogs = out
    .replace(/\s*<!-- enquiry-dialog:start[\s\S]*?<!-- enquiry-dialog:end -->/, "")
    .replace(/\s*<!-- review-dialog:start[\s\S]*?<!-- review-dialog:end -->/, "");
  const dialogBlocks = [];
  if (/data-enquiry="/.test(withoutDialogs)) dialogBlocks.push(enquiryDialog(p, relPath));
  dialogBlocks.push(reviewDialog(p, relPath));
  out = withoutDialogs.replace(/(\s*)(<footer class="site-footer">)/, (_m, ws, footer) => `\n\n  ${dialogBlocks.join("\n\n  ")}\n\n  ${footer}`);

  // 3b. Top banner: plain statement instead of a ranking promise, and a real
  // arrow glyph rather than a typed "->".
  out = out.replace(
    /<a class="top-rank-banner" href="[^"]*">[\s\S]*?<\/a>/,
    `<a class="top-rank-banner" href="${p}seo.html"><span>${BANNER_LABEL}</span><span aria-hidden="true">&rarr;</span></a>`
  );

  // 4. index.html only: hardcoded mobile drawer nav.
  if (relPath === "index.html") {
    out = out.replace(
      /(<nav class="index3-drawer-nav" aria-label="Mobile">)[\s\S]*?(<\/nav>)/,
      (_m, open, close) => `${open}${drawerNavInner(p)}${close}`
    );
  }

  if (out !== original) {
    changedCount++;
    if (!DRY_RUN) writeFileSync(abs, out, "utf8");
  }
}

console.log(`${DRY_RUN ? "[dry-run] " : ""}nav sync: ${changedCount}/${files.length} files updated`);

import type { APIRoute } from 'astro';
import { org } from '../data/org';
import { wiki } from '../data/wiki';

// /llms.txt (https://llmstxt.org): a plain Markdown summary for AI tools.
// Every fact comes from src/data/org.ts and src/data/wiki.ts, so editing those
// updates this file on the next build. Only the surrounding sentences live here.

const site = 'https://bozemanmakers.org';
const abs = (path: string) => new URL(path, site).href;

const { address, hours, membership, memberful, training } = org;
const { standard, college, household } = membership;

const plans = [standard, college, household]
  .map((p) => `  - ${p.name}: ${p.price}${'note' in p ? `. ${p.note}` : ''}`)
  .join('\n');

const perks = membership.perks.map((p) => `  - ${p}`).join('\n');

const body = `# ${org.name}

> ${org.name} is a volunteer-run ${org.nonprofitStatus} community workshop at ${address.display} ${address.note.toLowerCase()}. It is open to the public on ${hours.publicLong} for ${hours.publicEvent}, and members have ${hours.members} access.

Key facts:

- Public hours: ${hours.publicLong} (${hours.publicEvent}). Anyone can tour the space and use the non-restricted tools.
- Member access: ${hours.members} with a key fob. New members get a walkthrough and fob sign-out at the next ${hours.publicDay} ${hours.publicEvent}.
- Membership plans:
${plans}
- Every plan includes:
${perks}
- Requirements: members must be ${membership.minAge}+ and sign the release form. Kids are welcome with a parent or guardian.
- Restricted ("red") tools are marked with a red sign or sticker. Only members may use them, and only after a training session (most take ${training.typicalLength}), regardless of experience. Members request training in the ${training.slackChannel} channel on Slack.
- Contact: ${org.email}, or the contact form.
- Officers (${org.officers.year}): ${org.officers.roles.map((o) => `${o.role} ${o.name}`).join(', ')}.
- Run entirely by volunteers with zero paid staff, and supported by memberships and tax-deductible donations.

## Pages

- [Home](${abs('/')}): Overview, hours, location, membership summary, events and donations
- [Membership](${abs('/membership/')}): Plans, prices, requirements and sign-up links
- [Tools](${abs('/tools/')}): Tool categories, restricted-tool rules and the tool donation wishlist
- [Organization](${abs('/organization/')}): Nonprofit status, current officers and full bylaws
- [Contact](${abs('/contact/')}): Contact form, email, hours and how to request tool training

## Wiki

- [Tools at the Makerspace](${wiki.toolsShelf}): Details on each tool, by category
- [Frequently Asked Questions](${wiki.faq})
- [Guest policy](${wiki.guestPolicy})
- [Code of conduct](${wiki.codeOfConduct})

## Optional

- [Member and guest release form (PDF)](${abs(org.releaseForm)})
- [Manage an existing membership](${memberful.portal})
- [Donate](${org.donate})
- [Class and workshop announcements (email signup)](${org.mailerlite})
- [Facebook](${org.facebook})
`;

export const GET: APIRoute = () =>
  new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });

import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import about from '../data/about.json';

// Generated from src/data so the machine-readable summary can never drift from the pages.
export const GET: APIRoute = async () => {
  const byOrder = <T extends { data: { order: number } }>(a: T, b: T) => a.data.order - b.data.order;
  const services     = (await getCollection('services')).sort(byOrder);
  const awards       = (await getCollection('awards')).sort(byOrder);
  const clients      = (await getCollection('clients')).sort(byOrder);
  const testimonials = (await getCollection('testimonials')).sort(byOrder);

  const site = 'https://comtechconsulting.dk';

  // Follows the llms.txt layout (llmstxt.org): H1, a one-line blockquote summary, then
  // sections. Links are Markdown links with absolute URLs so agents can follow them.
  const body = `# COM<tech> — comtechconsulting.dk

> COM<tech> is a one-person software architecture and technical leadership consultancy in Copenhagen, run by Anders Hybertz. It takes freelance roles as lead architect or technical lead at three to four days a week, and short, defined jobs such as architecture reviews and independent software audits.

## Pages

- [Home](${site}/): Overview, selected work, ways to work together
- [Services](${site}/services/): Full services detail and typical engagement situations
- [About](${site}/about/): Background, focus areas, organisations worked with, industries, technologies, and recognition
- [Testimonials](${site}/testimonials/): Recommendations in full
- [One-page profile](${site}/profile/): Experience, technologies, and recognition on one page ([PDF](${site}/anders-hybertz-profile.pdf))
- [Contact](${site}/contact/): How to get in touch and how engagements typically start

## Who

Anders Hybertz is a senior software architect and technical lead based in Copenhagen, Denmark.
COM<tech> is a one-person consultancy by design. Clients work directly with Anders from the first conversation until the job is done.

Anders has worked in software for three decades, mostly as an architect, in regulated industries and large organisations.${'alsoAt' in about ? ` Anders is also ${about.alsoAt.role} at [${about.alsoAt.name}](${about.alsoAt.href}).` : ''}

## What COM<tech> does

${services.map(s => `### ${s.data.name}\n${s.data.description}`).join('\n\n')}

## Industries

${about.domains.join(', ')}.

## Organisations worked with (most recent first)

${clients.map(c => `- ${c.data.name} (${c.data.sector}, ${c.data.years}): ${c.data.work}${c.data.link ? ` [${c.data.link.label}](${c.data.link.href})` : ''}`).join('\n')}

## Recognition

${awards.map(a => `- ${a.data.title}, ${a.data.issuer} (${a.data.year})${a.data.detail ? `. ${a.data.detail}` : ''}`).join('\n')}

## Recommendations (verbatim excerpts)

${testimonials.map(t => `"${t.data.excerpt}" — ${t.data.name}, ${t.data.title}`).join('\n\n')}

## Contact

- Email: [anders@comtechconsulting.dk](mailto:anders@comtechconsulting.dk)
- LinkedIn: [linkedin.com/in/andershybertz](https://www.linkedin.com/in/andershybertz/)
- Based in Copenhagen. Working with clients across Denmark and internationally.
- CVR 25567471
`;

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
